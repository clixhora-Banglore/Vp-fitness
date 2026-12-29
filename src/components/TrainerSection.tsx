import { motion } from 'framer-motion';
import { ArrowRight, Award, Instagram } from 'lucide-react';
import { TRAINER_PROFILE } from '../data/studioData';

export function TrainerSection() {
  return (
    <section id="trainers" className="py-8 md:py-12 px-5 sm:px-8">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.5, ease: [0.2, 0, 0, 1] }}
        className="max-w-5xl mx-auto rounded-xl glass-card shadow-sm p-6 sm:p-10 md:p-12 grid grid-cols-1 md:grid-cols-12 gap-8 md:gap-12 items-center"
      >
        {/* Left: Portrait */}
        <div className="md:col-span-5">
          <div className="rounded-lg overflow-hidden border border-outline/15 bg-white aspect-[3/4]">
            <img
              src={TRAINER_PROFILE.image}
              alt={`${TRAINER_PROFILE.name} — ${TRAINER_PROFILE.role}`}
              loading="lazy"
              className="w-full h-full object-cover object-top"
            />
          </div>
        </div>

        {/* Right: Details */}
        <div className="md:col-span-7 flex flex-col items-start gap-5">
          <span className="inline-flex items-center gap-2 rounded-full bg-accent text-on-accent px-4 py-1.5 font-label text-label-sm uppercase tracking-wider">
            {TRAINER_PROFILE.role}
          </span>

          <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface text-balance">
            {TRAINER_PROFILE.name}
          </h2>

          <p className="font-body text-body-lg text-on-surface-variant max-w-prose text-pretty">
            {TRAINER_PROFILE.bio}
          </p>

          <ul className="flex flex-col gap-2 w-full">
            {TRAINER_PROFILE.highlights.map((point) => (
              <li
                key={point}
                className="flex items-center gap-2.5 font-label text-label-sm text-on-surface"
              >
                <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-surface-container text-primary shrink-0">
                  <Award className="w-3.5 h-3.5" />
                </span>
                <span>{point}</span>
              </li>
            ))}
          </ul>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <a
              href="#book-slot"
              className="inline-flex items-center gap-2 rounded-full border border-primary text-primary hover:bg-primary hover:text-on-primary px-6 py-3 font-label text-label-lg transition-colors duration-state-change"
            >
              <span>Dance With Me for ₹29</span>
              <ArrowRight className="w-4 h-4" />
            </a>
            <a
              href={TRAINER_PROFILE.instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-full bg-surface-container/80 hover:bg-surface-container text-on-surface px-5 py-3 font-label text-label-sm transition-colors duration-state-change"
            >
              <Instagram className="w-4 h-4 text-primary" />
              <span>{TRAINER_PROFILE.instagramHandle}</span>
            </a>
          </div>
        </div>
      </motion.div>
    </section>
  );
}

