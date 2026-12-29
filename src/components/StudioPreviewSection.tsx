import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Flame, Footprints, MessageSquare, Play, X } from 'lucide-react';
import { GlowButton } from './GlowButton';

export function StudioPreviewSection() {
  const [previewOpen, setPreviewOpen] = useState(false);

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
              Explore the music, beginner-friendly pacing, and uplifting studio energy before you step onto the floor.
            </p>
          </div>

          {/* 16:9 Preview Frame */}
          <div className="relative aspect-video w-full rounded-xl overflow-hidden bg-white border border-outline/15 shadow-sm group">
            <img
              src="/images/gallery-cardio.png"
              alt="Preview of the ₹29 Zumba demo session in VP Fitness Studio"
              className="w-full h-full object-cover object-center transition-transform duration-500 group-hover:scale-[1.02]"
              loading="lazy"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-on-surface/25 via-transparent to-transparent" />

            <div className="absolute top-4 left-4 inline-flex items-center gap-2 rounded-full bg-white/90 backdrop-blur-md border border-outline/15 px-3.5 py-1.5 shadow-sm">
              <span className="w-2 h-2 rounded-full bg-primary inline-block" aria-hidden="true" />
              <span className="font-label text-label-sm text-on-surface tabular-nums">
                01:45 • Inside the ₹29 Session
              </span>
            </div>

            <button
              type="button"
              onClick={() => setPreviewOpen(true)}
              aria-label="Open ₹29 demo session walkthrough"
              className="absolute inset-0 m-auto w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-primary text-on-primary shadow-lg flex items-center justify-center transition-transform duration-state-change hover:scale-105 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
            >
              <Play className="w-7 h-7 sm:w-8 sm:h-8 fill-current ml-1" />
            </button>

            <AnimatePresence>
              {previewOpen && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="absolute inset-0 bg-white/95 backdrop-blur-md flex flex-col items-center justify-center gap-4 p-6 text-center"
                >
                  <button
                    type="button"
                    onClick={() => setPreviewOpen(false)}
                    aria-label="Close walkthrough preview"
                    className="absolute top-4 right-4 w-9 h-9 rounded-full bg-surface-container text-on-surface flex items-center justify-center hover:bg-primary hover:text-on-primary transition-colors"
                  >
                    <X className="w-4 h-4" />
                  </button>
                  <span className="inline-flex items-center gap-2 rounded-full bg-surface-container text-primary px-4 py-1.5 font-label text-label-sm uppercase tracking-wider">
                    45-Min Session Breakdown
                  </span>
                  <h3 className="font-headline text-title-lg sm:text-headline-md text-on-surface">
                    Warmup → Latin & Bollywood Cardio → Cool-Down
                  </h3>
                  <p className="font-body text-body-md text-on-surface-variant max-w-md">
                    Every ₹29 demo starts slow so total beginners catch the groove fast, builds into an upbeat cardio party, and ends with relaxing stretches and Q&A.
                  </p>
                  <a
                    href="#book-slot"
                    onClick={() => setPreviewOpen(false)}
                    className="inline-flex items-center gap-2 rounded-full bg-primary text-on-primary px-6 py-3 font-label text-label-lg hover:bg-primary-hover transition-colors"
                  >
                    <span>Book Your ₹29 Demo</span>
                    <ArrowRight className="w-4 h-4" />
                  </a>
                </motion.div>
              )}
            </AnimatePresence>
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
              Like the vibe? Grab your{' '}
              <span className="font-semibold text-on-surface tabular-nums">₹29</span> demo pass in 10 seconds.
            </p>
            <GlowButton href="#book-slot" className="px-6 py-3 text-label-lg self-start sm:self-auto">
              <span>Book Your ₹29 Demo</span>
              <ArrowRight className="w-4 h-4" />
            </GlowButton>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

