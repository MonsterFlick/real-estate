'use client';

import { useRef } from 'react';
import Link from 'next/link';
import { motion, useScroll, useTransform, useSpring } from 'framer-motion';
import { Search, ChevronDown, ArrowUpRight, ArrowDown } from 'lucide-react';
import type { NavTab } from './Navbar';

export interface SearchFilters {
  type: string;
  priceRange: string;
  location: string;
}

interface HeroProps {
  onSearchSubmit: () => void;
  filters: SearchFilters;
  onChangeFilters: (next: SearchFilters) => void;
}

export function Hero({
  filters,
  onChangeFilters,
  onSearchSubmit,
}: HeroProps) {
  const heroRef = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end end'],
  });

  // Smooth spring-damped scroll progress for silky Lenis-synced motion
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 120,
    damping: 26,
    restDelta: 0.001,
  });

  // 1. Full-screen image starts zoomed in (1.18) and zooms out to 1.0 ONLY as user scrolls
  const imageScale = useTransform(smoothProgress, [0, 0.7], [1.18, 1]);
  const overlayOpacity = useTransform(smoothProgress, [0.05, 0.55], [0.2, 0.85]);

  // 2. "Scroll to continue" prompt visible at start, fades out smoothly on first scroll
  const scrollCueOpacity = useTransform(smoothProgress, [0, 0.16], [1, 0]);
  const scrollCueY = useTransform(smoothProgress, [0, 0.16], [0, -18]);

  // 3. Centered Apple-style cursive "kanso" brush-wipe reveal + dock/featured entrance on scroll
  const kansoOpacity = useTransform(smoothProgress, [0.12, 0.36], [0, 1]);
  const kansoScale = useTransform(smoothProgress, [0.12, 0.48], [0.9, 1]);
  const kansoClip = useTransform(
    smoothProgress,
    [0.12, 0.48],
    ['inset(0% 100% 0% 0%)', 'inset(0% 0% 0% 0%)'],
  );

  const dockOpacity = useTransform(smoothProgress, [0.24, 0.58], [0, 1]);
  const dockY = useTransform(smoothProgress, [0.24, 0.58], [56, 0]);

  const featuredOpacity = useTransform(smoothProgress, [0.34, 0.66], [0, 1]);
  const featuredY = useTransform(smoothProgress, [0.34, 0.66], [48, 0]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSearchSubmit();
  };

  return (
    <section ref={heroRef} className="relative w-full h-[200vh]">
      <div className="sticky top-0 w-full h-[100svh] p-2.5 sm:p-4 lg:p-5 flex flex-col">
        {/* Full-Screen Architectural Hero Frame */}
        <div className="relative flex-1 w-full rounded-[32px] sm:rounded-[40px] overflow-hidden smooth-corner bg-[#141311] flex flex-col justify-end shadow-[0_24px_70px_-20px_rgba(20,19,17,0.34)]">
          {/* Scroll-Driven Zoom-Out Background */}
          <div className="absolute inset-0 overflow-hidden">
            <motion.img
              src="/images/hero-villa.jpg"
              alt="Modern twilight concrete and glass cliffside villa overlooking the ocean"
              style={{ scale: imageScale }}
              className="w-full h-full object-cover object-center will-change-transform"
            />
            <motion.div
              style={{ opacity: overlayOpacity }}
              className="absolute inset-0 bg-gradient-to-r from-[#141311]/90 via-[#141311]/50 to-[#141311]/20"
            />
            <motion.div
              style={{ opacity: overlayOpacity }}
              className="absolute inset-0 bg-gradient-to-t from-[#141311]/90 via-transparent to-[#141311]/30"
            />
          </div>

          {/* Initial "Scroll to continue" Indicator (visible before scrolling) */}
          <motion.div
            style={{ opacity: scrollCueOpacity, y: scrollCueY }}
            className="absolute inset-x-0 bottom-24 sm:bottom-28 z-20 flex flex-col items-center justify-center pointer-events-none"
          >
            <motion.div
              animate={{ y: [0, 6, 0] }}
              transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
              className="inline-flex items-center gap-2.5 rounded-full bg-[#141311]/70 backdrop-blur-xl border border-white/15 px-5 py-2.5 text-white text-[13px] font-medium tracking-wide shadow-lg"
            >
              <span>Scroll to continue</span>
              <ArrowDown className="w-3.5 h-3.5 text-[#E88446]" />
            </motion.div>
          </motion.div>

          {/* Centered Apple-Style Cursive "kanso" revealed with brush-wipe on scroll */}
          <div className="absolute inset-0 z-10 flex items-center justify-center pointer-events-none px-4 pb-16">
            <motion.div
              style={{
                opacity: kansoOpacity,
                scale: kansoScale,
                clipPath: kansoClip,
              }}
              className="will-change-transform select-none text-center"
            >
              <span
                style={{ fontFamily: 'var(--font-script), cursive' }}
                className="block text-white text-[96px] sm:text-[148px] lg:text-[196px] leading-none tracking-normal drop-shadow-[0_12px_40px_rgba(0,0,0,0.45)]"
              >
                kanso
              </span>
            </motion.div>
          </div>

          {/* Bottom Asymmetric Grid: Appears smoothly as user scrolls */}
          <div className="relative z-20 px-5 sm:px-10 lg:px-14 pb-20 sm:pb-24 pt-20 flex flex-col xl:flex-row xl:items-end justify-between gap-8">
            {/* Left Column: Sleek Inline Quick Search Bar (headline removed from left) */}
            <div className="w-full max-w-[780px]">
              {/* Sleek Inline Quick Search Capsule */}
              <motion.div
                style={{ opacity: dockOpacity, y: dockY }}
                className="w-full will-change-transform"
              >
                <form
                  onSubmit={handleSubmit}
                  className="bg-[#141311]/90 backdrop-blur-xl rounded-[28px] md:rounded-full p-2.5 md:pl-6 md:pr-2.5 flex flex-col md:flex-row md:items-center gap-2 md:gap-0 shadow-[0_24px_60px_-12px_rgba(0,0,0,0.5)]"
                >
                  {/* Residence Type */}
                  <div className="flex-1 min-w-0 px-3 py-1.5 md:py-1 md:pr-4 md:border-r md:border-white/12">
                    <label
                      htmlFor="filter-type"
                      className="block text-white/50 text-[10.5px] font-semibold uppercase tracking-wider mb-0.5"
                    >
                      Residence
                    </label>
                    <div className="relative flex items-center">
                      <select
                        id="filter-type"
                        value={filters.type}
                        onChange={(e) => onChangeFilters({ ...filters, type: e.target.value })}
                        className="w-full appearance-none bg-transparent text-white text-[14px] font-medium pr-6 focus:outline-none cursor-pointer [&>option]:bg-[#141311] [&>option]:text-white"
                      >
                        <option value="All">All Styles</option>
                        <option value="Villa">Coastal Villa</option>
                        <option value="Modern House">Modern House</option>
                        <option value="Penthouse">Penthouse</option>
                        <option value="Waterfront">Waterfront</option>
                      </select>
                      <ChevronDown className="w-4 h-4 text-white/60 absolute right-0 pointer-events-none" />
                    </div>
                  </div>

                  {/* Budget */}
                  <div className="flex-1 min-w-0 px-3 py-1.5 md:py-1 md:px-5 md:border-r md:border-white/12">
                    <label
                      htmlFor="filter-price"
                      className="block text-white/50 text-[10.5px] font-semibold uppercase tracking-wider mb-0.5"
                    >
                      Price Range
                    </label>
                    <div className="relative flex items-center">
                      <select
                        id="filter-price"
                        value={filters.priceRange}
                        onChange={(e) => onChangeFilters({ ...filters, priceRange: e.target.value })}
                        className="w-full appearance-none bg-transparent text-white text-[14px] font-medium pr-6 focus:outline-none cursor-pointer [&>option]:bg-[#141311] [&>option]:text-white"
                      >
                        <option value="All">Any Budget</option>
                        <option value="Under3M">Under $3M / Lease</option>
                        <option value="3Mto5M">$3M – $5M</option>
                        <option value="Over5M">$5M+</option>
                      </select>
                      <ChevronDown className="w-4 h-4 text-white/60 absolute right-0 pointer-events-none" />
                    </div>
                  </div>

                  {/* Location */}
                  <div className="flex-1 min-w-0 px-3 py-1.5 md:py-1 md:px-5">
                    <label
                      htmlFor="filter-location"
                      className="block text-white/50 text-[10.5px] font-semibold uppercase tracking-wider mb-0.5"
                    >
                      Market
                    </label>
                    <div className="relative flex items-center">
                      <select
                        id="filter-location"
                        value={filters.location}
                        onChange={(e) => onChangeFilters({ ...filters, location: e.target.value })}
                        className="w-full appearance-none bg-transparent text-white text-[14px] font-medium pr-6 focus:outline-none cursor-pointer [&>option]:bg-[#141311] [&>option]:text-white"
                      >
                        <option value="All">All Markets</option>
                        <option value="Malibu">Malibu, CA</option>
                        <option value="Pacific Palisades">Pacific Palisades, CA</option>
                        <option value="Beverly Hills">Beverly Hills, CA</option>
                        <option value="Aspen">Aspen, CO</option>
                        <option value="Miami">Miami, FL</option>
                        <option value="Laguna Beach">Laguna Beach, CA</option>
                      </select>
                      <ChevronDown className="w-4 h-4 text-white/60 absolute right-0 pointer-events-none" />
                    </div>
                  </div>

                  {/* Proportional Pill Search CTA */}
                  <motion.button
                    type="submit"
                    whileHover={{ scale: 1.03 }}
                    whileTap={{ scale: 0.96 }}
                    className="w-full md:w-auto shrink-0 rounded-full bg-[#D96B27] hover:bg-[#C25A1A] text-white font-semibold text-[13.5px] px-6 py-3.5 inline-flex items-center justify-center gap-2 shadow-[0_8px_24px_rgba(217,107,39,0.4)] transition-colors cursor-pointer"
                  >
                    <Search className="w-4 h-4 stroke-[2.3]" />
                    <span>Explore</span>
                  </motion.button>
                </form>
              </motion.div>
            </div>

            {/* Right Column: Floating Featured Residence Card */}
            <motion.div
              style={{ opacity: featuredOpacity, y: featuredY }}
              whileHover={{ y: -4 }}
              whileTap={{ scale: 0.98 }}
              className="hidden xl:block will-change-transform"
            >
              <Link
                href="/properties/pacific-cliff-pavilion"
                className="flex items-center gap-4 text-left rounded-[24px] bg-[#141311]/78 hover:bg-[#141311]/92 backdrop-blur-xl p-3.5 pr-5 max-w-[340px] smooth-corner transition-colors"
              >
                <img
                  src="/images/hero-villa.jpg"
                  alt="Pacific Cliff Pavilion"
                  className="w-16 h-16 rounded-[16px] object-cover shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#E88446]">
                    Featured · Malibu
                  </span>
                  <p className="text-[15px] font-semibold text-white truncate mt-0.5">
                    Pacific Cliff Pavilion
                  </p>
                  <p className="text-[13px] text-white/70 tabular-nums">$4,850,000 · 5,400 sq ft</p>
                </div>
                <span className="w-9 h-9 rounded-full bg-white text-[#141311] flex items-center justify-center shrink-0">
                  <ArrowUpRight className="w-4 h-4 stroke-[2.2]" />
                </span>
              </Link>
            </motion.div>
          </div>
        </div>
      </div>
    </section>
  );
}

export type { NavTab };
