import { hashOtpCode, signAccessToken } from './_lib/crypto';
import type { ServerlessRequest, ServerlessResponse } from './_lib/http';
import { parseJsonBody } from './_lib/http';
import { getSupabaseAdmin } from './_lib/supabaseAdmin';

export default async function handler(req: ServerlessRequest, res: ServerlessResponse) {
  res.setHeader('Content-Type', 'application/json');

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    res.status(405).json({ ok: false, error: 'Method not allowed' });
    return;
  }

  const supabase = getSupabaseAdmin();
  if (!supabase) {
    res.status(503).json({ ok: false, error: 'Access recovery service is not configured.' });
    return;
  }

  const body = parseJsonBody<{ email?: string; code?: string }>(req.body);
  const email = (body.email ?? '').trim().toLowerCase();
  const code = (body.code ?? '').trim();

  if (!email || !/^\d{6}$/.test(code)) {
    res.status(400).json({ ok: false, error: 'Please enter your email and 6-digit code.' });
    return;
  }

  try {
    const codeHash = hashOtpCode(email, code);

    const { data: otpRow } = await supabase
      .from('access_otps')
      .select('id, expires_at, used_at')
      .eq('email', email)
      .eq('code_hash', codeHash)
      .is('used_at', null)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (!otpRow || new Date(otpRow.expires_at).getTime() < Date.now()) {
      res.status(401).json({ ok: false, error: 'Invalid or expired verification code.' });
      return;
    }

    // Mark OTP as used
    await supabase
      .from('access_otps')
      .update({ used_at: new Date().toISOString() })
      .eq('id', otpRow.id);

    // Retrieve most recent active entitlement for this email
    const { data: customer } = await supabase
      .from('customers')
      .select('id')
      .eq('email', email)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (!customer) {
      res.status(404).json({ ok: false, error: 'No matching purchase found.' });
      return;
    }

    const { data: accessRow } = await supabase
      .from('video_access')
      .select('payment_id')
      .eq('customer_id', customer.id)
      .eq('access_status', 'active')
      .order('granted_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (!accessRow) {
      res.status(403).json({ ok: false, error: 'No active video entitlement found.' });
      return;
    }

    const accessToken = signAccessToken(customer.id, accessRow.payment_id, 60 * 60 * 24 * 7);

    res.status(200).json({
      ok: true,
      accessToken,
      message: 'Access verified! Loading your Zumba demo video.',
    });
  } catch (err) {
    console.error('verify-access-otp error:', err);
    res.status(500).json({ ok: false, error: 'Unable to verify code right now.' });
  }
}

