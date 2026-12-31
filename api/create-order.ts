import type { ServerlessRequest, ServerlessResponse } from './_lib/http';
import { parseJsonBody } from './_lib/http';
import { getSupabaseAdmin } from './_lib/supabaseAdmin';

interface CreateOrderBody {
  fullName?: string;
  mobileNumber?: string;
  whatsappNumber?: string;
  email?: string;
  preferredDate?: string;
  preferredSlot?: string;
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
    res.status(503).json({
      ok: false,
      error:
        'Payment server is not yet configured. Please set Supabase and Razorpay server environment variables.',
    });
    return;
  }

  const body = parseJsonBody<CreateOrderBody>(req.body);
  const fullName = (body.fullName ?? '').trim();
  const mobileNumber = (body.mobileNumber ?? '').replace(/\D/g, '');
  const whatsappNumber = (body.whatsappNumber ?? '').replace(/\D/g, '') || mobileNumber;
  const email = (body.email ?? '').trim().toLowerCase();
  const preferredDate = (body.preferredDate ?? '').trim() || null;
  const preferredSlot = (body.preferredSlot ?? '').trim() || null;

  if (fullName.length < 2) {
    res.status(400).json({ ok: false, error: 'Please enter your full name.' });
    return;
  }
  if (mobileNumber.length < 10 || mobileNumber.length > 15) {
    res.status(400).json({ ok: false, error: 'Please enter a valid 10-digit mobile number.' });
    return;
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    res.status(400).json({ ok: false, error: 'Please enter a valid email address.' });
    return;
  }

  try {
    // Read authoritative demo price from studio_settings (defaults to ₹29 INR)
    const { data: settings } = await supabase
      .from('studio_settings')
      .select('demo_price_inr')
      .eq('id', 1)
      .maybeSingle();

    const priceInr = settings?.demo_price_inr ?? 29;
    const amountPaise = priceInr * 100;

    // 1. Create or reuse customer record
    const { data: existingCustomer } = await supabase
      .from('customers')
      .select('id')
      .eq('email', email)
      .eq('mobile_number', mobileNumber)
      .maybeSingle();

    let customerId: string;
    if (existingCustomer?.id) {
      customerId = existingCustomer.id;
      await supabase
        .from('customers')
        .update({ full_name: fullName, whatsapp_number: whatsappNumber })
        .eq('id', customerId);
    } else {
      const { data: createdCustomer, error: customerError } = await supabase
        .from('customers')
        .insert({
          full_name: fullName,
          mobile_number: mobileNumber,
          whatsapp_number: whatsappNumber,
          email,
        })
        .select('id')
        .single();

      if (customerError || !createdCustomer) {
        throw new Error(customerError?.message || 'Unable to create customer record.');
      }
      customerId = createdCustomer.id;
    }

    // 2. Create real Razorpay Order server-side
    const authToken = Buffer.from(`${razorpayKeyId}:${razorpayKeySecret}`).toString('base64');
    const orderRes = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: {
        Authorization: `Basic ${authToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        amount: amountPaise,
        currency: 'INR',
        receipt: `vp_demo_${customerId.slice(0, 8)}_${Date.now()}`,
        notes: {
          customer_id: customerId,
          customer_name: fullName,
          customer_email: email,
          product: 'VP Fitness Studio ₹29 Zumba Demo',
        },
      }),
    });

    if (!orderRes.ok) {
      const errText = await orderRes.text();
      console.error('Razorpay order creation failed:', errText);
      res.status(502).json({
        ok: false,
        error: 'Could not initialize payment order. Please try again shortly.',
      });
      return;
    }

    const rzpOrder = (await orderRes.json()) as {
      id: string;
      amount: number;
      currency: string;
    };

    // 3. Store pending payment row
    const { data: paymentRow, error: paymentError } = await supabase
      .from('payments')
      .insert({
        customer_id: customerId,
        razorpay_order_id: rzpOrder.id,
        amount: rzpOrder.amount,
        currency: rzpOrder.currency,
        payment_status: 'pending',
      })
      .select('id')
      .single();

    if (paymentError || !paymentRow) {
      throw new Error(paymentError?.message || 'Unable to record pending payment.');
    }

    // 4. Create pending booking record linked to this customer & payment
    await supabase.from('bookings').insert({
      customer_id: customerId,
      payment_id: paymentRow.id,
      preferred_date: preferredDate,
      preferred_slot: preferredSlot,
      booking_status: 'pending',
    });

    res.status(200).json({
      ok: true,
      orderId: rzpOrder.id,
      amount: rzpOrder.amount,
      currency: rzpOrder.currency,
      keyId: razorpayKeyId, // Public Key ID only — secret never leaves server
      customerId,
      paymentId: paymentRow.id,
    });
  } catch (err) {
    console.error('create-order error:', err);
    res.status(500).json({
      ok: false,
      error: 'Unable to start checkout right now. Please try again.',
    });
  }
}

