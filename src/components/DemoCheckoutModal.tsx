import { useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  CheckCircle2,
  Loader2,
  Lock,
  Mail,
  MessageCircle,
  Phone,
  ShieldCheck,
  User,
  X,
} from 'lucide-react';
import { STUDIO_INFO } from '../data/studioData';
import { navigateTo, ROUTES } from '../lib/router';

interface DemoCheckoutModalProps {
  open: boolean;
  onClose: () => void;
}

interface RazorpayHandlerResponse {
  razorpay_payment_id: string;
  razorpay_order_id: string;
  razorpay_signature: string;
}

interface RazorpayCheckoutOptions {
  key: string;
  amount: number;
  currency: string;
  name: string;
  description: string;
  order_id: string;
  prefill: {
    name: string;
    email: string;
    contact: string;
  };
  theme: {
    color: string;
  };
  handler: (response: RazorpayHandlerResponse) => void;
  modal?: {
    ondismiss?: () => void;
  };
}

interface RazorpayInstance {
  open: () => void;
  on: (event: string, cb: (res: { error?: { description?: string } }) => void) => void;
}

declare global {
  interface Window {
    Razorpay?: new (options: RazorpayCheckoutOptions) => RazorpayInstance;
  }
}

function loadRazorpayScript(): Promise<boolean> {
  return new Promise((resolve) => {
    if (window.Razorpay) {
      resolve(true);
      return;
    }
    const existing = document.getElementById('razorpay-checkout-js');
    if (existing) {
      existing.addEventListener('load', () => resolve(true));
      existing.addEventListener('error', () => resolve(false));
      return;
    }
    const script = document.createElement('script');
    script.id = 'razorpay-checkout-js';
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export const DEMO_ACCESS_STORAGE_KEY = 'vp_demo_access_token';

export function DemoCheckoutModal({ open, onClose }: DemoCheckoutModalProps) {
  const [fullName, setFullName] = useState('');
  const [mobileNumber, setMobileNumber] = useState('');
  const [whatsappNumber, setWhatsappNumber] = useState('');
  const [email, setEmail] = useState('');
  const [sameAsMobile, setSameAsMobile] = useState(true);
  const [loading, setLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [unlocked, setUnlocked] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setStatusMessage(null);

    const trimmedName = fullName.trim();
    const cleanMobile = mobileNumber.replace(/\D/g, '');
    const cleanWhatsapp = sameAsMobile ? cleanMobile : whatsappNumber.replace(/\D/g, '');
    const trimmedEmail = email.trim().toLowerCase();

    if (trimmedName.length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (cleanMobile.length < 10 || cleanMobile.length > 15) {
      setError('Please enter a valid 10-digit mobile number.');
      return;
    }
    if (cleanWhatsapp.length < 10 || cleanWhatsapp.length > 15) {
      setError('Please enter a valid WhatsApp number.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError('Please enter a valid email address.');
      return;
    }

    setLoading(true);
    setStatusMessage('Initializing secure ₹29 Razorpay order…');

    try {
      const sdkLoaded = await loadRazorpayScript();
      if (!sdkLoaded || !window.Razorpay) {
        throw new Error('Unable to load Razorpay Checkout. Please check your internet connection.');
      }

      // 1. Create Razorpay Order strictly on backend
      const orderRes = await fetch('/api/create-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: trimmedName,
          mobileNumber: cleanMobile,
          whatsappNumber: cleanWhatsapp,
          email: trimmedEmail,
        }),
      });

      const orderData = (await orderRes.json()) as {
        ok?: boolean;
        error?: string;
        orderId?: string;
        amount?: number;
        currency?: string;
        keyId?: string;
      };

      if (!orderRes.ok || !orderData.ok || !orderData.orderId || !orderData.keyId) {
        throw new Error(orderData.error || 'Could not start checkout.');
      }

      setStatusMessage('Opening Razorpay Checkout…');

      const rzp = new window.Razorpay({
        key: orderData.keyId,
        amount: orderData.amount ?? 2900,
        currency: orderData.currency ?? 'INR',
        name: STUDIO_INFO.name,
        description: 'Unlock Full Zumba Demo Video (₹29)',
        order_id: orderData.orderId,
        prefill: {
          name: trimmedName,
          email: trimmedEmail,
          contact: cleanMobile,
        },
        theme: { color: '#00545f' },
        handler: async (response) => {
          setStatusMessage('Verifying payment securely on our server…');
          try {
            // 2. Verify signature & captured status strictly on backend
            const verifyRes = await fetch('/api/verify-payment', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
              }),
            });

            const verifyData = (await verifyRes.json()) as {
              ok?: boolean;
              accessToken?: string;
              error?: string;
            };

            if (!verifyRes.ok || !verifyData.ok || !verifyData.accessToken) {
              throw new Error(
                verifyData.error || 'Payment verification failed. Please contact support.'
              );
            }

            localStorage.setItem(DEMO_ACCESS_STORAGE_KEY, verifyData.accessToken);
            setUnlocked(true);
            setStatusMessage('Your Zumba Demo Is Unlocked!');
            setLoading(false);

            setTimeout(() => {
              onClose();
              navigateTo(ROUTES.watchDemo);
            }, 900);
          } catch (verifyErr) {
            setLoading(false);
            setStatusMessage(null);
            setError(
              verifyErr instanceof Error
                ? verifyErr.message
                : 'Payment verification failed. Video remains locked.'
            );
          }
        },
        modal: {
          ondismiss: () => {
            setLoading(false);
            setStatusMessage(null);
          },
        },
      });

      rzp.on('payment.failed', (res) => {
        setLoading(false);
        setStatusMessage(null);
        setError(res.error?.description || 'Payment failed. Please try again.');
      });

      rzp.open();
    } catch (err) {
      setLoading(false);
      setStatusMessage(null);
      setError(err instanceof Error ? err.message : 'Something went wrong.');
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="demo-checkout-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => !loading && onClose()}
            className="absolute inset-0 bg-glow-dark/60 backdrop-blur-sm"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: 0.22, ease: [0.2, 0, 0, 1] }}
            className="relative z-10 w-full max-w-md rounded-2xl bg-white border border-outline/15 shadow-2xl p-6 sm:p-7 flex flex-col gap-5 max-h-[92vh] overflow-y-auto"
          >
            <button
              type="button"
              disabled={loading}
              onClick={onClose}
              aria-label="Close checkout dialog"
              className="absolute top-4 right-4 w-8 h-8 rounded-full bg-surface-container/70 text-on-surface flex items-center justify-center hover:bg-primary hover:text-on-primary transition-colors disabled:opacity-40"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex flex-col gap-1.5 pr-8">
              <span className="inline-flex self-start items-center gap-1.5 rounded-full bg-accent text-on-accent px-3 py-1 font-label text-[11px] uppercase tracking-wider">
                <Lock className="w-3 h-3" />
                <span>₹29 Demo Video Unlock</span>
              </span>
              <h2
                id="demo-checkout-title"
                className="font-headline text-[22px] font-bold text-on-surface"
              >
                Unlock the Full Zumba Demo
              </h2>
              <p className="font-body text-[13px] text-on-surface-variant">
                Enter your details and pay ₹29 via Razorpay. Your private demo video unlocks immediately after server-side payment verification.
              </p>
            </div>

            {unlocked ? (
              <div className="rounded-xl bg-surface-container border border-outline/15 p-5 text-center flex flex-col items-center gap-3">
                <CheckCircle2 className="w-10 h-10 text-primary" />
                <h3 className="font-headline text-title-lg text-on-surface">
                  Your Zumba Demo Is Unlocked!
                </h3>
                <p className="font-body text-label-sm text-on-surface-variant">
                  Redirecting you to the private video player…
                </p>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="flex flex-col gap-3.5" noValidate>
                <div className="flex flex-col gap-1">
                  <label htmlFor="chk-name" className="font-label text-label-sm text-on-surface">
                    Full Name <span className="text-red-600">*</span>
                  </label>
                  <div className="flex items-center gap-2.5 rounded-xl bg-surface/60 border border-outline/20 px-3.5 py-2.5 focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/15">
                    <User className="w-4 h-4 text-on-surface-variant shrink-0" />
                    <input
                      id="chk-name"
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="e.g. Ananya Sharma"
                      className="w-full bg-transparent text-body-md text-on-surface focus:outline-none"
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-1">
                  <label htmlFor="chk-mobile" className="font-label text-label-sm text-on-surface">
                    Mobile Number <span className="text-red-600">*</span>
                  </label>
                  <div className="flex items-center gap-2.5 rounded-xl bg-surface/60 border border-outline/20 px-3.5 py-2.5 focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/15">
                    <Phone className="w-4 h-4 text-on-surface-variant shrink-0" />
                    <input
                      id="chk-mobile"
                      type="tel"
                      required
                      value={mobileNumber}
                      onChange={(e) => setMobileNumber(e.target.value)}
                      placeholder="10-digit mobile number"
                      className="w-full bg-transparent text-body-md text-on-surface tabular-nums focus:outline-none"
                    />
                  </div>
                </div>

                <label className="flex items-center gap-2 text-[12px] text-on-surface-variant cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={sameAsMobile}
                    onChange={(e) => setSameAsMobile(e.target.checked)}
                    className="rounded border-outline/30 text-primary focus:ring-primary"
                  />
                  <span>WhatsApp number is the same as mobile number</span>
                </label>

                {!sameAsMobile && (
                  <div className="flex flex-col gap-1">
                    <label
                      htmlFor="chk-whatsapp"
                      className="font-label text-label-sm text-on-surface"
                    >
                      WhatsApp Number <span className="text-red-600">*</span>
                    </label>
                    <div className="flex items-center gap-2.5 rounded-xl bg-surface/60 border border-outline/20 px-3.5 py-2.5 focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/15">
                      <MessageCircle className="w-4 h-4 text-on-surface-variant shrink-0" />
                      <input
                        id="chk-whatsapp"
                        type="tel"
                        required
                        value={whatsappNumber}
                        onChange={(e) => setWhatsappNumber(e.target.value)}
                        placeholder="10-digit WhatsApp number"
                        className="w-full bg-transparent text-body-md text-on-surface tabular-nums focus:outline-none"
                      />
                    </div>
                  </div>
                )}

                <div className="flex flex-col gap-1">
                  <label htmlFor="chk-email" className="font-label text-label-sm text-on-surface">
                    Email Address <span className="text-red-600">*</span>
                  </label>
                  <div className="flex items-center gap-2.5 rounded-xl bg-surface/60 border border-outline/20 px-3.5 py-2.5 focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/15">
                    <Mail className="w-4 h-4 text-on-surface-variant shrink-0" />
                    <input
                      id="chk-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full bg-transparent text-body-md text-on-surface focus:outline-none"
                    />
                  </div>
                </div>

                {error && (
                  <p className="rounded-lg bg-red-50 border border-red-200 px-3.5 py-2.5 text-[13px] text-red-700">
                    {error}
                  </p>
                )}

                {statusMessage && (
                  <p className="rounded-lg bg-surface-container/70 border border-outline/15 px-3.5 py-2.5 text-[13px] text-on-surface flex items-center gap-2">
                    <Loader2 className="w-4 h-4 animate-spin text-primary shrink-0" />
                    <span>{statusMessage}</span>
                  </p>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="mt-1 inline-flex w-full items-center justify-center gap-2 rounded-full bg-primary hover:bg-primary-hover text-on-primary px-6 py-3.5 font-label text-label-lg transition-colors shadow-sm disabled:opacity-60"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Processing…</span>
                    </>
                  ) : (
                    <>
                      <Lock className="w-4 h-4" />
                      <span>Pay ₹29 & Unlock Demo</span>
                    </>
                  )}
                </button>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[12px] text-on-surface-variant">
                  <span className="inline-flex items-center gap-1">
                    <ShieldCheck className="w-3.5 h-3.5 text-primary" />
                    <span>Secured by Razorpay</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      navigateTo(ROUTES.watchDemo);
                    }}
                    className="font-semibold text-primary hover:underline"
                  >
                    Already paid? Watch here →
                  </button>
                </div>
              </form>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

