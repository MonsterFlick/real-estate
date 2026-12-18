'use client';

import { useEffect, useRef, useState } from 'react';
import { motion, useInView } from 'framer-motion';
import { STATS } from '../data/realEstateData';
import { EXPO_EASE, MaskedLine } from './MotionPrimitives';

function AnimatedCounter({ target, suffix }: { target: number; suffix: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const isInView = useInView(ref, { once: true, amount: 0.4 });
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (!isInView) return;
    let frameId = 0;
    const duration = 1050;
    const start = performance.now();

    const tick = (now: number) => {
      const elapsed = now - start;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setCount(Math.round(eased * target));
      if (progress < 1) {
        frameId = requestAnimationFrame(tick);
      }
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [isInView, target]);

  return (
    <span ref={ref} className="tabular-nums">
      {count}
      {suffix}
    </span>
  );
}

export function StatsStrip() {
  return (
    <section
      id="stats-section"
      className="w-full px-6 sm:px-10 lg:px-16 xl:px-24 py-14 sm:py-18 border-y border-[#E8E4DE] bg-[#F7F5F2]"
    >
      <div className="max-w-[1680px] mx-auto grid grid-cols-2 lg:grid-cols-4 gap-8 sm:gap-12">
        {STATS.map((stat, idx) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 28 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{
              duration: 0.75,
              delay: idx * 0.1,
              ease: EXPO_EASE,
            }}
            className="relative flex flex-col justify-between pl-5 sm:pl-6"
          >
            {/* Animated Vertical Hairline */}
            <motion.span
              initial={{ scaleY: 0 }}
              whileInView={{ scaleY: 1 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.8, delay: idx * 0.1, ease: EXPO_EASE }}
              style={{ transformOrigin: 'top center' }}
              className="absolute left-0 top-0 bottom-0 w-[2px] bg-[#E8E4DE] will-change-transform"
            />

            <div className="inline-flex items-baseline gap-1">
              <span className="text-[44px] sm:text-[56px] xl:text-[64px] font-bold tracking-[-0.04em] leading-none text-[#141311]">
                <AnimatedCounter target={stat.value} suffix={stat.suffix} />
              </span>
              <span className="text-[24px] sm:text-[28px] font-bold text-[#D96B27]">+</span>
            </div>

            <MaskedLine delay={0.14 + idx * 0.08} className="mt-2.5">
              <p className="text-[13.5px] sm:text-[14.5px] font-medium text-[#78736D]">
                {stat.label}
              </p>
            </MaskedLine>
          </motion.div>
        ))}
      </div>
    </section>
  );
}
