import { motion } from 'framer-motion';
import { GALLERY_ITEMS, STUDIO_INFO } from '../data/studioData';

export function AboutGallerySection() {
  const wideItem = GALLERY_ITEMS[0];
  const stackedItems = GALLERY_ITEMS.slice(1);

  return (
    <section id="about" className="py-8 md:py-12 px-5 sm:px-8">
      <div className="max-w-6xl mx-auto">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
          <div className="max-w-xl flex flex-col items-start gap-2.5">
            <span className="inline-flex items-center rounded-full bg-surface-container text-primary border border-outline/15 px-3.5 py-1 font-label text-label-sm uppercase tracking-wider">
              About {STUDIO_INFO.name}
            </span>
            <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface text-balance">
              The Floor Vibe
            </h2>
          </div>
          <p className="font-body text-body-md text-on-surface-variant max-w-md text-pretty">
            VP Fitness Studio blends dance fitness and strength training in a welcoming, women-led, unisex atmosphere built around rhythm over perfection. Show up as you are.
          </p>
        </div>

        {/* Asymmetric 3-Photo Bento Grid (faithful to Stitch layout) */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-stretch">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.45 }}
            className="md:col-span-7 relative rounded-xl overflow-hidden min-h-[280px] md:min-h-[420px] bg-white/90 border border-outline/15 shadow-sm group"
          >
            <img
              src={wideItem.image}
              alt={wideItem.alt}
              loading="lazy"
              className={`w-full h-full object-cover ${wideItem.objectPosition} transition-transform duration-500 group-hover:scale-[1.03]`}
            />
            <div className="absolute bottom-4 left-4 inline-flex items-center gap-2 rounded-full bg-white/90 backdrop-blur-md border border-outline/15 shadow-sm px-4 py-2">
              <span className="font-label text-label-sm uppercase tracking-wider text-on-surface">
                {wideItem.label}
              </span>
            </div>
          </motion.div>

          <div className="md:col-span-5 grid grid-cols-1 gap-5">
            {stackedItems.map((item, idx) => (
              <motion.div
                key={item.id}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.45, delay: 0.08 * (idx + 1) }}
                className="relative rounded-xl overflow-hidden min-h-[220px] bg-white/90 border border-outline/15 shadow-sm group"
              >
                <img
                  src={item.image}
                  alt={item.alt}
                  loading="lazy"
                  className={`w-full h-full object-cover ${item.objectPosition} transition-transform duration-500 group-hover:scale-[1.03]`}
                />
                <div className="absolute bottom-4 left-4 inline-flex items-center gap-2 rounded-full bg-white/90 backdrop-blur-md border border-outline/15 shadow-sm px-4 py-2">
                  <span className="font-label text-label-sm uppercase tracking-wider text-on-surface">
                    {item.label}
                  </span>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

