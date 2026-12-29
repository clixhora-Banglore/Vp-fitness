import { motion } from 'framer-motion';
import { Star } from 'lucide-react';
import { TESTIMONIALS } from '../data/studioData';

export function TestimonialsSection() {
  return (
    <section id="testimonials" className="py-8 md:py-12 px-5 sm:px-8">
      <div className="max-w-6xl mx-auto flex flex-col gap-10">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="flex flex-col items-start gap-3 max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full bg-accent text-on-accent px-4 py-1.5 font-label text-label-sm uppercase tracking-wider">
              Real Member Stories
            </span>
            <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface text-balance">
              Customer Testimonials & Success Stories
            </h2>
          </div>
          <p className="font-body text-body-md text-on-surface-variant max-w-md text-pretty">
            Hear how our community built consistency, stamina, and confidence after starting with the ₹29 Zumba demo.
          </p>
        </div>

        {/* 2-Column Featured Community Visual + 3 Stories */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.45 }}
            className="lg:col-span-7 rounded-xl glass-card shadow-sm p-4 sm:p-5 flex flex-col justify-between gap-4"
          >
            <div className="relative flex-1 min-h-[280px] lg:min-h-0 w-full rounded-lg overflow-hidden bg-surface-container border border-outline/15">
              <img
                src="/images/community-crew.jpg"
                alt="VP Fitness Studio dance crew posing together inside the studio"
                loading="lazy"
                className="w-full h-full object-cover object-[center_20%]"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-on-surface/40 via-transparent to-transparent" />
              <div className="absolute bottom-4 left-4 right-4 flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 rounded-full bg-white/95 backdrop-blur-md px-3.5 py-1.5 font-label text-label-sm text-on-surface shadow-sm">
                  <span className="w-2 h-2 rounded-full bg-primary inline-block" />
                  <span>500+ Happy Dancers</span>
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-accent text-on-accent px-3 py-1.5 font-label text-label-sm shadow-sm">
                  4.9 / 5 Community Rating
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 px-1">
              <div className="flex items-center gap-2.5">
                <span className="w-2.5 h-2.5 rounded-full bg-primary inline-block" aria-hidden="true" />
                <span className="font-title text-title-md text-on-surface">
                  Live Community Batch with Vaishnavi Pradeep
                </span>
              </div>
              <span className="font-label text-label-sm text-on-surface-variant tabular-nums">
                45 Mins • Beginner Friendly
              </span>
            </div>
          </motion.div>

          <div className="lg:col-span-5 flex flex-col justify-between gap-4">
            {TESTIMONIALS.map((item, idx) => (
              <motion.article
                key={item.id}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.4, delay: idx * 0.08 }}
                className="rounded-xl glass-card shadow-sm p-5 flex flex-col gap-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center rounded-full px-3 py-1 font-label text-label-sm ${
                      item.badgeTone === 'accent'
                        ? 'bg-accent/85 text-on-accent'
                        : 'bg-surface-container text-primary'
                    }`}
                  >
                    {item.badge}
                  </span>
                  <span
                    className="inline-flex items-center gap-0.5 text-primary"
                    aria-label="5 out of 5 stars"
                  >
                    {Array.from({ length: 5 }).map((_, starIdx) => (
                      <Star key={starIdx} className="w-3.5 h-3.5 fill-current" />
                    ))}
                  </span>
                </div>
                <p className="font-body text-body-md text-on-surface-variant text-pretty">
                  “{item.quote}”
                </p>
                <span className="font-label text-label-sm text-on-surface">
                  {item.author} • {item.meta}
                </span>
              </motion.article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

