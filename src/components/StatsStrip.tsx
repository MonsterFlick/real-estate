'use client';

import { useEffect, useRef, useState } from 'react';
import { motion, useInView } from 'framer-motion';
import { STATS } from '../data/realEstateData';

function AnimatedCounter({ target, suffix }: { target: number; suffix: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const isInView = useInView(ref, { once: true, amount: 0.5 });
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (!isInView) return;
    let frameId = 0;
    const duration = 900;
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
    <section className="w-full px-6 sm:px-10 lg:px-16 xl:px-24 py-12 sm:py-16 border-y border-[#E8E4DE] bg-[#F7F5F2]">
      <div className="max-w-[1680px] mx-auto grid grid-cols-2 lg:grid-cols-4 gap-8 sm:gap-12">
        {STATS.map((stat, idx) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 32, scale: 0.96 }}
            whileInView={{ opacity: 1, y: 0, scale: 1 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{
              duration: 0.6,
              delay: idx * 0.08,
              ease: [0.22, 1, 0.36, 1],
            }}
            className="flex flex-col justify-between border-l-2 border-[#E8E4DE] pl-5 sm:pl-6"
          >
            <div className="inline-flex items-baseline gap-1">
              <span className="text-[44px] sm:text-[56px] xl:text-[64px] font-bold tracking-[-0.04em] leading-none text-[#141311]">
                <AnimatedCounter target={stat.value} suffix={stat.suffix} />
              </span>
              <span className="text-[24px] sm:text-[28px] font-bold text-[#D96B27]">+</span>
            </div>
            <p className="mt-2.5 text-[13.5px] sm:text-[14.5px] font-medium text-[#78736D]">
              {stat.label}
            </p>
          </motion.div>
        ))}
      </div>
    </section>
  );
}
