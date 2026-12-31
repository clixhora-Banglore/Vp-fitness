import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  CheckCircle2,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  Play,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import { Backdrop } from '../components/Backdrop';
import {
  DEMO_ACCESS_STORAGE_KEY,
  DemoCheckoutModal,
} from '../components/DemoCheckoutModal';
import { FloatingWhatsApp } from '../components/FloatingWhatsApp';
import { Navbar } from '../components/Navbar';
import { SiteFooter } from '../components/SiteFooter';
import { navigateTo, ROUTES } from '../lib/router';

interface VideoAccessResponse {
  ok: boolean;
  unlocked: boolean;
  error?: string;
  message?: string;
  expiresInSeconds?: number;
  video?: {
    id: string;
    title: string;
    description: string;
    durationSeconds: number | null;
    updatedAt: string;
    signedUrl: string;
    thumbnailUrl: string | null;
  } | null;
  customer?: {
    fullName: string;
    email: string;
    mobileNumber: string;
  };
  payment?: {
    razorpayPaymentId: string;
    amount: number;
    currency: string;
    verifiedAt: string;
  };
}

function formatDuration(seconds: number | null | undefined): string {
  if (!seconds || seconds <= 0) return 'Full Session';
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

export function WatchDemoPage() {
  const [loading, setLoading] = useState(true);
  const [accessData, setAccessData] = useState<VideoAccessResponse | null>(null);
  const [checkoutOpen, setCheckoutOpen] = useState(false);

  // Returning customer OTP recovery state
  const [otpEmail, setOtpEmail] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [otpStep, setOtpStep] = useState<'email' | 'code'>('email');
  const [otpLoading, setOtpLoading] = useState(false);
  const [otpMessage, setOtpMessage] = useState<string | null>(null);
  const [otpError, setOtpError] = useState<string | null>(null);

  const checkAccess = useCallback(async (tokenOverride?: string) => {
    const token =
      tokenOverride ??
      (typeof window !== 'undefined' ? localStorage.getItem(DEMO_ACCESS_STORAGE_KEY) : null);

    if (!token) {
      setAccessData({ ok: false, unlocked: false });
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/video-access', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = (await res.json()) as VideoAccessResponse;
      if (!res.ok || !data.unlocked) {
        localStorage.removeItem(DEMO_ACCESS_STORAGE_KEY);
        setAccessData({ ok: false, unlocked: false, error: data.error });
      } else {
        setAccessData(data);
      }
    } catch {
      setAccessData({
        ok: false,
        unlocked: false,
        error: 'Unable to verify video access right now.',
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void checkAccess();
  }, [checkAccess]);

  const handleRequestOtp = async (e: FormEvent) => {
    e.preventDefault();
    setOtpError(null);
    setOtpMessage(null);
    setOtpLoading(true);

    try {
      const res = await fetch('/api/request-access-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: otpEmail.trim().toLowerCase() }),
      });
      const data = (await res.json()) as { ok?: boolean; message?: string; error?: string };
      if (!res.ok || !data.ok) {
        setOtpError(data.error || 'Could not send verification code.');
      } else {
        setOtpMessage(data.message || 'Verification code sent.');
        setOtpStep('code');
      }
    } catch {
      setOtpError('Network error while sending code.');
    } finally {
      setOtpLoading(false);
    }
  };

  const handleVerifyOtp = async (e: FormEvent) => {
    e.preventDefault();
    setOtpError(null);
    setOtpMessage(null);
    setOtpLoading(true);

    try {
      const res = await fetch('/api/verify-access-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: otpEmail.trim().toLowerCase(), code: otpCode.trim() }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        accessToken?: string;
        error?: string;
      };
      if (!res.ok || !data.ok || !data.accessToken) {
        setOtpError(data.error || 'Invalid or expired code.');
      } else {
        localStorage.setItem(DEMO_ACCESS_STORAGE_KEY, data.accessToken);
        await checkAccess(data.accessToken);
      }
    } catch {
      setOtpError('Network error while verifying code.');
    } finally {
      setOtpLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen flex flex-col overflow-x-hidden">
      <Backdrop />
      <Navbar variant="solid" />

      <main className="flex-1 px-5 sm:px-8 py-8 md:py-12">
        <div className="max-w-5xl mx-auto flex flex-col gap-6">
          <div className="flex items-center justify-between gap-4">
            <a
              href={ROUTES.home}
              onClick={(e) => {
                e.preventDefault();
                navigateTo(ROUTES.home);
              }}
              className="inline-flex items-center gap-2 rounded-full bg-white/90 hover:bg-primary hover:text-on-primary text-on-surface border border-outline/20 px-4 py-2 font-label text-label-sm shadow-sm transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Home</span>
            </a>

            {accessData?.unlocked && (
              <button
                type="button"
                onClick={() => void checkAccess()}
                className="inline-flex items-center gap-1.5 rounded-full bg-white/85 border border-outline/20 px-3.5 py-2 font-label text-[12px] text-on-surface-variant hover:text-primary transition-colors"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Refresh Video Link</span>
              </button>
            )}
          </div>

          {loading ? (
            <div className="rounded-xl glass-card shadow-sm p-14 flex flex-col items-center justify-center gap-4 text-center">
              <Loader2 className="w-8 h-8 animate-spin text-primary" />
              <p className="font-body text-body-md text-on-surface-variant">
                Verifying your demo video entitlement securely…
              </p>
            </div>
          ) : accessData?.unlocked ? (
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex flex-col gap-6"
            >
              {/* Unlocked Banner */}
              <div className="rounded-xl glass-card shadow-sm p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex flex-col gap-1.5">
                  <span className="inline-flex self-start items-center gap-1.5 rounded-full bg-accent text-on-accent px-3.5 py-1 font-label text-label-sm uppercase tracking-wider">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Payment Verified</span>
                  </span>
                  <h1 className="font-headline text-headline-lg-mobile md:text-headline-md text-on-surface">
                    Your Zumba Demo Is Unlocked!
                  </h1>
                </div>
                <span className="inline-flex items-center gap-1.5 font-label text-label-sm text-primary bg-surface-container px-4 py-2 rounded-full border border-outline/15 shrink-0">
                  <ShieldCheck className="w-4 h-4" />
                  <span>Private Stream • Encrypted</span>
                </span>
              </div>

              {/* Video Player Card */}
              <div className="rounded-xl glass-card shadow-sm p-4 sm:p-6 flex flex-col gap-5">
                {accessData.video?.signedUrl ? (
                  <div className="aspect-video w-full rounded-xl overflow-hidden bg-glow-dark border border-outline/15">
                    <video
                      controls
                      playsInline
                      controlsList="nodownload"
                      poster={accessData.video.thumbnailUrl ?? undefined}
                      src={accessData.video.signedUrl}
                      className="w-full h-full object-contain bg-black"
                    >
                      Your browser does not support video playback.
                    </video>
                  </div>
                ) : (
                  <div className="aspect-video w-full rounded-xl bg-surface-container/60 border border-outline/15 flex flex-col items-center justify-center p-8 text-center gap-3">
                    <Play className="w-10 h-10 text-primary" />
                    <h2 className="font-headline text-title-lg text-on-surface">
                      Demo Video Being Prepared
                    </h2>
                    <p className="font-body text-body-md text-on-surface-variant max-w-md">
                      {accessData.message ||
                        'Your ₹29 payment is verified! Our instructor is uploading the latest active video.'}
                    </p>
                  </div>
                )}

                {accessData.video && (
                  <div className="flex flex-col gap-2 px-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h2 className="font-headline text-title-lg sm:text-[24px] font-bold text-on-surface">
                        {accessData.video.title}
                      </h2>
                      <span className="rounded-full bg-surface-container px-3 py-1 font-label text-label-sm text-primary tabular-nums">
                        {formatDuration(accessData.video.durationSeconds)}
                      </span>
                    </div>
                    {accessData.video.description && (
                      <p className="font-body text-body-md text-on-surface-variant">
                        {accessData.video.description}
                      </p>
                    )}
                  </div>
                )}
              </div>

              {/* Payment & Customer Confirmation Card */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="rounded-xl glass-card shadow-sm p-6 flex flex-col gap-2">
                  <h3 className="font-title text-title-md text-on-surface">Customer Details</h3>
                  <p className="font-body text-[14px] text-on-surface-variant">
                    <strong className="text-on-surface">Name:</strong>{' '}
                    {accessData.customer?.fullName}
                  </p>
                  <p className="font-body text-[14px] text-on-surface-variant">
                    <strong className="text-on-surface">Email:</strong>{' '}
                    {accessData.customer?.email}
                  </p>
                  <p className="font-body text-[14px] text-on-surface-variant tabular-nums">
                    <strong className="text-on-surface">Mobile:</strong>{' '}
                    {accessData.customer?.mobileNumber}
                  </p>
                </div>

                <div className="rounded-xl glass-card shadow-sm p-6 flex flex-col gap-2">
                  <h3 className="font-title text-title-md text-on-surface">Payment Confirmation</h3>
                  <p className="font-body text-[14px] text-on-surface-variant tabular-nums">
                    <strong className="text-on-surface">Payment ID:</strong>{' '}
                    {accessData.payment?.razorpayPaymentId || 'Verified'}
                  </p>
                  <p className="font-body text-[14px] text-on-surface-variant tabular-nums">
                    <strong className="text-on-surface">Amount Paid:</strong> ₹
                    {((accessData.payment?.amount ?? 2900) / 100).toFixed(0)} INR
                  </p>
                  <p className="font-body text-[14px] text-on-surface-variant">
                    <strong className="text-on-surface">Status:</strong>{' '}
                    <span className="text-primary font-semibold">Successful & Verified</span>
                  </p>
                </div>
              </div>
            </motion.div>
          ) : (
            /* Locked View + Returning Customer Access Recovery */
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7 rounded-xl glass-card shadow-sm p-8 sm:p-10 flex flex-col items-start justify-center gap-5">
                <span className="inline-flex items-center gap-2 rounded-full bg-surface-container text-primary px-4 py-1.5 font-label text-label-sm uppercase tracking-wider border border-outline/15">
                  <Lock className="w-3.5 h-3.5" />
                  <span>Protected Private Video</span>
                </span>
                <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface text-balance">
                  Unlock the Full Zumba Demo for Just ₹29
                </h1>
                <p className="font-body text-body-md text-on-surface-variant">
                  This private Zumba demo session is hosted securely in encrypted storage and unlocks automatically once your ₹29 Razorpay payment is verified by our server.
                </p>
                <button
                  type="button"
                  onClick={() => setCheckoutOpen(true)}
                  className="inline-flex items-center gap-2 rounded-full bg-primary hover:bg-primary-hover text-on-primary px-7 py-3.5 font-label text-label-lg transition-colors shadow-sm"
                >
                  <Lock className="w-4 h-4" />
                  <span>Unlock Video – ₹29</span>
                </button>
              </div>

              <div className="lg:col-span-5 rounded-xl glass-card shadow-sm p-6 sm:p-8 flex flex-col gap-4">
                <div className="flex items-center gap-2.5">
                  <span className="w-9 h-9 rounded-full bg-accent flex items-center justify-center text-on-accent">
                    <KeyRound className="w-4 h-4" />
                  </span>
                  <div>
                    <h2 className="font-title text-title-md text-on-surface">
                      Already Paid? Restore Access
                    </h2>
                    <p className="font-body text-[12px] text-on-surface-variant">
                      Verify the email used during checkout
                    </p>
                  </div>
                </div>

                {otpStep === 'email' ? (
                  <form onSubmit={handleRequestOtp} className="flex flex-col gap-3">
                    <div className="flex items-center gap-2.5 rounded-xl bg-white border border-outline/20 px-3.5 py-2.5 focus-within:border-primary">
                      <Mail className="w-4 h-4 text-on-surface-variant shrink-0" />
                      <input
                        type="email"
                        required
                        value={otpEmail}
                        onChange={(e) => setOtpEmail(e.target.value)}
                        placeholder="Enter checkout email"
                        className="w-full bg-transparent text-body-md text-on-surface focus:outline-none"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={otpLoading}
                      className="rounded-full bg-glow-dark hover:bg-primary text-white px-5 py-3 font-label text-label-sm transition-colors disabled:opacity-60 flex items-center justify-center gap-2"
                    >
                      {otpLoading && <Loader2 className="w-4 h-4 animate-spin" />}
                      <span>Send Verification Code</span>
                    </button>
                  </form>
                ) : (
                  <form onSubmit={handleVerifyOtp} className="flex flex-col gap-3">
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      required
                      value={otpCode}
                      onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                      placeholder="6-digit code"
                      className="w-full rounded-xl bg-white border border-outline/20 px-4 py-3 text-center text-[20px] font-bold tracking-[6px] tabular-nums text-on-surface focus:outline-none focus:border-primary"
                    />
                    <button
                      type="submit"
                      disabled={otpLoading}
                      className="rounded-full bg-primary hover:bg-primary-hover text-on-primary px-5 py-3 font-label text-label-sm transition-colors disabled:opacity-60 flex items-center justify-center gap-2"
                    >
                      {otpLoading && <Loader2 className="w-4 h-4 animate-spin" />}
                      <span>Verify & Watch Video</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setOtpStep('email');
                        setOtpCode('');
                      }}
                      className="text-[12px] text-primary hover:underline text-left"
                    >
                      Use a different email address
                    </button>
                  </form>
                )}

                {otpMessage && (
                  <p className="rounded-lg bg-surface-container/70 px-3 py-2 text-[12px] text-on-surface">
                    {otpMessage}
                  </p>
                )}
                {otpError && (
                  <p className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-[12px] text-red-700">
                    {otpError}
                  </p>
                )}
              </div>
            </div>
          )}
        </div>
      </main>

      <SiteFooter />
      <FloatingWhatsApp />
      <DemoCheckoutModal open={checkoutOpen} onClose={() => setCheckoutOpen(false)} />
    </div>
  );
}

