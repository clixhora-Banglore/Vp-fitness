import { motion } from 'framer-motion';
import {
  ArrowRight,
  Calendar,
  Clock,
  Heart,
  MapPin,
  Music,
  Play,
  Users,
  Zap,
} from 'lucide-react';
import {
  formatBookingDate,
  STUDIO_INFO,
  TIME_SLOTS,
  type BatchMonth,
} from '../data/studioData';
import { GlowButton } from './GlowButton';

interface HeroSectionProps {
  months: BatchMonth[];
  selectedMonthIdx: number;
  selectedDay: number;
  selectedSlot: string;
  onQuickDateChange: (monthIdx: number, day: number) => void;
  onQuickSlotChange: (slot: string) => void;
}

export function HeroSection({
  months,
  selectedMonthIdx,
  selectedDay,
  selectedSlot,
  onQuickDateChange,
  onQuickSlotChange,
}: HeroSectionProps) {
  const quickDateOptions = months.flatMap((month, monthIdx) =>
    month.available.slice(0, 6).map((day) => ({
      key: `${monthIdx}-${day}`,
      monthIdx,
      day,
      label: formatBookingDate(month, day),
    }))
  );

  const selectedQuickKey = `${selectedMonthIdx}-${selectedDay}`;

  return (
    <section
      id="hero"
      className="relative flex flex-col md:justify-center overflow-hidden bg-white text-on-surface rounded-b-[28px] md:rounded-none md:min-h-[680px] lg:min-h-[740px] md:max-h-[820px] mb-5 md:mb-6"
    >
      {/* Mobile Dark Teal Gradient Overlay */}
      <div
        className="md:hidden absolute inset-0 z-0 pointer-events-none"
        style={{
          background:
            'linear-gradient(to bottom, rgba(6,40,45,0.55) 0%, rgba(6,40,45,0.18) 40%, rgba(6,40,45,0.88) 100%)',
        }}
        aria-hidden="true"
      />

      {/* Desktop/Tablet Left-to-Right White Gradient Scrim */}
      <div
        className="hidden md:block absolute inset-0 z-0 pointer-events-none"
        style={{
          background:
            'linear-gradient(90deg, rgba(255,255,255,0.96) 0%, rgba(255,255,255,0.86) 38%, rgba(255,255,255,0) 62%)',
        }}
        aria-hidden="true"
      />

      {/* Mobile Full-Bleed Hero Content */}
      <div className="md:hidden relative z-10 flex flex-col justify-between h-full w-full px-5 pt-[78px] pb-7">
        <div className="flex flex-col gap-1.5 text-[12px] leading-snug text-white/95 font-body">
          <span className="inline-flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5 text-accent shrink-0" />
            <span>Women-led studio • {STUDIO_INFO.city}</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-accent shrink-0" />
            <span>{STUDIO_INFO.sessionDuration} beginner session</span>
          </span>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: [0.2, 0, 0, 1] }}
          className="flex flex-col items-start gap-3"
        >
          <span className="text-[12px] uppercase tracking-[2px] font-label font-semibold text-accent">
            ₹29 Trial Class
          </span>

          <h1 className="font-display text-[34px] leading-[1.1] font-bold text-white max-w-[330px]">
            Dance It Out.
            <br />
            Sweat With Zero Stress.
          </h1>

          <p className="font-body text-[14px] leading-[1.5] text-white/85 max-w-[320px]">
            High-energy Zumba for total beginners. No dance experience needed—pay ₹29 at the studio.
          </p>

          <div className="flex items-center gap-3 w-full pt-1">
            <a
              href="#book-slot"
              className="inline-flex items-center justify-center gap-2 rounded-full bg-accent text-glow-dark px-4 py-3 font-label text-[13px] font-semibold shadow-md whitespace-nowrap"
            >
              <span>Book ₹29 Demo</span>
              <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-glow-dark text-accent shrink-0">
                <ArrowRight className="w-3 h-3" />
              </span>
            </a>

            <a
              href="#vsl-demo"
              className="inline-flex items-center justify-center gap-1.5 rounded-full bg-white text-glow-dark px-4 py-3 font-label text-[13px] font-semibold shadow-md whitespace-nowrap"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>Watch Preview</span>
            </a>
          </div>

          <div className="flex items-center gap-3 pt-1">
            <div className="flex -space-x-2.5 shrink-0">
              <img
                src="/images/gallery-beginner.png"
                alt="Studio dancer"
                className="w-8 h-8 rounded-full object-cover border-2 border-white shadow-sm"
              />
              <img
                src="/images/gallery-cardio.png"
                alt="Studio dancer"
                className="w-8 h-8 rounded-full object-cover border-2 border-white shadow-sm"
              />
              <img
                src="/images/gallery-community.png"
                alt="Studio dancer"
                className="w-8 h-8 rounded-full object-cover border-2 border-white shadow-sm"
              />
              <img
                src="/images/trainer-vaishnavi.png"
                alt="Vaishnavi Pradeep"
                className="w-8 h-8 rounded-full object-cover object-top border-2 border-accent shadow-sm"
              />
            </div>
            <div className="flex flex-col min-w-0">
              <span className="font-label text-[12px] font-semibold text-white leading-tight">
                Trusted by 500+ dancers
              </span>
              <span className="font-body text-[11px] text-white/80 leading-tight">
                Women-led • Judgment-free studio
              </span>
            </div>
          </div>
        </motion.div>
      </div>

      {/* Desktop & Tablet Editorial Hero */}
      <div className="hidden md:flex relative z-10 max-w-7xl mx-auto w-full md:px-8 lg:px-12 md:pt-28 md:pb-16 flex-row items-center justify-between">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: [0.2, 0, 0, 1] }}
          className="flex w-[56%] lg:w-full lg:max-w-[530px] xl:max-w-[580px] flex-col items-start gap-5"
        >
          <h1 className="font-display md:text-[44px] md:leading-[1.08] lg:text-display-lg text-on-surface text-balance">
            Dance It Out.
            <br />
            Sweat With Zero Stress
          </h1>

          {/* Signature Stitch Icon Row */}
          <div
            className="inline-flex self-start items-center gap-1.5 px-2.5 py-1.5 rounded-full bg-white border border-outline/15 shadow-sm"
            aria-hidden="true"
          >
            <span className="w-7 h-7 rounded-full bg-surface-container flex items-center justify-center text-primary">
              <Music className="w-4 h-4" />
            </span>
            <span className="w-7 h-7 rounded-full bg-accent/85 flex items-center justify-center text-on-accent">
              <Zap className="w-4 h-4" />
            </span>
            <span className="w-7 h-7 rounded-full bg-surface-container flex items-center justify-center text-primary">
              <Users className="w-4 h-4" />
            </span>
            <span className="w-7 h-7 rounded-full bg-primary flex items-center justify-center text-on-primary">
              <Heart className="w-4 h-4" />
            </span>
          </div>

          <p className="font-body text-body-lg text-on-surface-variant max-w-xl text-pretty">
            Experience a high-energy Zumba demo session for just{' '}
            <span className="font-semibold tabular-nums text-primary bg-accent/80 px-1.5 py-0.5 rounded-sm">
              ₹29
            </span>
            . No dance background required—just show up and move.
          </p>

          {/* Quick Date & Batch Selector Synced with Calendar */}
          <div className="w-full flex flex-col gap-2">
            <div className="w-full flex md:flex-col lg:flex-row md:items-stretch lg:items-center gap-2 md:p-2 lg:p-1.5 md:rounded-lg lg:rounded-full bg-white/95 backdrop-blur-md border border-outline/15 shadow-sm">
              <div className="flex items-center gap-2 px-3 py-1.5 flex-1 min-w-0">
                <div className="flex items-center gap-1.5 flex-1 min-w-0">
                  <Calendar className="w-4 h-4 text-primary shrink-0" />
                  <select
                    aria-label="Select preferred demo date"
                    value={selectedQuickKey}
                    onChange={(e) => {
                      const [mStr, dStr] = e.target.value.split('-');
                      const mIdx = Number(mStr);
                      const dNum = Number(dStr);
                      if (!Number.isNaN(mIdx) && !Number.isNaN(dNum)) {
                        onQuickDateChange(mIdx, dNum);
                      }
                    }}
                    className="w-full bg-transparent border-none p-0 pr-2 font-label text-label-sm text-on-surface focus:outline-none focus:ring-0 cursor-pointer tabular-nums"
                  >
                    {quickDateOptions.map((opt) => (
                      <option key={opt.key} value={opt.key}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <span className="w-px h-5 bg-outline/20 shrink-0" aria-hidden="true" />

                <div className="flex items-center gap-1.5 flex-1 min-w-0">
                  <Clock className="w-4 h-4 text-primary shrink-0" />
                  <select
                    aria-label="Select preferred batch time"
                    value={selectedSlot}
                    onChange={(e) => onQuickSlotChange(e.target.value)}
                    className="w-full bg-transparent border-none p-0 pr-2 font-label text-label-sm text-on-surface focus:outline-none focus:ring-0 cursor-pointer tabular-nums"
                  >
                    {TIME_SLOTS.map((slot) => (
                      <option key={slot.value} value={slot.value}>
                        {slot.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <GlowButton
                href="#book-slot"
                className="md:w-full lg:w-auto px-6 py-3.5 text-label-lg shrink-0"
              >
                <span>Book Your ₹29 Demo</span>
                <ArrowRight className="w-4 h-4" />
              </GlowButton>
            </div>
            <p className="font-body text-label-sm text-on-surface-variant">
              Instant WhatsApp confirmation • Pay ₹29 at studio • No online payment needed
            </p>
          </div>

          {/* Trusted by 500+ Dancers */}
          <div className="flex items-center gap-3">
            <div className="flex -space-x-2.5 shrink-0">
              <img
                src="/images/gallery-beginner.png"
                alt="Participant"
                className="w-9 h-9 rounded-full object-cover border-2 border-white shadow-sm"
              />
              <img
                src="/images/gallery-cardio.png"
                alt="Participant"
                className="w-9 h-9 rounded-full object-cover border-2 border-white shadow-sm"
              />
              <img
                src="/images/gallery-community.png"
                alt="Participant"
                className="w-9 h-9 rounded-full object-cover border-2 border-white shadow-sm"
              />
              <img
                src="/images/trainer-vaishnavi.png"
                alt="Vaishnavi Pradeep"
                className="w-9 h-9 rounded-full object-cover object-top border-2 border-primary shadow-sm"
              />
            </div>
            <div className="flex flex-col min-w-0">
              <span className="font-label text-label-sm text-on-surface">
                Trusted by 500+ dancers
              </span>
              <span className="font-body text-label-sm text-on-surface-variant">
                Women-led • Judgment-free studio
              </span>
            </div>
          </div>
        </motion.div>

        {/* Floating Frosted Badges Around Dancer */}
        <div
          className="relative md:w-[42%] lg:w-[40%] min-h-[430px] lg:min-h-[470px] pointer-events-none"
          aria-hidden="true"
        >
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.15 }}
            className="absolute top-8 right-0 lg:right-2 flex items-center gap-2.5 rounded-lg bg-white/95 backdrop-blur-md border border-outline/15 shadow-md px-3.5 py-2.5"
          >
            <span className="w-2.5 h-2.5 rounded-full bg-primary shrink-0 shadow-[0_0_10px_2px_rgba(0,229,255,0.45)]" />
            <div>
              <span className="font-label text-label-sm text-on-surface block leading-tight">
                Just ₹29 Trial
              </span>
              <span className="font-body text-[11px] text-primary block leading-tight">
                No monthly lock-in
              </span>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: -12 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5, delay: 0.25 }}
            className="absolute top-1/2 -translate-y-1/2 left-0 lg:-left-10 flex items-center gap-2.5 rounded-lg bg-white/95 backdrop-blur-md border border-outline/15 shadow-md px-3.5 py-2.5"
          >
            <span className="w-2.5 h-2.5 rounded-full bg-primary shrink-0 shadow-[0_0_10px_2px_rgba(0,229,255,0.45)]" />
            <div>
              <span className="font-label text-label-sm text-on-surface block leading-tight">
                Full-Body Burn
              </span>
              <span className="font-body text-[11px] text-on-surface-variant block leading-tight">
                High-energy cardio
              </span>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.35 }}
            className="absolute bottom-8 right-0 lg:right-2 flex items-center gap-2.5 rounded-lg bg-white/95 backdrop-blur-md border border-outline/15 shadow-md px-3.5 py-2.5"
          >
            <span className="w-2.5 h-2.5 rounded-full bg-primary shrink-0 shadow-[0_0_10px_2px_rgba(0,229,255,0.45)]" />
            <div>
              <span className="font-label text-label-sm text-on-surface block leading-tight">
                Beginner Friendly
              </span>
              <span className="font-body text-[11px] text-on-surface-variant block leading-tight">
                Zero steps required
              </span>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}

