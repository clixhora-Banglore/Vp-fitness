import { signAccessToken, verifyRazorpayPaymentSignature } from './_lib/crypto';
import type { ServerlessRequest, ServerlessResponse } from './_lib/http';
import { parseJsonBody } from './_lib/http';
import { getSupabaseAdmin } from './_lib/supabaseAdmin';

interface VerifyPaymentBody {
  razorpay_order_id?: string;
  razorpay_payment_id?: string;
  razorpay_signature?: string;
}

export default async function handler(req: ServerlessRequest, res: ServerlessResponse) {
  res.setHeader('Content-Type', 'application/json');

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    res.status(405).json({ ok: false, error: 'Method not allowed' });
    return;
  }

  const supabase = getSupabaseAdmin();
  const razorpayKeyId = process.env.RAZORPAY_KEY_ID || process.env.VITE_RAZORPAY_KEY_ID;
  const razorpayKeySecret = process.env.RAZORPAY_KEY_SECRET;

  if (!supabase || !razorpayKeyId || !razorpayKeySecret) {
    res.status(503).json({ ok: false, error: 'Payment verification server is not configured.' });
    return;
  }

  const body = parseJsonBody<VerifyPaymentBody>(req.body);
  const orderId = (body.razorpay_order_id ?? '').trim();
  const paymentId = (body.razorpay_payment_id ?? '').trim();
  const signature = (body.razorpay_signature ?? '').trim();

  if (!orderId || !paymentId || !signature) {
    res.status(400).json({ ok: false, error: 'Missing payment verification parameters.' });
    return;
  }

  // 1. Cryptographically verify Razorpay checkout signature
  const isValidSignature = verifyRazorpayPaymentSignature(
    orderId,
    paymentId,
    signature,
    razorpayKeySecret
  );

  if (!isValidSignature) {
    await supabase
      .from('payments')
      .update({
        payment_status: 'failed',
        failure_reason: 'Invalid Razorpay signature',
      })
      .eq('razorpay_order_id', orderId)
      .eq('payment_status', 'pending');

    res.status(400).json({ ok: false, error: 'Payment signature verification failed.' });
    return;
  }

  try {
    // 2. Server-to-server check with Razorpay API to confirm payment is CAPTURED
    const authToken = Buffer.from(`${razorpayKeyId}:${razorpayKeySecret}`).toString('base64');
    const rzpRes = await fetch(`https://api.razorpay.com/v1/payments/${encodeURIComponent(paymentId)}`, {
      method: 'GET',
      headers: { Authorization: `Basic ${authToken}` },
    });

    if (!rzpRes.ok) {
      res.status(502).json({ ok: false, error: 'Unable to confirm payment status with Razorpay.' });
      return;
    }

    const rzpPayment = (await rzpRes.json()) as {
      id: string;
      order_id: string;
      status: string;
      amount: number;
      currency: string;
      error_description?: string;
    };

    if (rzpPayment.order_id !== orderId) {
      res.status(400).json({ ok: false, error: 'Payment order mismatch.' });
      return;
    }

    // Look up local payment row
    const { data: localPayment, error: lookupError } = await supabase
      .from('payments')
      .select('id, customer_id, amount, payment_status')
      .eq('razorpay_order_id', orderId)
      .maybeSingle();

    if (lookupError || !localPayment) {
      res.status(404).json({ ok: false, error: 'Payment order not found.' });
      return;
    }

    if (rzpPayment.status !== 'captured') {
      if (rzpPayment.status === 'failed') {
        await supabase
          .from('payments')
          .update({
            razorpay_payment_id: paymentId,
            payment_status: 'failed',
            failure_reason: rzpPayment.error_description || 'Payment failed',
          })
          .eq('id', localPayment.id);
      }

      res.status(402).json({
        ok: false,
        status: rzpPayment.status,
        error: 'Payment is not captured yet. Video remains locked until capture is verified.',
      });
      return;
    }

    if (rzpPayment.amount < localPayment.amount) {
      res.status(400).json({ ok: false, error: 'Captured amount does not match required fee.' });
      return;
    }

    // 3. Idempotently mark payment as successful
    await supabase
      .from('payments')
      .update({
        razorpay_payment_id: paymentId,
        payment_status: 'successful',
        verified_at: new Date().toISOString(),
        failure_reason: null,
      })
      .eq('id', localPayment.id);

    // 4. Find current active demo video
    const { data: activeVideo } = await supabase
      .from('demo_videos')
      .select('id')
      .eq('is_active', true)
      .maybeSingle();

    // 5. Idempotently grant video_access entitlement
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

    // 6. Confirm linked booking
    await supabase
      .from('bookings')
      .update({ booking_status: 'confirmed' })
      .eq('payment_id', localPayment.id);

    // 7. Issue signed access token for /watch-demo
    const accessToken = signAccessToken(localPayment.customer_id, localPayment.id, 60 * 60 * 24 * 7);

    res.status(200).json({
      ok: true,
      status: 'successful',
      accessToken,
      message: 'Payment verified and Zumba demo video unlocked!',
    });
  } catch (err) {
    console.error('verify-payment error:', err);
    res.status(500).json({ ok: false, error: 'Internal error while verifying payment.' });
  }
}

