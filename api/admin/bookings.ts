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

  if (req.method !== 'PATCH') {
    res.setHeader('Allow', 'PATCH');
    res.status(405).json({ ok: false, error: 'Method not allowed' });
    return;
  }

  const body = parseJsonBody<{
    id?: string;
    bookingStatus?: 'pending' | 'confirmed' | 'completed' | 'cancelled';
    adminNotes?: string;
  }>(req.body);

  const id = (body.id ?? '').trim();
  if (!id) {
    res.status(400).json({ ok: false, error: 'Booking id is required.' });
    return;
  }

  const updates: Record<string, unknown> = {};
  if (body.bookingStatus) updates.booking_status = body.bookingStatus;
  if (typeof body.adminNotes === 'string') updates.admin_notes = body.adminNotes;

  const { data, error } = await supabase
    .from('bookings')
    .update(updates)
    .eq('id', id)
    .select('*')
    .single();

  if (error) {
    console.error('admin bookings error:', error);
    res.status(500).json({ ok: false, error: 'Unable to update booking.' });
    return;
  }

  res.status(200).json({ ok: true, booking: data });
}

