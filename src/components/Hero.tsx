'use client';

import { useRef } from 'react';
import Link from 'next/link';
import { motion, useScroll, useTransform } from 'framer-motion';
import { Search, ChevronDown, ArrowUpRight } from 'lucide-react';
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
    offset: ['start start', 'end start'],
  });

  const scrollImageY = useTransform(scrollYProgress, [0, 1], ['0%', '16%']);
  const contentY = useTransform(scrollYProgress, [0, 1], ['0%', '14%']);
  const contentOpacity = useTransform(scrollYProgress, [0, 0.8], [1, 0.1]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSearchSubmit();
  };

  return (
    <section
      ref={heroRef}
      className="relative w-full min-h-[100svh] p-2.5 sm:p-4 lg:p-5 flex flex-col"
    >
      {/* Full-Screen Architectural Hero Frame */}
      <div className="relative flex-1 w-full rounded-[32px] sm:rounded-[40px] overflow-hidden smooth-corner bg-[#141311] flex flex-col justify-end shadow-[0_24px_70px_-20px_rgba(20,19,17,0.34)]">
        {/* On-Load Zoom-Out + Scroll Parallax Background */}
        <motion.div
          style={{ y: scrollImageY }}
          className="absolute inset-0 will-change-transform"
        >
          <motion.img
            src="/images/hero-villa.jpg"
            alt="Modern twilight concrete and glass cliffside villa overlooking the ocean"
            initial={{ scale: 1.14, opacity: 0.85 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 1.35, ease: [0.22, 1, 0.36, 1] }}
            className="w-full h-full object-cover object-center will-change-transform"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#141311]/88 via-[#141311]/45 to-[#141311]/20" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#141311]/88 via-transparent to-[#141311]/30" />
        </motion.div>

        {/* Bottom Asymmetric Grid: Left Headline + Clean Quick Search Bar | Right Featured Card */}
        <motion.div
          style={{ y: contentY, opacity: contentOpacity }}
          className="relative z-20 px-5 sm:px-10 lg:px-14 pb-20 sm:pb-24 pt-20 flex flex-col xl:flex-row xl:items-end justify-between gap-8 will-change-transform"
        >
          {/* Left Column: Original Headline + Sleek Inline Quick Search Bar */}
          <div className="w-full max-w-[780px]">
            <motion.h1
              initial={{ opacity: 0, y: 22 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
              className="text-white text-[40px] sm:text-[58px] lg:text-[72px] leading-[1.03] tracking-[-0.035em]"
            >
              <span className="font-bold">Quiet spaces,</span>
              <br />
              <span className="font-light text-white/90">crafted for </span>
              <span className="font-bold text-[#E88446]">permanence.</span>
            </motion.h1>

            {/* Sleek Inline Quick Search Capsule */}
            <motion.div
              initial={{ opacity: 0, y: 26 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, delay: 0.32, ease: [0.22, 1, 0.36, 1] }}
              className="mt-8 w-full"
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

          {/* Right Column: Floating Featured Residence Card linking to Property Page */}
          <motion.div
            initial={{ opacity: 0, y: 26 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.42, ease: [0.22, 1, 0.36, 1] }}
            whileHover={{ y: -4 }}
            whileTap={{ scale: 0.98 }}
            className="hidden xl:block"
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
        </motion.div>
      </div>
    </section>
  );
}

export type { NavTab };
