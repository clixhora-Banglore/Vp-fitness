import { Resend } from 'resend';
import { generateNumericOtp, hashOtpCode } from './_lib/crypto';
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

  const body = parseJsonBody<{ email?: string }>(req.body);
  const email = (body.email ?? '').trim().toLowerCase();

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    res.status(400).json({ ok: false, error: 'Please enter a valid email address.' });
    return;
  }

  try {
    // Check whether this email has a verified paid entitlement without leaking status unnecessarily
    const { data: customer } = await supabase
      .from('customers')
      .select('id, full_name')
      .eq('email', email)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (customer?.id) {
      const { data: accessRow } = await supabase
        .from('video_access')
        .select('id')
        .eq('customer_id', customer.id)
        .eq('access_status', 'active')
        .limit(1)
        .maybeSingle();

      if (accessRow?.id) {
        const otp = generateNumericOtp();
        const codeHash = hashOtpCode(email, otp);
        const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString();

        await supabase.from('access_otps').insert({
          email,
          code_hash: codeHash,
          expires_at: expiresAt,
        });

        const resendKey = process.env.RESEND_API_KEY;
        const fromEmail = process.env.FROM_EMAIL || 'VP Fitness Studio <onboarding@resend.dev>';
        if (resendKey) {
          const resend = new Resend(resendKey);
          await resend.emails.send({
            from: fromEmail,
            to: [email],
            subject: 'Your VP Fitness Studio Zumba Demo Access Code',
            html: `
              <div style="font-family: Arial, sans-serif; color: #00363D; max-width: 520px; margin: 0 auto; padding: 24px; border: 1px solid #d7e5e0; border-radius: 16px; background: #F7FCEE;">
                <h2 style="margin: 0 0 8px; color: #00545f;">Access Your Unlocked Zumba Demo</h2>
                <p style="margin: 0 0 18px; color: #2A5C63;">Hi ${customer.full_name}, use this 6-digit verification code to restore your paid demo video access. It expires in 10 minutes.</p>
                <div style="background: #ffffff; border: 1px solid #d7e5e0; border-radius: 12px; padding: 18px; text-align: center; font-size: 32px; font-weight: bold; letter-spacing: 8px; color: #00545f;">
                  ${otp}
                </div>
                <p style="margin: 18px 0 0; font-size: 12px; color: #2A5C63;">If you did not request this code, you can safely ignore this email.</p>
              </div>
            `,
          });
        }
      }
    }

    // Generic response prevents email enumeration
    res.status(200).json({
      ok: true,
      message:
        'If an unlocked demo purchase matches this email, a 6-digit verification code has been sent.',
    });
  } catch (err) {
    console.error('request-access-otp error:', err);
    res.status(500).json({ ok: false, error: 'Unable to send verification code right now.' });
  }
}

