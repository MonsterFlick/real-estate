'use client';

import { motion } from 'framer-motion';
import { ArrowUp, ArrowUpRight } from 'lucide-react';
import type { NavTab } from './Navbar';
import { MaskedLine } from './MotionPrimitives';

interface FooterProps {
  onSelectTab: (tab: NavTab) => void;
  onBookConsultation: () => void;
  onScrollTop: () => void;
}

export function Footer({ onSelectTab, onBookConsultation, onScrollTop }: FooterProps) {
  return (
    <motion.footer
      id="contact-section"
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
      className="w-full pt-6 pb-2 border-t border-[#E8E4DE]"
    >
      <div className="w-full">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 pb-6">
          <div>
            <MaskedLine delay={0.04}>
              <span className="inline-flex items-center gap-2 text-[20px] font-bold tracking-tight text-[#141311]">
                <span className="w-2.5 h-2.5 rounded-full bg-[#D96B27]" />
                Kanso
              </span>
            </MaskedLine>
            <h2 className="mt-3 text-[30px] sm:text-[40px] leading-[1.12] tracking-[-0.03em] text-[#141311] max-w-lg">
              <MaskedLine delay={0.12}>
                <span className="font-bold">Ready to tour</span>{' '}
                <span className="font-light text-[#78736D]">your next residence in private?</span>
              </MaskedLine>
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <motion.button
              type="button"
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              onClick={onBookConsultation}
              className="inline-flex items-center gap-2 bg-[#D96B27] hover:bg-[#C25A1A] text-white font-semibold text-[14px] px-7 py-3.5 rounded-full transition-colors cursor-pointer"
            >
              Book a consultation
              <ArrowUpRight className="w-4 h-4 stroke-[2.2]" />
            </motion.button>

            <motion.button
              type="button"
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.96 }}
              onClick={onScrollTop}
              aria-label="Back to top"
              className="w-12 h-12 rounded-full border border-[#E8E4DE] hover:border-[#141311] text-[#141311] flex items-center justify-center transition-colors cursor-pointer"
            >
              <ArrowUp className="w-4 h-4" />
            </motion.button>
          </div>
        </div>

        <div className="pt-8 border-t border-[#E8E4DE] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-[13.5px] text-[#78736D]">
          <p>© 2026 Kanso Estates. Architectural Real Estate &amp; Advisory.</p>

          <div className="flex items-center gap-6">
            {(['Buy', 'Rent', 'Sell', 'Agents'] as NavTab[]).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => onSelectTab(tab)}
                className="hover:text-[#141311] transition-colors cursor-pointer"
              >
                {tab}
              </button>
            ))}
          </div>
        </div>
      </div>
    </motion.footer>
  );
}
