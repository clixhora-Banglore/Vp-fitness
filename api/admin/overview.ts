import { requireAdmin } from '../_lib/auth';
import type { ServerlessRequest, ServerlessResponse } from '../_lib/http';
import { getSupabaseAdmin } from '../_lib/supabaseAdmin';

export default async function handler(req: ServerlessRequest, res: ServerlessResponse) {
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Cache-Control', 'no-store');

  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    res.status(405).json({ ok: false, error: 'Method not allowed' });
    return;
  }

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

  try {
    const [customersRes, paymentsRes, accessRes, bookingsRes] = await Promise.all([
      supabase.from('customers').select('*').order('created_at', { ascending: false }),
      supabase.from('payments').select('*').order('created_at', { ascending: false }),
      supabase.from('video_access').select('*').order('granted_at', { ascending: false }),
      supabase.from('bookings').select('*').order('created_at', { ascending: false }),
    ]);

    const customers = customersRes.data ?? [];
    const payments = paymentsRes.data ?? [];
    const videoAccess = accessRes.data ?? [];
    const bookings = bookingsRes.data ?? [];

    const todayKey = new Date().toISOString().slice(0, 10);

    const successfulPayments = payments.filter((p) => p.payment_status === 'successful');
    const failedPayments = payments.filter((p) => p.payment_status === 'failed');
    const pendingPayments = payments.filter((p) => p.payment_status === 'pending');
    const refundedPayments = payments.filter((p) => p.payment_status === 'refunded');

    const totalRevenuePaise = successfulPayments.reduce((sum, p) => sum + (p.amount ?? 0), 0);
    const todaysRevenuePaise = successfulPayments
      .filter((p) => (p.verified_at ?? p.created_at ?? '').slice(0, 10) === todayKey)
      .reduce((sum, p) => sum + (p.amount ?? 0), 0);

    const activeUnlocks = videoAccess.filter((v) => v.access_status === 'active').length;

    // Daily revenue for last 14 days
    const dailyMap = new Map<string, number>();
    for (let i = 13; i >= 0; i--) {
      const d = new Date(Date.now() - i * 86400000);
      dailyMap.set(d.toISOString().slice(0, 10), 0);
    }
    for (const p of successfulPayments) {
      const day = (p.verified_at ?? p.created_at ?? '').slice(0, 10);
      if (dailyMap.has(day)) {
        dailyMap.set(day, (dailyMap.get(day) ?? 0) + (p.amount ?? 0) / 100);
      }
    }

    // Monthly revenue map (YYYY-MM)
    const monthlyMap = new Map<string, number>();
    for (const p of successfulPayments) {
      const month = (p.verified_at ?? p.created_at ?? '').slice(0, 7);
      if (month) {
        monthlyMap.set(month, (monthlyMap.get(month) ?? 0) + (p.amount ?? 0) / 100);
      }
    }

    res.status(200).json({
      ok: true,
      admin,
      stats: {
        totalCustomers: customers.length,
        totalPayments: payments.length,
        successfulPayments: successfulPayments.length,
        failedPayments: failedPayments.length,
        pendingPayments: pendingPayments.length,
        refundedPayments: refundedPayments.length,
        totalRevenueInr: totalRevenuePaise / 100,
        todaysRevenueInr: todaysRevenuePaise / 100,
        totalVideoUnlocks: activeUnlocks,
      },
      charts: {
        dailyRevenue: Array.from(dailyMap.entries()).map(([date, amount]) => ({ date, amount })),
        monthlyRevenue: Array.from(monthlyMap.entries())
          .sort(([a], [b]) => a.localeCompare(b))
          .map(([month, amount]) => ({ month, amount })),
      },
      customers,
      payments,
      videoAccess,
      bookings,
    });
  } catch (err) {
    console.error('admin overview error:', err);
    res.status(500).json({ ok: false, error: 'Failed to load admin overview.' });
  }
}

