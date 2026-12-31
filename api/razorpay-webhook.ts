import { verifyHmacSha256 } from './_lib/crypto';
import type { ServerlessRequest, ServerlessResponse } from './_lib/http';
import { getHeader, getRawBodyString, parseJsonBody } from './_lib/http';
import { getSupabaseAdmin } from './_lib/supabaseAdmin';

interface RazorpayWebhookPayload {
  event?: string;
  payload?: {
    payment?: {
      entity?: {
        id?: string;
        order_id?: string;
        status?: string;
        amount?: number;
        error_description?: string;
      };
    };
    refund?: {
      entity?: {
        id?: string;
        payment_id?: string;
        status?: string;
      };
    };
  };
}

export default async function handler(req: ServerlessRequest, res: ServerlessResponse) {
  res.setHeader('Content-Type', 'application/json');

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    res.status(405).json({ ok: false, error: 'Method not allowed' });
    return;
  }

  const supabase = getSupabaseAdmin();
  const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;

  if (!supabase || !webhookSecret) {
    res.status(503).json({ ok: false, error: 'Webhook handler is not configured.' });
    return;
  }

  const signature = getHeader(req, 'x-razorpay-signature');
  const rawBody = getRawBodyString(req);

  if (!verifyHmacSha256(rawBody, signature, webhookSecret)) {
    res.status(400).json({ ok: false, error: 'Invalid webhook signature.' });
    return;
  }

  const eventId =
    getHeader(req, 'x-razorpay-event-id') ||
    `${signature.slice(0, 24)}_${Date.now()}`;

  const data = parseJsonBody<RazorpayWebhookPayload>(req.body);
  const eventType = data.event ?? 'unknown';

  // Duplicate webhook protection via unique constraint on webhook_events.event_id
  const { error: dedupeError } = await supabase.from('webhook_events').insert({
    event_id: eventId,
    event_type: eventType,
    payload: data as Record<string, unknown>,
  });

  if (dedupeError) {
    // 23505 = unique violation -> already processed
    if (dedupeError.code === '23505') {
      res.status(200).json({ ok: true, duplicate: true });
      return;
    }
    console.error('webhook_events insert error:', dedupeError);
    res.status(500).json({ ok: false, error: 'Webhook persistence error.' });
    return;
  }

  try {
    const paymentEntity = data.payload?.payment?.entity;
    const refundEntity = data.payload?.refund?.entity;

    if (eventType === 'payment.captured' && paymentEntity?.order_id && paymentEntity?.id) {
      const { data: localPayment } = await supabase
        .from('payments')
        .select('id, customer_id')
        .eq('razorpay_order_id', paymentEntity.order_id)
        .maybeSingle();

      if (localPayment) {
        await supabase
          .from('payments')
          .update({
            razorpay_payment_id: paymentEntity.id,
            payment_status: 'successful',
            verified_at: new Date().toISOString(),
            failure_reason: null,
          })
          .eq('id', localPayment.id);

        const { data: activeVideo } = await supabase
          .from('demo_videos')
          .select('id')
          .eq('is_active', true)
          .maybeSingle();

        await supabase.from('video_access').upsert(
          {
            customer_id: localPayment.customer_id,
            payment_id: localPayment.id,
            video_id: activeVideo?.id ?? null,
            access_status: 'active',
            revoked_at: null,
          },
          { onConflict: 'payment_id' }
        );

        await supabase
          .from('bookings')
          .update({ booking_status: 'confirmed' })
          .eq('payment_id', localPayment.id);
      }
    } else if (eventType === 'payment.failed' && paymentEntity?.order_id) {
      await supabase
        .from('payments')
        .update({
          razorpay_payment_id: paymentEntity.id ?? null,
          payment_status: 'failed',
          failure_reason: paymentEntity.error_description || 'Payment failed',
        })
        .eq('razorpay_order_id', paymentEntity.order_id)
        .neq('payment_status', 'successful');
    } else if (eventType === 'refund.processed' && refundEntity?.payment_id) {
      const { data: localPayment } = await supabase
        .from('payments')
        .select('id')
        .eq('razorpay_payment_id', refundEntity.payment_id)
        .maybeSingle();

      if (localPayment) {
        await supabase
          .from('payments')
          .update({ payment_status: 'refunded' })
          .eq('id', localPayment.id);

        await supabase
          .from('video_access')
          .update({
            access_status: 'revoked',
            revoked_at: new Date().toISOString(),
          })
          .eq('payment_id', localPayment.id);

        await supabase
          .from('bookings')
          .update({ booking_status: 'cancelled' })
          .eq('payment_id', localPayment.id);
      }
    }

    res.status(200).json({ ok: true, processed: eventType });
  } catch (err) {
    console.error('razorpay-webhook processing error:', err);
    res.status(500).json({ ok: false, error: 'Webhook processing error.' });
  }
}

