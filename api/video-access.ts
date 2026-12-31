import { verifyAccessToken } from './_lib/crypto';
import type { ServerlessRequest, ServerlessResponse } from './_lib/http';
import { getHeader } from './_lib/http';
import { getSupabaseAdmin, PRIVATE_VIDEO_BUCKET } from './_lib/supabaseAdmin';

const SIGNED_URL_TTL_SECONDS = 900; // 15 minutes short-lived URL

export default async function handler(req: ServerlessRequest, res: ServerlessResponse) {
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Cache-Control', 'no-store, max-age=0');

  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    res.status(405).json({ ok: false, error: 'Method not allowed' });
    return;
  }

  const supabase = getSupabaseAdmin();
  if (!supabase) {
    res.status(503).json({
      ok: false,
      unlocked: false,
      error: 'Video access service is not yet configured.',
    });
    return;
  }

  const authHeader = getHeader(req, 'authorization');
  const token = authHeader.startsWith('Bearer ')
    ? authHeader.slice(7).trim()
    : typeof req.query?.token === 'string'
    ? req.query.token.trim()
    : '';

  const payload = verifyAccessToken(token);
  if (!payload) {
    res.status(401).json({
      ok: false,
      unlocked: false,
      error: 'Valid paid access token required to watch this video.',
    });
    return;
  }

  try {
    // 1. Verify active entitlement + successful payment in database
    const { data: entitlement, error: accessError } = await supabase
      .from('video_access')
      .select(
        'id, access_status, granted_at, customer_id, payment_id, payments!inner(id, razorpay_payment_id, amount, currency, payment_status, verified_at), customers!inner(id, full_name, email, mobile_number)'
      )
      .eq('customer_id', payload.customerId)
      .eq('payment_id', payload.paymentId)
      .eq('access_status', 'active')
      .maybeSingle();

    if (accessError || !entitlement) {
      res.status(403).json({
        ok: false,
        unlocked: false,
        error: 'No active video entitlement found for this account.',
      });
      return;
    }

    const payment = Array.isArray(entitlement.payments)
      ? entitlement.payments[0]
      : entitlement.payments;
    const customer = Array.isArray(entitlement.customers)
      ? entitlement.customers[0]
      : entitlement.customers;

    if (!payment || payment.payment_status !== 'successful') {
      res.status(403).json({
        ok: false,
        unlocked: false,
        error: 'Payment has not been verified or has been refunded.',
      });
      return;
    }

    // 2. Always fetch the latest ACTIVE demo video (existing entitlements seamlessly view updated video)
    const { data: activeVideo, error: videoError } = await supabase
      .from('demo_videos')
      .select('id, title, description, storage_path, thumbnail_path, duration_seconds, updated_at')
      .eq('is_active', true)
      .maybeSingle();

    if (videoError || !activeVideo) {
      res.status(200).json({
        ok: true,
        unlocked: true,
        video: null,
        message: 'Your payment is verified! The studio is uploading the latest Zumba demo video.',
        customer: {
          fullName: customer?.full_name ?? '',
          email: customer?.email ?? '',
          mobileNumber: customer?.mobile_number ?? '',
        },
        payment: {
          razorpayPaymentId: payment.razorpay_payment_id,
          amount: payment.amount,
          currency: payment.currency,
          verifiedAt: payment.verified_at,
        },
      });
      return;
    }

    // 3. Generate short-lived signed URLs from PRIVATE bucket
    const { data: videoSigned, error: signError } = await supabase.storage
      .from(PRIVATE_VIDEO_BUCKET)
      .createSignedUrl(activeVideo.storage_path, SIGNED_URL_TTL_SECONDS);

    if (signError || !videoSigned?.signedUrl) {
      throw new Error(signError?.message || 'Unable to generate signed video URL.');
    }

    let thumbnailUrl: string | null = null;
    if (activeVideo.thumbnail_path) {
      const { data: thumbSigned } = await supabase.storage
        .from(PRIVATE_VIDEO_BUCKET)
        .createSignedUrl(activeVideo.thumbnail_path, SIGNED_URL_TTL_SECONDS);
      thumbnailUrl = thumbSigned?.signedUrl ?? null;
    }

    res.status(200).json({
      ok: true,
      unlocked: true,
      expiresInSeconds: SIGNED_URL_TTL_SECONDS,
      video: {
        id: activeVideo.id,
        title: activeVideo.title,
        description: activeVideo.description,
        durationSeconds: activeVideo.duration_seconds,
        updatedAt: activeVideo.updated_at,
        signedUrl: videoSigned.signedUrl,
        thumbnailUrl,
      },
      customer: {
        fullName: customer?.full_name ?? '',
        email: customer?.email ?? '',
        mobileNumber: customer?.mobile_number ?? '',
      },
      payment: {
        razorpayPaymentId: payment.razorpay_payment_id,
        amount: payment.amount,
        currency: payment.currency,
        verifiedAt: payment.verified_at,
      },
    });
  } catch (err) {
    console.error('video-access error:', err);
    res.status(500).json({
      ok: false,
      unlocked: false,
      error: 'Unable to load your unlocked demo video right now.',
    });
  }
}

