import { useCallback, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, Flame, Footprints, Lock, MessageSquare, Play } from 'lucide-react';
import { navigateTo, ROUTES } from '../lib/router';
import { DemoCheckoutModal } from './DemoCheckoutModal';
import { GlowButton } from './GlowButton';

interface ActiveDemoPreview {
  id: string;
  title: string;
  description: string;
  durationSeconds: number | null;
  updatedAt: string;
  thumbnailUrl: string | null;
}

const DEFAULT_FALLBACK_THUMBNAIL = '/images/gallery-cardio.png';

export function StudioPreviewSection() {
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [preview, setPreview] = useState<ActiveDemoPreview | null>(null);
  const [thumbnailFailed, setThumbnailFailed] = useState(false);

  const loadActivePreview = useCallback(async () => {
    try {
      const res = await fetch('/api/public-demo-preview', { cache: 'no-store' });
      const contentType = res.headers.get('content-type') ?? '';
      if (!res.ok || !contentType.includes('application/json')) return;

      const data = (await res.json()) as {
        ok?: boolean;
        preview?: ActiveDemoPreview | null;
        expiresInSeconds?: number;
      };

      if (data.ok) {
        setPreview(data.preview ?? null);
        setThumbnailFailed(false);
      }
    } catch {
      // Keep fallback image gracefully if preview API is unreachable
    }
  }, []);

  useEffect(() => {
    void loadActivePreview();

    // Refresh signed thumbnail URL every 14 minutes (before 15-min expiry)
    const refreshInterval = window.setInterval(() => {
      void loadActivePreview();
    }, 14 * 60 * 1000);

    // Refresh when visitor returns to the tab so admin thumbnail updates show up cleanly
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        void loadActivePreview();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      window.clearInterval(refreshInterval);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [loadActivePreview]);

  const activeThumbnailSrc =
    preview?.thumbnailUrl && !thumbnailFailed
      ? preview.thumbnailUrl
      : DEFAULT_FALLBACK_THUMBNAIL;

  const thumbnailAlt = preview?.title
    ? `${preview.title} — VP Fitness Studio ₹29 Zumba demo preview`
    : 'Preview of the ₹29 Zumba demo session in VP Fitness Studio';

  return (
    <section id="vsl-demo" className="pt-0 pb-8 md:pb-12 px-5 sm:px-8">
      <div className="max-w-5xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={{ duration: 0.45, ease: [0.2, 0, 0, 1] }}
          className="rounded-xl glass-card shadow-sm p-6 sm:p-10 md:p-12 flex flex-col gap-8"
        >
          <div className="flex flex-col items-start gap-3">
            <span className="inline-flex items-center gap-2 rounded-full bg-accent text-on-accent px-3.5 py-1 font-label text-label-sm uppercase tracking-wider">
              2-Minute Studio Preview
            </span>
            <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface text-balance">
              See What Comes in Your ₹29 Demo
            </h2>
            <p className="font-body text-body-md text-on-surface-variant max-w-2xl text-pretty">
              {preview?.description?.trim()
                ? preview.description
                : 'Explore the music, beginner-friendly pacing, and uplifting studio energy—unlock the private full demo video instantly after verified ₹29 payment.'}
            </p>
          </div>

          {/* 16:9 Locked Preview Frame */}
          <div className="relative aspect-video w-full rounded-xl overflow-hidden bg-white border border-outline/15 shadow-sm group">
            <img
              src={activeThumbnailSrc}
              alt={thumbnailAlt}
              onError={() => {
                if (activeThumbnailSrc !== DEFAULT_FALLBACK_THUMBNAIL) {
                  setThumbnailFailed(true);
                }
              }}
              className="w-full h-full object-cover object-center transition-transform duration-500 group-hover:scale-[1.02]"
              loading="lazy"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-glow-dark/55 via-glow-dark/15 to-transparent" />

            <div className="absolute top-4 left-4 inline-flex items-center gap-2 rounded-full bg-white/95 backdrop-blur-md border border-outline/15 px-3.5 py-1.5 shadow-sm">
              <Lock className="w-3.5 h-3.5 text-primary" />
              <span className="font-label text-label-sm text-on-surface tabular-nums">
                {preview?.title?.trim() ? `${preview.title} • ₹29` : 'Full Demo Video • ₹29'}
              </span>
            </div>

            <button
              type="button"
              onClick={() => setCheckoutOpen(true)}
              aria-label="Unlock full ₹29 Zumba demo video"
              className="absolute inset-0 m-auto w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-primary text-on-primary shadow-lg flex items-center justify-center transition-transform duration-state-change hover:scale-105 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
            >
              <Play className="w-7 h-7 sm:w-8 sm:h-8 fill-current ml-1" />
            </button>

            <div className="hidden sm:flex absolute bottom-4 left-4 right-4 items-center justify-between gap-3">
              <span className="font-label text-label-sm text-white/95 drop-shadow">
                Unlock the Full Zumba Demo for Just ₹29
              </span>
              <button
                type="button"
                onClick={() => navigateTo(ROUTES.watchDemo)}
                className="rounded-full bg-white/90 hover:bg-white text-on-surface px-3.5 py-1.5 font-label text-[12px] font-semibold transition-colors"
              >
                Already unlocked? Watch →
              </button>
            </div>
          </div>

          {/* 3 Preview Highlights */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="rounded-lg bg-white/90 border border-outline/15 p-5 flex items-start gap-3.5">
              <span className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-surface-container text-primary shrink-0">
                <Footprints className="w-4 h-4" />
              </span>
              <div className="flex flex-col gap-0.5">
                <h3 className="font-title text-title-md text-on-surface">Guided Warmup</h3>
                <p className="font-body text-label-sm text-on-surface-variant">
                  Easy-to-follow steps from minute one.
                </p>
              </div>
            </div>

            <div className="rounded-lg bg-white/90 border border-outline/15 p-5 flex items-start gap-3.5">
              <span className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-surface-container text-primary shrink-0">
                <Flame className="w-4 h-4" />
              </span>
              <div className="flex flex-col gap-0.5">
                <h3 className="font-title text-title-md text-on-surface">Full Cardio Set</h3>
                <p className="font-body text-label-sm text-on-surface-variant">
                  High-energy Latin & Bollywood beats.
                </p>
              </div>
            </div>

            <div className="rounded-lg bg-white/90 border border-outline/15 p-5 flex items-start gap-3.5">
              <span className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-surface-container text-primary shrink-0">
                <MessageSquare className="w-4 h-4" />
              </span>
              <div className="flex flex-col gap-0.5">
                <h3 className="font-title text-title-md text-on-surface">Cool-Down & Q&A</h3>
                <p className="font-body text-label-sm text-on-surface-variant">
                  Zero pressure—meet the studio crew.
                </p>
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-outline/15 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <p className="font-body text-body-md text-on-surface-variant">
              Secure checkout via Razorpay • Private video unlocks right after verification.
            </p>
            <GlowButton
              type="button"
              onClick={() => setCheckoutOpen(true)}
              className="px-6 py-3.5 text-label-lg self-start sm:self-auto"
            >
              <Lock className="w-4 h-4" />
              <span>Unlock Full Demo – ₹29</span>
              <ArrowRight className="w-4 h-4" />
            </GlowButton>
          </div>
        </motion.div>
      </div>

      <DemoCheckoutModal open={checkoutOpen} onClose={() => setCheckoutOpen(false)} />
    </section>
  );
}
