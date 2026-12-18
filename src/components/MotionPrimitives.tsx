'use client';

import type { ReactNode } from 'react';
import { motion } from 'framer-motion';

export const EXPO_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

interface MaskedLineProps {
  children: ReactNode;
  delay?: number;
  className?: string;
}

/**
 * Slides typography up cleanly from behind a baseline mask on scroll.
 * Observes the outer un-transformed wrapper so IntersectionObserver always fires reliably.
 */
export function MaskedLine({ children, delay = 0, className = '' }: MaskedLineProps) {
  return (
    <motion.span
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, amount: 0.15 }}
      className={`block overflow-hidden ${className}`}
    >
      <motion.span
        variants={{
          hidden: { y: '110%', opacity: 0 },
          visible: {
            y: '0%',
            opacity: 1,
            transition: { duration: 0.85, delay, ease: EXPO_EASE },
          },
        }}
        className="block will-change-transform"
      >
        {children}
      </motion.span>
    </motion.span>
  );
}

interface HairlineRuleProps {
  delay?: number;
  className?: string;
}

/**
 * Draws a horizontal 1px architectural divider from left to right on scroll.
 */
export function HairlineRule({ delay = 0, className = '' }: HairlineRuleProps) {
  return (
    <motion.div
      initial={{ scaleX: 0 }}
      whileInView={{ scaleX: 1 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.85, delay, ease: EXPO_EASE }}
      style={{ transformOrigin: 'left center' }}
      className={`h-px w-full bg-[#E8E4DE] will-change-transform ${className}`}
    />
  );
}
