'use client';

import { useRef, useState } from 'react';
import {
  motion,
  useScroll,
  useTransform,
  useSpring,
  useMotionValueEvent,
} from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';
import { EXPO_EASE, HairlineRule, MaskedLine } from './MotionPrimitives';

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
  const [manualLock, setManualLock] = useState(false);

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start 85%', 'end 20%'],
  });

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 110,
    damping: 26,
    restDelta: 0.001,
  });

  // Automatically highlight 01 -> 02 -> 03 as user scrolls through the section
  useMotionValueEvent(scrollYProgress, 'change', (latest) => {
    if (manualLock) return;
    if (latest < 0.36) {
      setActivePillar(0);
    } else if (latest < 0.68) {
      setActivePillar(1);
    } else {
      setActivePillar(2);
    }
  });

  const photoScale = useTransform(smoothProgress, [0, 0.55, 1], [1.14, 1.0, 1.06]);
  const photoY = useTransform(smoothProgress, [0, 1], [48, -32]);
  const statBarY = useTransform(smoothProgress, [0, 1], [32, -26]);

  const handleSelectPillar = (idx: number) => {
    setManualLock(true);
    setActivePillar(idx);
  };

  return (
    <section
      id="design-standard"
      ref={sectionRef}
      className="w-full px-6 sm:px-10 lg:px-16 xl:px-24 pt-16 sm:pt-24 pb-20 sm:pb-28"
    >
      <div className="max-w-[1680px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
        {/* Left 5 Columns: Masked Editorial Manifesto & Scroll-Reactive Pillars */}
        <div className="lg:col-span-5 flex flex-col justify-between">
          <div>
            <MaskedLine delay={0.04}>
              <span className="inline-flex items-center gap-2 text-[12px] font-semibold uppercase tracking-[0.12em] text-[#78736D]">
                <span className="w-2 h-2 rounded-full bg-[#D96B27]" />
                Design Standard
              </span>
            </MaskedLine>

            <h2 className="mt-3 text-[34px] sm:text-[46px] xl:text-[52px] leading-[1.08] tracking-[-0.03em] text-[#141311]">
              <MaskedLine delay={0.12}>
                <span className="font-bold">Vetted for light,</span>
              </MaskedLine>
              <MaskedLine delay={0.2}>
                <span className="font-light text-[#78736D]">structure, and lasting value.</span>
              </MaskedLine>
            </h2>
          </div>

          {/* Scroll-Reactive & Interactive Pillar List */}
          <div className="mt-10 sm:mt-12">
            <HairlineRule delay={0.18} />
            {PILLARS.map((pillar, idx) => {
              const isSelected = activePillar === idx;
              return (
                <div key={pillar.id}>
                  <motion.button
                    type="button"
                    initial={{ opacity: 0, y: 24 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.25 }}
                    transition={{
                      duration: 0.75,
                      delay: 0.14 + idx * 0.1,
                      ease: EXPO_EASE,
                    }}
                    onClick={() => handleSelectPillar(idx)}
                    className="w-full text-left py-5 sm:py-6 group cursor-pointer focus:outline-none"
                  >
                    <div className="flex items-center justify-between gap-4">
                      <div className="flex items-center gap-4">
                        <span
                          className={`text-[13px] font-semibold tabular-nums transition-colors duration-300 ${
                            isSelected ? 'text-[#D96B27]' : 'text-[#A09A92]'
                          }`}
                        >
                          {pillar.id}
                        </span>
                        <h3
                          className={`text-[18px] sm:text-[20px] font-bold tracking-[-0.015em] transition-colors duration-300 ${
                            isSelected ? 'text-[#141311]' : 'text-[#66615B] group-hover:text-[#141311]'
                          }`}
                        >
                          {pillar.title}
                        </h3>
                      </div>
                      <motion.span
                        animate={{
                          scale: isSelected ? 1.25 : 1,
                          backgroundColor: isSelected ? '#D96B27' : '#E8E4DE',
                        }}
                        transition={{ duration: 0.3, ease: EXPO_EASE }}
                        className="w-2.5 h-2.5 rounded-full"
                      />
                    </div>

                    <motion.div
                      initial={false}
                      animate={{
                        height: isSelected ? 'auto' : 0,
                        opacity: isSelected ? 1 : 0,
                      }}
                      transition={{ duration: 0.45, ease: EXPO_EASE }}
                      className="overflow-hidden"
                    >
                      <p className="pt-3 pl-8 text-[14.5px] leading-[1.6] text-[#78736D]">
                        {pillar.detail}
                      </p>
                    </motion.div>
                  </motion.button>
                  <HairlineRule delay={0.22 + idx * 0.08} />
                </div>
              );
            })}
          </div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.7, delay: 0.32, ease: EXPO_EASE }}
            className="mt-8"
          >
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
          </motion.div>
        </div>

        {/* Right 7 Columns: Clip-Path Curtain Reveal + Parallax Architectural Frame */}
        <motion.div style={{ y: photoY }} className="lg:col-span-7 relative will-change-transform">
          <motion.div
            initial={{ clipPath: 'inset(10% 0% 10% 0% round 36px)', opacity: 0.7 }}
            whileInView={{ clipPath: 'inset(0% 0% 0% 0% round 36px)', opacity: 1 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 1.05, ease: EXPO_EASE }}
            className="relative rounded-[32px] sm:rounded-[40px] overflow-hidden smooth-corner aspect-[4/3.6] sm:aspect-[16/12] bg-[#141311] shadow-[0_28px_70px_-20px_rgba(20,19,17,0.24)]"
          >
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
                    ₹8,450 Cr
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
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}
