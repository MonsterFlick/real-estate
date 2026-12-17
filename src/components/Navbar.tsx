'use client';

import { motion, useScroll, useSpring } from 'framer-motion';
import type { ListingCategory } from '../data/realEstateData';

export type NavTab = ListingCategory | 'Agents' | 'Contact';

interface NavbarProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  savedCount: number;
}

const NAV_ITEMS: NavTab[] = ['Buy', 'Rent', 'Sell', 'Agents', 'Contact'];

export function Navbar({ activeTab, onSelectTab, savedCount }: NavbarProps) {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 240,
    damping: 32,
    restDelta: 0.001,
  });

  return (
    <>
      {/* Top scroll progress hairline */}
      <motion.div
        style={{ scaleX, transformOrigin: '0%' }}
        className="fixed top-0 left-0 right-0 h-[2.5px] bg-[#D96B27] z-50 pointer-events-none"
      />

      {/* Persistent Floating Bottom Dock */}
      <motion.div
        initial={{ y: 32, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.55, delay: 0.25, ease: [0.22, 1, 0.36, 1] }}
        className="fixed bottom-4 sm:bottom-6 left-1/2 -translate-x-1/2 z-40 max-w-[calc(100%-1.5rem)]"
      >
        <nav
          aria-label="Bottom dock navigation"
          className="flex items-center gap-1 rounded-full bg-[#141311]/90 backdrop-blur-xl p-1.5 shadow-[0_20px_50px_-10px_rgba(20,19,17,0.45)]"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item;
            return (
              <button
                key={item}
                type="button"
                onClick={() => onSelectTab(item)}
                className={`relative px-3.5 sm:px-5 py-2 text-[12.5px] sm:text-[13.5px] font-medium rounded-full transition-colors cursor-pointer whitespace-nowrap ${
                  isActive ? 'text-[#141311]' : 'text-white/80 hover:text-white'
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="bottomDockPill"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-0 bg-white rounded-full shadow-sm"
                  />
                )}
                <span className="relative z-10">{item}</span>
              </button>
            );
          })}

          {savedCount > 0 && (
            <span className="ml-0.5 mr-1 inline-flex items-center gap-1.5 text-[12px] font-semibold text-white bg-white/12 px-3 py-1.5 rounded-full tabular-nums">
              <span className="w-2 h-2 rounded-full bg-[#D96B27]" />
              {savedCount}
            </span>
          )}
        </nav>
      </motion.div>
    </>
  );
}
