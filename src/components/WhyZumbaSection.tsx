import { motion } from 'framer-motion';
import { Flame, Scale, Users, Zap } from 'lucide-react';
import { WHY_ZUMBA_ITEMS, type BenefitItem } from '../data/studioData';

function renderIcon(icon: BenefitItem['icon']) {
  switch (icon) {
    case 'scale':
      return <Scale className="w-5 h-5" />;
    case 'zap':
      return <Zap className="w-5 h-5" />;
    case 'flame':
      return <Flame className="w-5 h-5" />;
    case 'users':
    default:
      return <Users className="w-5 h-5" />;
  }
}

export function WhyZumbaSection() {
  return (
    <section id="why-zumba" className="py-8 md:py-12 px-5 sm:px-8">
      <div className="max-w-5xl mx-auto flex flex-col gap-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="flex flex-col items-start gap-3">
            <span className="inline-flex items-center gap-2 rounded-full bg-accent text-on-accent px-3.5 py-1 font-label text-label-sm uppercase tracking-wider">
              Why Choose Zumba
            </span>
            <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface text-balance">
              Real Fitness Results That Feel Like a Party
            </h2>
          </div>
          <p className="font-body text-body-md text-on-surface-variant max-w-md text-pretty">
            Forget boring gym routines. Zumba blends rhythmic cardio with community energy so staying consistent feels effortless.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 md:gap-5">
          {WHY_ZUMBA_ITEMS.map((item, idx) => (
            <motion.article
              key={item.id}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.4, delay: idx * 0.06, ease: [0.2, 0, 0, 1] }}
              className="rounded-xl glass-card p-6 sm:p-7 flex items-start gap-4 hover:shadow-md transition-shadow"
            >
              <span className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-primary text-on-primary shrink-0">
                {renderIcon(item.icon)}
              </span>
              <div className="flex flex-col gap-1.5">
                <h3 className="font-title text-title-lg text-on-surface">{item.title}</h3>
                <p className="font-body text-body-md text-on-surface-variant">
                  {item.description}
                </p>
              </div>
            </motion.article>
          ))}
        </div>
      </div>
    </section>
  );
}

