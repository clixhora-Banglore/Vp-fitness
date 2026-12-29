import { Resend } from 'resend';

interface BookingRequestBody {
  name?: string;
  phone?: string;
  email?: string;
  date?: string;
  timeSlot?: string;
}

interface ServerlessRequest {
  method?: string;
  body?: BookingRequestBody | string;
}

interface ServerlessResponse {
  status: (code: number) => ServerlessResponse;
  json: (data: Record<string, unknown>) => void;
  setHeader: (name: string, value: string) => void;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function parseBody(body: ServerlessRequest['body']): BookingRequestBody {
  if (!body) return {};
  if (typeof body === 'string') {
    try {
      return JSON.parse(body) as BookingRequestBody;
    } catch {
      return {};
    }
  }
  return body;
}

export default async function handler(req: ServerlessRequest, res: ServerlessResponse) {
  res.setHeader('Content-Type', 'application/json');

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    res.status(405).json({ ok: false, error: 'Method not allowed' });
    return;
  }

  const body = parseBody(req.body);
  const name = (body.name ?? '').trim();
  const phone = (body.phone ?? '').trim();
  const email = (body.email ?? '').trim();
  const date = (body.date ?? '').trim();
  const timeSlot = (body.timeSlot ?? '').trim();

  if (!name || !phone || !date || !timeSlot) {
    res.status(400).json({
      ok: false,
      error: 'Please provide name, WhatsApp number, preferred date, and preferred time slot.',
    });
    return;
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (email && !emailRegex.test(email)) {
    res.status(400).json({
      ok: false,
      error: 'Please provide a valid email address.',
    });
    return;
  }

  const apiKey = process.env.RESEND_API_KEY;
  const adminEmail = process.env.ADMIN_EMAIL;
  const fromEmail = process.env.FROM_EMAIL || 'VP Fitness Studio <onboarding@resend.dev>';
  const studioWhatsapp = (process.env.STUDIO_WHATSAPP_NUMBER || '').replace(/\D/g, '');

  if (!apiKey || !adminEmail) {
    // Gracefully report unconfigured state so WhatsApp click-to-chat still completes the lead capture.
    res.status(200).json({
      ok: true,
      emailSent: false,
      configured: false,
      message:
        'Booking recorded for WhatsApp handoff. Email notifications will activate once RESEND_API_KEY and ADMIN_EMAIL are configured.',
    });
    return;
  }

  const resend = new Resend(apiKey);
  const safeName = escapeHtml(name);
  const safePhone = escapeHtml(phone);
  const safeEmail = email ? escapeHtml(email) : 'Not provided';
  const safeDate = escapeHtml(date);
  const safeSlot = escapeHtml(timeSlot);

  try {
    // 1. Send notification to Studio Admin
    await resend.emails.send({
      from: fromEmail,
      to: [adminEmail],
      replyTo: email || undefined,
      subject: `New ₹29 Zumba Demo Booking: ${name} (${date}, ${timeSlot})`,
      html: `
        <div style="font-family: Arial, sans-serif; color: #00363D; max-width: 560px; margin: 0 auto; padding: 24px; border: 1px solid #d7e5e0; border-radius: 16px; background: #F7FCEE;">
          <h2 style="margin: 0 0 8px; color: #00545f;">New ₹29 Zumba Demo Request</h2>
          <p style="margin: 0 0 20px; color: #2A5C63; font-size: 14px;">A visitor submitted the booking form on the VP Fitness Studio landing page. No online payment was collected (Pay at Studio).</p>
          <table style="width: 100%; border-collapse: collapse; background: #ffffff; border-radius: 12px; overflow: hidden;">
            <tr><td style="padding: 12px 16px; border-bottom: 1px solid #edf3f0; font-weight: bold;">Name</td><td style="padding: 12px 16px; border-bottom: 1px solid #edf3f0;">${safeName}</td></tr>
            <tr><td style="padding: 12px 16px; border-bottom: 1px solid #edf3f0; font-weight: bold;">WhatsApp</td><td style="padding: 12px 16px; border-bottom: 1px solid #edf3f0;">${safePhone}</td></tr>
            <tr><td style="padding: 12px 16px; border-bottom: 1px solid #edf3f0; font-weight: bold;">Email</td><td style="padding: 12px 16px; border-bottom: 1px solid #edf3f0;">${safeEmail}</td></tr>
            <tr><td style="padding: 12px 16px; border-bottom: 1px solid #edf3f0; font-weight: bold;">Preferred Date</td><td style="padding: 12px 16px; border-bottom: 1px solid #edf3f0;">${safeDate}</td></tr>
            <tr><td style="padding: 12px 16px; font-weight: bold;">Preferred Slot</td><td style="padding: 12px 16px;">${safeSlot}</td></tr>
          </table>
        </div>
      `,
    });

    // 2. Send confirmation email to the customer (if email address was provided)
    let customerEmailSent = false;
    if (email) {
      const whatsappNote = studioWhatsapp
        ? `<p style="margin: 16px 0 0; font-size: 14px;"><a href="https://wa.me/${studioWhatsapp}" style="color: #00545f; font-weight: bold;">Chat with us on WhatsApp →</a></p>`
        : '';

      await resend.emails.send({
        from: fromEmail,
        to: [email],
        replyTo: adminEmail,
        subject: `Your ₹29 Zumba Demo Request — VP Fitness Studio (${date})`,
        html: `
          <div style="font-family: Arial, sans-serif; color: #00363D; max-width: 560px; margin: 0 auto; padding: 24px; border: 1px solid #d7e5e0; border-radius: 16px; background: #F7FCEE;">
            <span style="display: inline-block; background: #d6fb00; color: #00363D; font-weight: bold; font-size: 12px; padding: 6px 12px; border-radius: 999px; text-transform: uppercase;">Booking Request Received</span>
            <h2 style="margin: 14px 0 8px; color: #00545f;">See you on the floor, ${safeName}!</h2>
            <p style="margin: 0 0 20px; color: #2A5C63; font-size: 15px;">Thank you for requesting a ₹29 Zumba demo session at VP Fitness Studio. No online payment is needed—simply pay ₹29 when you arrive at the studio.</p>
            <table style="width: 100%; border-collapse: collapse; background: #ffffff; border-radius: 12px; overflow: hidden;">
              <tr><td style="padding: 12px 16px; border-bottom: 1px solid #edf3f0; font-weight: bold;">Date</td><td style="padding: 12px 16px; border-bottom: 1px solid #edf3f0;">${safeDate}</td></tr>
              <tr><td style="padding: 12px 16px; border-bottom: 1px solid #edf3f0; font-weight: bold;">Batch Time</td><td style="padding: 12px 16px; border-bottom: 1px solid #edf3f0;">${safeSlot}</td></tr>
              <tr><td style="padding: 12px 16px; border-bottom: 1px solid #edf3f0; font-weight: bold;">WhatsApp</td><td style="padding: 12px 16px; border-bottom: 1px solid #edf3f0;">${safePhone}</td></tr>
              <tr><td style="padding: 12px 16px; font-weight: bold;">Session Fee</td><td style="padding: 12px 16px;">₹29 (Pay at Studio)</td></tr>
            </table>
            <p style="margin: 16px 0 0; color: #2A5C63; font-size: 13px;">What to bring: Comfortable workout clothes, indoor sneakers, a water bottle, and a small towel.</p>
            ${whatsappNote}
          </div>
        `,
      });
      customerEmailSent = true;
    }

    res.status(200).json({
      ok: true,
      emailSent: true,
      customerEmailSent,
      configured: true,
    });
  } catch (err) {
    console.error('Resend booking email error:', err);
    res.status(502).json({
      ok: false,
      emailSent: false,
      configured: true,
      error: 'Unable to send email notification right now. Please complete your booking via WhatsApp.',
    });
  }
}

