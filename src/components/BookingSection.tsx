import { useEffect, useState, type FormEvent } from 'react';
import { motion } from 'framer-motion';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Mail,
  MessageCircle,
  Phone,
  ShieldCheck,
  User,
} from 'lucide-react';
import {
  formatBookingDate,
  TIME_SLOTS,
  type BatchMonth,
} from '../data/studioData';
import { buildWhatsAppBookingUrl, type BookingPayload } from '../lib/whatsapp';
import { GlowButton } from './GlowButton';

interface BookingSectionProps {
  months: BatchMonth[];
  selectedMonthIdx: number;
  selectedDay: number;
  selectedSlot: string;
  prefillContact: string;
  onSelectMonth: (idx: number) => void;
  onSelectDay: (day: number) => void;
  onSelectSlot: (slot: string) => void;
  onPrefillConsumed: () => void;
}

interface FormErrors {
  name?: string;
  phone?: string;
  email?: string;
  slot?: string;
}

interface BookingResult {
  booking: BookingPayload;
  whatsappUrl: string;
  emailSent: boolean;
  emailConfigured: boolean;
  emailNote: string;
}

const WEEKDAY_HEADERS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export function BookingSection({
  months,
  selectedMonthIdx,
  selectedDay,
  selectedSlot,
  prefillContact,
  onSelectMonth,
  onSelectDay,
  onSelectSlot,
  onPrefillConsumed,
}: BookingSectionProps) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [errors, setErrors] = useState<FormErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [result, setResult] = useState<BookingResult | null>(null);

  useEffect(() => {
    if (!prefillContact) return;
    if (prefillContact.includes('@')) {
      setEmail(prefillContact);
    } else {
      setPhone(prefillContact);
    }
    onPrefillConsumed();
  }, [prefillContact, onPrefillConsumed]);

  const currentMonth = months[selectedMonthIdx] ?? months[0];
  const formattedDate = formatBookingDate(currentMonth, selectedDay);

  const validate = (): FormErrors => {
    const next: FormErrors = {};
    const trimmedName = name.trim();
    const trimmedPhone = phone.trim();
    const phoneDigits = trimmedPhone.replace(/\D/g, '');
    const trimmedEmail = email.trim();

    if (trimmedName.length < 2) {
      next.name = 'Please enter your full name.';
    }

    if (phoneDigits.length < 10 || phoneDigits.length > 15) {
      next.phone = 'Please enter a valid 10-digit WhatsApp number.';
    }

    if (trimmedEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      next.email = 'Please enter a valid email address.';
    }

    if (!selectedSlot) {
      next.slot = 'Please choose a preferred batch time.';
    }

    return next;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const validationErrors = validate();
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) return;

    const booking: BookingPayload = {
      name: name.trim(),
      phone: phone.trim(),
      email: email.trim() || undefined,
      date: formattedDate,
      timeSlot: selectedSlot,
    };

    const whatsappUrl = buildWhatsAppBookingUrl(booking);
    setIsSubmitting(true);

    let emailSent = false;
    let emailConfigured = true;
    let emailNote = '';

    try {
      const response = await fetch('/api/book-demo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(booking),
      });

      if (response.ok) {
        const data = (await response.json()) as {
          emailSent?: boolean;
          configured?: boolean;
          customerEmailSent?: boolean;
          message?: string;
        };
        emailSent = Boolean(data.emailSent);
        emailConfigured = data.configured !== false;
        if (emailSent) {
          emailNote = booking.email
            ? `Email confirmation sent to ${booking.email} and our studio team.`
            : 'Booking alert sent to our studio team via email.';
        } else {
          emailNote =
            data.message ||
            'Tap below to send your pre-filled booking message on WhatsApp to confirm your spot.';
        }
      } else {
        emailNote =
          'Email service is currently unavailable. Please tap the WhatsApp button below to complete your booking.';
      }
    } catch {
      emailConfigured = false;
      emailNote =
        'Tap the WhatsApp button below to send your pre-filled booking message and confirm your spot.';
    } finally {
      setIsSubmitting(false);
    }

    setResult({
      booking,
      whatsappUrl,
      emailSent,
      emailConfigured,
      emailNote,
    });

    // Open WhatsApp with the pre-filled booking message in a new tab
    window.open(whatsappUrl, '_blank', 'noopener,noreferrer');
  };

  return (
    <section id="book-slot" className="py-8 md:py-12 px-5 sm:px-8">
      <div className="max-w-6xl mx-auto">
        <div className="text-center max-w-2xl mx-auto mb-10 md:mb-12 flex flex-col gap-3">
          <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface text-balance">
            Pick Your Date & Lock Your ₹29 Spot
          </h2>
          <p className="font-body text-body-md text-on-surface-variant text-pretty">
            Select an upcoming demo date and batch timing below. No online payment required—send your booking via WhatsApp and pay ₹29 at the studio.
          </p>
        </div>

        {/* Two-Column Booking Widget */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.12 }}
          transition={{ duration: 0.45, ease: [0.2, 0, 0, 1] }}
          className="rounded-xl glass-card shadow-sm overflow-hidden"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12">
            {/* Left Side: Monday-first Calendar */}
            <div className="lg:col-span-6 p-6 sm:p-8 lg:p-10 border-b lg:border-b-0 lg:border-r border-outline/15 flex flex-col gap-6">
              <div className="flex items-center justify-between gap-4">
                <button
                  type="button"
                  aria-label="Previous month"
                  disabled={selectedMonthIdx === 0}
                  onClick={() => {
                    if (selectedMonthIdx > 0) {
                      const prevIdx = selectedMonthIdx - 1;
                      onSelectMonth(prevIdx);
                      onSelectDay(months[prevIdx].available[0]);
                    }
                  }}
                  className="inline-flex size-9 items-center justify-center rounded-sm text-on-surface-variant hover:bg-surface-container hover:text-on-surface disabled:opacity-35 disabled:cursor-not-allowed transition-colors"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>

                <h3 className="font-title text-title-lg text-on-surface capitalize">
                  {currentMonth.name}
                </h3>

                <button
                  type="button"
                  aria-label="Next month"
                  disabled={selectedMonthIdx >= months.length - 1}
                  onClick={() => {
                    if (selectedMonthIdx < months.length - 1) {
                      const nextIdx = selectedMonthIdx + 1;
                      onSelectMonth(nextIdx);
                      onSelectDay(months[nextIdx].available[0]);
                    }
                  }}
                  className="inline-flex size-9 items-center justify-center rounded-sm text-on-surface-variant hover:bg-surface-container hover:text-on-surface disabled:opacity-35 disabled:cursor-not-allowed transition-colors"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </div>

              {/* Weekday Labels */}
              <div className="grid grid-cols-7 gap-1 text-center">
                {WEEKDAY_HEADERS.map((wd) => (
                  <span key={wd} className="font-label text-label-sm text-on-surface-variant py-1">
                    {wd}
                  </span>
                ))}
              </div>

              {/* Dates Grid */}
              <div className="grid grid-cols-7 gap-1.5 tabular-nums">
                {Array.from({ length: currentMonth.offsetMon }).map((_, i) => (
                  <div key={`empty-${i}`} />
                ))}

                {Array.from({ length: currentMonth.days }).map((_, idx) => {
                  const day = idx + 1;
                  const isAvailable = currentMonth.available.includes(day);
                  const isSelected = day === selectedDay;

                  return (
                    <button
                      key={day}
                      type="button"
                      disabled={!isAvailable}
                      aria-pressed={isSelected}
                      aria-label={`${formatBookingDate(currentMonth, day)}${isAvailable ? '' : ' (unavailable)'}`}
                      onClick={() => onSelectDay(day)}
                      className={`size-10 mx-auto rounded-full font-label text-label-sm transition-colors duration-state-change flex items-center justify-center ${
                        !isAvailable
                          ? 'text-on-surface-variant/35 cursor-not-allowed'
                          : isSelected
                          ? 'bg-primary text-on-primary font-semibold shadow-sm'
                          : 'bg-surface-container/70 text-on-surface hover:bg-primary/15 hover:text-primary'
                      }`}
                    >
                      {day}
                    </button>
                  );
                })}
              </div>

              {/* Legend */}
              <div className="flex flex-wrap items-center gap-5 pt-3 text-label-sm text-on-surface-variant border-t border-outline/10 mt-auto">
                <span className="inline-flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full bg-primary inline-block" />
                  <span>Selected</span>
                </span>
                <span className="inline-flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full bg-surface-container border border-outline/25 inline-block" />
                  <span>Available</span>
                </span>
                <span className="inline-flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full bg-surface border border-outline/15 inline-block" />
                  <span>No free times</span>
                </span>
              </div>
            </div>

            {/* Right Side: Time Slots & Lead Capture Form */}
            <div className="lg:col-span-6 p-6 sm:p-8 lg:p-10 bg-surface/50 flex flex-col justify-between gap-6">
              {!result ? (
                <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
                  {/* Available Time Slots */}
                  <div className="flex flex-col gap-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="font-title text-title-md text-on-surface">
                          Available times
                        </h3>
                        <p className="font-body text-[12px] text-on-surface-variant">
                          Times are shown in studio local time (IST)
                        </p>
                      </div>
                      <span className="inline-flex items-center rounded-full bg-surface-container text-primary px-3 py-1 font-label text-label-sm tabular-nums shrink-0">
                        {formattedDate}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
                      {TIME_SLOTS.map((slot) => {
                        const isActive = selectedSlot === slot.value;
                        return (
                          <button
                            key={slot.value}
                            type="button"
                            onClick={() => {
                              onSelectSlot(slot.value);
                              setErrors((prev) => ({ ...prev, slot: undefined }));
                            }}
                            aria-pressed={isActive}
                            className={`rounded-full px-3 py-2.5 font-label text-label-sm border transition-colors duration-state-change tabular-nums ${
                              isActive
                                ? 'bg-primary text-on-primary border-primary shadow-sm'
                                : 'bg-white text-on-surface border-outline/25 hover:border-primary hover:text-primary'
                            }`}
                          >
                            {slot.label}
                          </button>
                        );
                      })}
                    </div>
                    {errors.slot && (
                      <p className="font-body text-[12px] text-red-600">{errors.slot}</p>
                    )}
                  </div>

                  {/* Full Name */}
                  <div className="flex flex-col gap-1.5">
                    <label
                      htmlFor="booking-name"
                      className="font-label text-label-sm text-on-surface"
                    >
                      Full Name <span className="text-red-600">*</span>
                    </label>
                    <div className="flex items-center gap-2.5 rounded-xl bg-white border border-outline/20 px-3.5 py-2.5 focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/15 transition">
                      <User className="w-4 h-4 text-on-surface-variant shrink-0" />
                      <input
                        id="booking-name"
                        type="text"
                        required
                        value={name}
                        onChange={(e) => {
                          setName(e.target.value);
                          setErrors((prev) => ({ ...prev, name: undefined }));
                        }}
                        placeholder="e.g. Ananya Sharma"
                        className="w-full bg-transparent border-none p-0 font-body text-body-md text-on-surface placeholder:text-on-surface-variant/60 focus:outline-none"
                      />
                    </div>
                    {errors.name && (
                      <p className="font-body text-[12px] text-red-600">{errors.name}</p>
                    )}
                  </div>

                  {/* WhatsApp Number */}
                  <div className="flex flex-col gap-1.5">
                    <label
                      htmlFor="booking-whatsapp"
                      className="font-label text-label-sm text-on-surface"
                    >
                      WhatsApp Number <span className="text-red-600">*</span>
                    </label>
                    <div className="flex items-center gap-2.5 rounded-xl bg-white border border-outline/20 px-3.5 py-2.5 focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/15 transition">
                      <Phone className="w-4 h-4 text-on-surface-variant shrink-0" />
                      <input
                        id="booking-whatsapp"
                        type="tel"
                        required
                        value={phone}
                        onChange={(e) => {
                          setPhone(e.target.value);
                          setErrors((prev) => ({ ...prev, phone: undefined }));
                        }}
                        placeholder="+91 98765 43210"
                        className="w-full bg-transparent border-none p-0 font-body text-body-md text-on-surface placeholder:text-on-surface-variant/60 focus:outline-none tabular-nums"
                      />
                    </div>
                    {errors.phone && (
                      <p className="font-body text-[12px] text-red-600">{errors.phone}</p>
                    )}
                  </div>

                  {/* Email Address (Optional for confirmation email) */}
                  <div className="flex flex-col gap-1.5">
                    <label
                      htmlFor="booking-email"
                      className="font-label text-label-sm text-on-surface"
                    >
                      Email Address{' '}
                      <span className="font-normal text-on-surface-variant">
                        (Optional — for email confirmation)
                      </span>
                    </label>
                    <div className="flex items-center gap-2.5 rounded-xl bg-white border border-outline/20 px-3.5 py-2.5 focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/15 transition">
                      <Mail className="w-4 h-4 text-on-surface-variant shrink-0" />
                      <input
                        id="booking-email"
                        type="email"
                        value={email}
                        onChange={(e) => {
                          setEmail(e.target.value);
                          setErrors((prev) => ({ ...prev, email: undefined }));
                        }}
                        placeholder="you@example.com"
                        className="w-full bg-transparent border-none p-0 font-body text-body-md text-on-surface placeholder:text-on-surface-variant/60 focus:outline-none"
                      />
                    </div>
                    {errors.email && (
                      <p className="font-body text-[12px] text-red-600">{errors.email}</p>
                    )}
                  </div>

                  {/* Summary Strip (faithful to Stitch) */}
                  <div className="rounded-xl bg-surface-container border border-outline/15 px-4 py-3.5 flex items-center justify-between gap-3">
                    <div className="flex flex-col min-w-0">
                      <span className="font-title text-title-md text-on-surface">
                        Demo Session Pass
                      </span>
                      <span className="font-body text-label-sm text-on-surface-variant tabular-nums truncate">
                        {formattedDate} • {selectedSlot} • Pay at Studio
                      </span>
                    </div>
                    <span className="font-display text-headline-md font-bold text-on-surface tabular-nums shrink-0">
                      ₹29
                    </span>
                  </div>

                  {/* Submit Button */}
                  <GlowButton
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full px-6 py-4 text-label-lg"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Reserving Your Spot…</span>
                      </>
                    ) : (
                      <>
                        <MessageCircle className="w-4 h-4" />
                        <span>Lock My ₹29 Spot</span>
                      </>
                    )}
                  </GlowButton>

                  <p className="flex items-center justify-center gap-1.5 font-body text-[12px] text-on-surface-variant text-center">
                    <ShieldCheck className="w-3.5 h-3.5 text-primary shrink-0" />
                    <span>No online payment collected. Opens WhatsApp to confirm your request.</span>
                  </p>
                </form>
              ) : (
                /* Confirmation State */
                <motion.div
                  initial={{ opacity: 0, scale: 0.98 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="rounded-xl bg-surface-container border border-outline/15 p-6 sm:p-7 flex flex-col items-start gap-4 my-auto"
                >
                  <div className="inline-flex items-center gap-2 rounded-full bg-primary text-on-primary px-3.5 py-1.5">
                    <CheckCircle2 className="w-4 h-4" />
                    <span className="font-label text-label-sm uppercase tracking-wider">
                      Booking Request Ready
                    </span>
                  </div>

                  <h3 className="font-headline text-headline-md text-on-surface">
                    You’re almost on the floor, {result.booking.name}!
                  </h3>

                  <p className="font-body text-body-md text-on-surface-variant">
                    Your ₹29 Demo Session request for{' '}
                    <span className="font-semibold text-on-surface tabular-nums">
                      {result.booking.date} at {result.booking.timeSlot}
                    </span>{' '}
                    has been generated. No payment was charged online—simply pay ₹29 when you arrive at the studio.
                  </p>

                  {result.emailNote && (
                    <div className="w-full rounded-lg bg-white/90 border border-outline/15 px-4 py-3 text-label-sm text-on-surface-variant flex items-start gap-2.5">
                      <Mail className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                      <span>{result.emailNote}</span>
                    </div>
                  )}

                  <div className="flex flex-col sm:flex-row gap-3 w-full pt-1">
                    <a
                      href={result.whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-primary hover:bg-primary-hover text-on-primary px-6 py-3.5 font-label text-label-lg transition-colors shadow-sm"
                    >
                      <MessageCircle className="w-4 h-4" />
                      <span>Send on WhatsApp</span>
                    </a>
                  </div>

                  <button
                    type="button"
                    onClick={() => setResult(null)}
                    className="font-label text-label-sm text-primary hover:text-primary-hover underline underline-offset-4"
                  >
                    Change date, batch time, or details
                  </button>
                </motion.div>
              )}
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

