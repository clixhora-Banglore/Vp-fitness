import { motion } from 'framer-motion';
import { ArrowRight, CheckCircle2, Clock, Flame, Music, Users } from 'lucide-react';
import { DEMO_INCLUDES, STUDIO_INFO, type BenefitItem } from '../data/studioData';

function renderIncludeIcon(icon: BenefitItem['icon']) {
  switch (icon) {
    case 'music':
      return <Music className="w-5 h-5" />;
    case 'flame':
      return <Flame className="w-5 h-5" />;
    case 'users':
      return <Users className="w-5 h-5" />;
    case 'check':
    default:
      return <CheckCircle2 className="w-5 h-5" />;
  }
}

export function PricingDemoSection() {
  return (
    <section id="demo-details" className="py-8 md:py-12 px-5 sm:px-8">
      <div className="max-w-5xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={{ duration: 0.45, ease: [0.2, 0, 0, 1] }}
          className="rounded-xl glass-card shadow-sm p-6 sm:p-10 md:p-12"
        >
          {/* Header & Duration Pill */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-8 border-b border-outline/15">
            <div className="flex flex-col gap-2">
              <span className="inline-flex self-start items-center rounded-full bg-accent text-on-accent px-3.5 py-1 font-label text-label-sm uppercase tracking-wider">
                Demo Pricing • Zero Online Payment
              </span>
              <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface text-balance">
                Your ₹29 Demo Session
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="inline-flex items-center gap-2 rounded-full bg-primary text-on-primary px-4 py-2">
                <Clock className="w-4 h-4" />
                <span className="font-label text-label-sm uppercase tracking-wider tabular-nums">
                  {STUDIO_INFO.sessionDuration} • Beginner Friendly
                </span>
              </div>
              <div className="inline-flex items-center gap-1.5 rounded-full bg-surface-container border border-outline/15 px-4 py-2">
                <span className="font-display text-title-lg font-bold text-on-surface tabular-nums">
                  ₹29
                </span>
                <span className="font-label text-label-sm text-on-surface-variant">
                  Pay at Studio
                </span>
              </div>
            </div>
          </div>

          {/* 4 Included Items */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 py-8">
            {DEMO_INCLUDES.map((item) => (
              <article
                key={item.id}
                className="rounded-lg bg-white/90 border border-outline/15 p-6 flex items-start gap-4 hover:border-primary/30 transition-colors"
              >
                <span className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-surface-container text-primary shrink-0">
                  {renderIncludeIcon(item.icon)}
                </span>
                <div className="flex flex-col gap-1">
                  <h3 className="font-title text-title-md text-on-surface">{item.title}</h3>
                  <p className="font-body text-body-md text-on-surface-variant">
                    {item.description}
                  </p>
                </div>
              </article>
            ))}
          </div>

          {/* Bottom Price-Anchor Row */}
          <div className="pt-5 border-t border-outline/15 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <p className="font-body text-body-md text-on-surface-variant">
              Try the vibe for{' '}
              <span className="font-semibold text-on-surface tabular-nums">₹29</span> before
              committing to any monthly plan. Reserve now and pay directly at the studio.
            </p>
            <a
              href="#book-slot"
              className="font-label text-label-lg text-on-surface hover:text-primary underline decoration-primary decoration-2 underline-offset-4 inline-flex items-center gap-1.5 shrink-0"
            >
              <span>Reserve my spot</span>
              <ArrowRight className="w-4 h-4 text-primary" />
            </a>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

