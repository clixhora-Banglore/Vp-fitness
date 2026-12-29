import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown } from 'lucide-react';
import { FAQ_ITEMS } from '../data/studioData';

export function FaqSection() {
  const [openId, setOpenId] = useState<string>('included');

  return (
    <section id="faqs" className="py-8 md:py-12 px-5 sm:px-8">
      <div className="max-w-3xl mx-auto">
        <div className="mb-10">
          <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface text-balance">
            Frequently Asked Questions
          </h2>
        </div>

        <div className="rounded-xl glass-card shadow-sm px-6 sm:px-8 divide-y divide-outline/20">
          {FAQ_ITEMS.map((faq) => {
            const isOpen = openId === faq.id;
            return (
              <div key={faq.id} className="py-5">
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenId(isOpen ? '' : faq.id)}
                  className="w-full flex items-center justify-between gap-4 text-left font-title text-title-md text-on-surface"
                >
                  <span className="text-balance">{faq.question}</span>
                  <ChevronDown
                    className={`w-5 h-5 text-on-surface-variant shrink-0 transition-transform duration-200 ${
                      isOpen ? 'rotate-180 text-primary' : ''
                    }`}
                  />
                </button>
                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.22, ease: [0.2, 0, 0, 1] }}
                      className="overflow-hidden"
                    >
                      <p className="pt-3 pr-8 font-body text-body-md text-on-surface-variant">
                        {faq.answer}
                      </p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

