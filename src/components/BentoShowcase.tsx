'use client';

import { useRef, useState } from 'react';
import { motion, useScroll, useTransform, useSpring } from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';

interface BentoShowcaseProps {
  onExploreClick: () => void;
}

const PILLARS = [
  {
    id: '01',
    title: 'Architectural Curation',
    detail:
      'Every residence is vetted for natural light orientation, material honesty, and structural longevity before entering our private catalog.',
  },
  {
    id: '02',
    title: 'Unfiltered Market Data',
    detail:
      'Review historical comps, engineering inspections, and direct offer scenarios side by side without opaque brokerage markups.',
  },
  {
    id: '03',
    title: 'Private Dusk Walkthroughs',
    detail:
      'Tour coastal and alpine homes at twilight to experience spatial flow, acoustic privacy, and ambient lighting firsthand.',
  },
];

export function BentoShowcase({ onExploreClick }: BentoShowcaseProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const [activePillar, setActivePillar] = useState(0);

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start 90%', 'end start'],
  });

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 120,
    damping: 26,
  });

  const leftY = useTransform(smoothProgress, [0, 0.35], [48, 0]);
  const leftOpacity = useTransform(smoothProgress, [0, 0.25], [0, 1]);
  const photoScale = useTransform(smoothProgress, [0, 0.55, 1], [1.14, 1.0, 1.05]);
  const photoY = useTransform(smoothProgress, [0, 0.4], [54, 0]);
  const statBarY = useTransform(smoothProgress, [0, 1], [34, -24]);

  return (
    <section
      ref={sectionRef}
      className="w-full px-6 sm:px-10 lg:px-16 xl:px-24 pt-16 sm:pt-24 pb-20 sm:pb-28"
    >
      <div className="max-w-[1680px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
        {/* Left 5 Columns: Scroll-Linked Editorial Manifesto & Interactive Pillars */}
        <motion.div
          style={{ y: leftY, opacity: leftOpacity }}
          className="lg:col-span-5 flex flex-col justify-between will-change-transform"
        >
          <div>
            <span className="inline-flex items-center gap-2 text-[12px] font-semibold uppercase tracking-[0.12em] text-[#78736D]">
              <span className="w-2 h-2 rounded-full bg-[#D96B27]" />
              Design Standard
            </span>
            <h2 className="mt-3 text-[34px] sm:text-[46px] xl:text-[52px] leading-[1.08] tracking-[-0.03em] text-[#141311]">
              <span className="font-bold">Vetted for light,</span>{' '}
              <span className="font-light text-[#78736D]">structure, and lasting value.</span>
            </h2>
          </div>

          {/* Interactive Pillar List */}
          <div className="mt-10 sm:mt-12 divide-y divide-[#E8E4DE] border-y border-[#E8E4DE]">
            {PILLARS.map((pillar, idx) => {
              const isSelected = activePillar === idx;
              return (
                <motion.button
                  key={pillar.id}
                  type="button"
                  initial={{ opacity: 0, x: -18 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true, amount: 0.3 }}
                  transition={{ duration: 0.5, delay: idx * 0.08, ease: [0.22, 1, 0.36, 1] }}
                  onClick={() => setActivePillar(idx)}
                  className="w-full text-left py-5 sm:py-6 group cursor-pointer focus:outline-none"
                >
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex items-center gap-4">
                      <span
                        className={`text-[13px] font-semibold tabular-nums transition-colors ${
                          isSelected ? 'text-[#D96B27]' : 'text-[#A09A92]'
                        }`}
                      >
                        {pillar.id}
                      </span>
                      <h3
                        className={`text-[18px] sm:text-[20px] font-bold tracking-[-0.015em] transition-colors ${
                          isSelected ? 'text-[#141311]' : 'text-[#66615B] group-hover:text-[#141311]'
                        }`}
                      >
                        {pillar.title}
                      </h3>
                    </div>
                    <span
                      className={`w-2.5 h-2.5 rounded-full transition-all ${
                        isSelected ? 'bg-[#D96B27] scale-110' : 'bg-[#E8E4DE] group-hover:bg-[#141311]'
                      }`}
                    />
                  </div>

                  <motion.div
                    initial={false}
                    animate={{
                      height: isSelected ? 'auto' : 0,
                      opacity: isSelected ? 1 : 0,
                    }}
                    transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                    className="overflow-hidden"
                  >
                    <p className="pt-3 pl-8 text-[14.5px] leading-[1.6] text-[#78736D]">
                      {pillar.detail}
                    </p>
                  </motion.div>
                </motion.button>
              );
            })}
          </div>

          <div className="mt-8">
            <motion.button
              type="button"
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              onClick={onExploreClick}
              className="inline-flex items-center gap-2.5 bg-[#141311] hover:bg-[#26231F] text-white font-semibold text-[14px] px-7 py-3.5 rounded-full transition-colors cursor-pointer"
            >
              Browse collection
              <span className="w-6 h-6 rounded-full bg-[#D96B27] text-white flex items-center justify-center">
                <ArrowUpRight className="w-3.5 h-3.5 stroke-[2.4]" />
              </span>
            </motion.button>
          </div>
        </motion.div>

        {/* Right 7 Columns: Full-Height Architectural Frame + Floating Espresso Bar */}
        <motion.div style={{ y: photoY }} className="lg:col-span-7 relative will-change-transform">
          <div className="relative rounded-[32px] sm:rounded-[40px] overflow-hidden smooth-corner aspect-[4/3.6] sm:aspect-[16/12] bg-[#141311] shadow-[0_28px_70px_-20px_rgba(20,19,17,0.24)]">
            <motion.img
              style={{ scale: photoScale }}
              src="/images/bento-house.jpg"
              alt="Modern hillside architectural residence glowing at dusk"
              className="w-full h-full object-cover will-change-transform"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-transparent to-transparent" />

            {/* Floating Espresso + Terracotta Metric Bar Inside Frame */}
            <motion.div
              style={{ y: statBarY }}
              className="absolute bottom-5 left-5 right-5 sm:bottom-8 sm:left-8 sm:right-8 rounded-[24px] bg-[#141311]/88 backdrop-blur-xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 smooth-corner will-change-transform"
            >
              <div className="flex items-center gap-6 sm:gap-10">
                <div>
                  <div className="text-[28px] sm:text-[34px] font-bold text-[#E88446] leading-none tabular-nums">
                    18+
                  </div>
                  <div className="text-[12px] text-white/70 mt-1">Years Advisory</div>
                </div>
                <div className="h-9 w-px bg-white/15" />
                <div>
                  <div className="text-[28px] sm:text-[34px] font-bold text-white leading-none tabular-nums">
                    $1.8B
                  </div>
                  <div className="text-[12px] text-white/70 mt-1">Closed Volume</div>
                </div>
              </div>

              <button
                type="button"
                onClick={onExploreClick}
                className="self-start sm:self-auto inline-flex items-center gap-2 bg-[#D96B27] hover:bg-[#C25A1A] text-white font-semibold text-[13px] px-5 py-2.5 rounded-full transition-colors cursor-pointer"
              >
                View Portfolio
                <ArrowUpRight className="w-4 h-4 stroke-[2.2]" />
              </button>
            </motion.div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
