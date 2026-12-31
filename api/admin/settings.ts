import { requireAdmin } from '../_lib/auth';
import type { ServerlessRequest, ServerlessResponse } from '../_lib/http';
import { parseJsonBody } from '../_lib/http';
import { getSupabaseAdmin } from '../_lib/supabaseAdmin';

export default async function handler(req: ServerlessRequest, res: ServerlessResponse) {
  res.setHeader('Content-Type', 'application/json');

  const admin = await requireAdmin(req);
  if (!admin) {
    res.status(401).json({ ok: false, error: 'Unauthorized: admin access required.' });
    return;
  }

  const supabase = getSupabaseAdmin();
  if (!supabase) {
    res.status(503).json({ ok: false, error: 'Database is not configured.' });
    return;
  }

  if (req.method === 'GET') {
    const { data, error } = await supabase
      .from('studio_settings')
      .select('*')
      .eq('id', 1)
      .maybeSingle();

    if (error) {
      res.status(500).json({ ok: false, error: 'Unable to fetch settings.' });
      return;
    }

    res.status(200).json({
      ok: true,
      settings: data ?? { id: 1, business_email: '', demo_price_inr: 29 },
    });
    return;
  }

  if (req.method === 'PATCH') {
    const body = parseJsonBody<{
      businessEmail?: string;
      demoPriceInr?: number;
    }>(req.body);

    const businessEmail = (body.businessEmail ?? '').trim();
    if (businessEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(businessEmail)) {
      res.status(400).json({ ok: false, error: 'Please enter a valid business email address.' });
      return;
    }

    const demoPriceInr =
      typeof body.demoPriceInr === 'number' && body.demoPriceInr > 0
        ? Math.round(body.demoPriceInr)
        : 29;

    const { data, error } = await supabase
      .from('studio_settings')
      .upsert({
        id: 1,
        business_email: businessEmail,
        demo_price_inr: demoPriceInr,
      })
      .select('*')
      .single();

    if (error) {
      res.status(500).json({ ok: false, error: 'Unable to save settings.' });
      return;
    }

    res.status(200).json({ ok: true, settings: data });
    return;
  }

  res.setHeader('Allow', 'GET, PATCH');
  res.status(405).json({ ok: false, error: 'Method not allowed' });
}

