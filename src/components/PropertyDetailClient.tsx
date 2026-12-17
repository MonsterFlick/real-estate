'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Lenis from 'lenis';
import { motion, MotionConfig } from 'framer-motion';
import {
  ArrowLeft,
  ArrowUpRight,
  BedDouble,
  Bath,
  Maximize2,
  MapPin,
  Heart,
  Check,
  Calendar,
  Building2,
} from 'lucide-react';
import type { Property } from '../data/realEstateData';

interface PropertyDetailClientProps {
  property: Property;
  relatedProperties: Property[];
}

export function PropertyDetailClient({
  property,
  relatedProperties,
}: PropertyDetailClientProps) {
  const [saved, setSaved] = useState(false);
  const [email, setEmail] = useState('');
  const [preferredDate, setPreferredDate] = useState('');
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const lenis = new Lenis({
      lerp: 0.085,
      smoothWheel: true,
      wheelMultiplier: 1.05,
    });

    let rafId = 0;
    const raf = (time: number) => {
      lenis.raf(time);
      rafId = requestAnimationFrame(raf);
    };
    rafId = requestAnimationFrame(raf);

    return () => {
      cancelAnimationFrame(rafId);
      lenis.destroy();
    };
  }, []);

  const handleTourSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubmitted(true);
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen w-full bg-[#FBF9F6] text-[#141311]">
        {/* Full-Screen Hero Image with Zoom-Out Load */}
        <section className="relative w-full h-[76svh] min-h-[520px] p-2.5 sm:p-4 lg:p-5">
          <div className="relative w-full h-full rounded-[32px] sm:rounded-[40px] overflow-hidden smooth-corner bg-[#141311] flex flex-col justify-between">
            <motion.img
              src={property.image}
              alt={property.title}
              initial={{ scale: 1.12, opacity: 0.85 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1] }}
              className="absolute inset-0 w-full h-full object-cover will-change-transform"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#141311]/85 via-[#141311]/25 to-[#141311]/45" />

            {/* Top Floating Actions */}
            <div className="relative z-20 flex items-center justify-between px-5 sm:px-10 pt-5 sm:pt-7">
              <Link
                href="/"
                className="inline-flex items-center gap-2 rounded-full bg-[#141311]/65 hover:bg-[#141311]/85 backdrop-blur-md text-white text-[13.5px] font-medium px-4.5 py-2.5 transition-colors"
              >
                <ArrowLeft className="w-4 h-4" />
                Back to Residences
              </Link>

              <motion.button
                type="button"
                whileTap={{ scale: 0.92 }}
                onClick={() => setSaved((s) => !s)}
                className={`inline-flex items-center gap-2 rounded-full px-4.5 py-2.5 text-[13.5px] font-medium backdrop-blur-md transition-colors cursor-pointer ${
                  saved
                    ? 'bg-[#D96B27] text-white'
                    : 'bg-[#141311]/65 hover:bg-[#141311]/85 text-white'
                }`}
              >
                <Heart className={`w-4 h-4 ${saved ? 'fill-current' : ''}`} />
                {saved ? 'Saved' : 'Save'}
              </motion.button>
            </div>

            {/* Bottom Property Title & Price */}
            <div className="relative z-20 px-5 sm:px-10 lg:px-14 pb-8 sm:pb-12 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
              <div>
                <span className="inline-flex items-center gap-2 text-[12px] font-semibold uppercase tracking-[0.12em] text-[#E88446]">
                  <span className="w-2 h-2 rounded-full bg-[#D96B27]" />
                  {property.category} · {property.tag}
                </span>
                <h1 className="mt-2 text-white text-[34px] sm:text-[52px] lg:text-[64px] font-bold leading-[1.05] tracking-[-0.03em]">
                  {property.title}
                </h1>
                <p className="mt-2.5 inline-flex items-center gap-2 text-white/80 text-[15px]">
                  <MapPin className="w-4 h-4 text-[#E88446]" />
                  {property.location}
                </p>
              </div>

              <div className="text-white text-[32px] sm:text-[42px] font-bold tracking-[-0.03em] tabular-nums">
                {property.price}
              </div>
            </div>
          </div>
        </section>

        {/* Main Details + Tour Request Grid */}
        <section className="w-full px-6 sm:px-10 lg:px-16 xl:px-24 py-14 sm:py-20">
          <div className="max-w-[1680px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16">
            {/* Left 7 Columns: Specs & Architectural Overview */}
            <div className="lg:col-span-7">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-6 py-6 border-y border-[#E8E4DE] tabular-nums">
                <div>
                  <span className="text-[12px] uppercase tracking-wider text-[#78736D] flex items-center gap-1.5">
                    <BedDouble className="w-3.5 h-3.5 text-[#D96B27]" />
                    Bedrooms
                  </span>
                  <div className="mt-1.5 text-[24px] font-bold text-[#141311]">{property.beds}</div>
                </div>
                <div>
                  <span className="text-[12px] uppercase tracking-wider text-[#78736D] flex items-center gap-1.5">
                    <Bath className="w-3.5 h-3.5 text-[#D96B27]" />
                    Bathrooms
                  </span>
                  <div className="mt-1.5 text-[24px] font-bold text-[#141311]">{property.baths}</div>
                </div>
                <div>
                  <span className="text-[12px] uppercase tracking-wider text-[#78736D] flex items-center gap-1.5">
                    <Maximize2 className="w-3.5 h-3.5 text-[#D96B27]" />
                    Living Area
                  </span>
                  <div className="mt-1.5 text-[24px] font-bold text-[#141311]">
                    {property.sqft.toLocaleString()} sq ft
                  </div>
                </div>
                <div>
                  <span className="text-[12px] uppercase tracking-wider text-[#78736D] flex items-center gap-1.5">
                    <Building2 className="w-3.5 h-3.5 text-[#D96B27]" />
                    Completed
                  </span>
                  <div className="mt-1.5 text-[24px] font-bold text-[#141311]">
                    {property.yearBuilt}
                  </div>
                </div>
              </div>

              <div className="mt-10">
                <h2 className="text-[24px] sm:text-[28px] font-bold tracking-[-0.02em] text-[#141311]">
                  Architectural Overview
                </h2>
                <p className="mt-4 text-[16px] leading-[1.75] text-[#5C5751]">
                  {property.description}
                </p>

                <div className="mt-8 rounded-[24px] border border-[#E8E4DE] bg-white p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <span className="text-[12px] font-semibold uppercase tracking-wider text-[#78736D]">
                      Design Studio
                    </span>
                    <p className="mt-1 text-[20px] font-bold text-[#141311]">
                      {property.architect}
                    </p>
                  </div>
                  <div className="text-[13.5px] text-[#78736D]">
                    Full floor plans &amp; structural disclosures included upon tour request.
                  </div>
                </div>
              </div>
            </div>

            {/* Right 5 Columns: Private Tour Request Card */}
            <div className="lg:col-span-5">
              <div className="rounded-[28px] border border-[#E8E4DE] bg-white p-7 sm:p-9 shadow-[0_20px_50px_-24px_rgba(20,19,17,0.1)] sticky top-8">
                {submitted ? (
                  <div className="py-6">
                    <div className="w-12 h-12 rounded-full bg-[#D96B27] text-white flex items-center justify-center mb-5">
                      <Check className="w-6 h-6 stroke-[2.5]" />
                    </div>
                    <h3 className="text-[24px] font-bold tracking-[-0.02em] text-[#141311]">
                      Private tour confirmed
                    </h3>
                    <p className="mt-2 text-[14.5px] leading-relaxed text-[#78736D]">
                      Our principal advisor will send architectural disclosures and showing confirmation for{' '}
                      <span className="font-semibold text-[#141311]">{property.title}</span> to{' '}
                      <span className="font-semibold text-[#141311]">{email}</span>.
                    </p>
                    <button
                      type="button"
                      onClick={() => setSubmitted(false)}
                      className="mt-6 text-[13.5px] font-semibold text-[#D96B27] hover:underline cursor-pointer"
                    >
                      Schedule another time
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleTourSubmit}>
                    <span className="inline-flex items-center gap-2 text-[12px] font-semibold uppercase tracking-[0.12em] text-[#D96B27]">
                      Private Showing
                    </span>
                    <h3 className="mt-2 text-[24px] font-bold tracking-[-0.02em] text-[#141311]">
                      Experience this residence
                    </h3>
                    <p className="mt-1.5 text-[14px] text-[#78736D]">
                      Book an in-person twilight walkthrough or request full disclosure packets.
                    </p>

                    <div className="mt-6 space-y-4">
                      <div>
                        <label
                          htmlFor="tour-email"
                          className="block text-[12.5px] font-medium text-[#141311] mb-1.5"
                        >
                          Email address
                        </label>
                        <input
                          id="tour-email"
                          type="email"
                          required
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="you@domain.com"
                          className="w-full rounded-full border border-[#E8E4DE] bg-[#F7F5F2] px-5 py-3 text-[14px] text-[#141311] placeholder:text-[#A09A92] focus:outline-none focus:border-[#141311] transition-colors"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="tour-date"
                          className="block text-[12.5px] font-medium text-[#141311] mb-1.5"
                        >
                          Preferred date (optional)
                        </label>
                        <div className="relative">
                          <input
                            id="tour-date"
                            type="date"
                            value={preferredDate}
                            onChange={(e) => setPreferredDate(e.target.value)}
                            className="w-full rounded-full border border-[#E8E4DE] bg-[#F7F5F2] px-5 py-3 text-[14px] text-[#141311] focus:outline-none focus:border-[#141311] transition-colors"
                          />
                          <Calendar className="w-4 h-4 text-[#78736D] absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                        </div>
                      </div>
                    </div>

                    <motion.button
                      type="submit"
                      whileTap={{ scale: 0.98 }}
                      className="mt-6 w-full py-3.5 rounded-full bg-[#D96B27] hover:bg-[#C25A1A] text-white font-semibold text-[14.5px] transition-colors cursor-pointer"
                    >
                      Request Private Tour
                    </motion.button>
                  </form>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Related Residences */}
        <section className="w-full px-6 sm:px-10 lg:px-16 xl:px-24 py-14 sm:py-20 border-t border-[#E8E4DE]">
          <div className="max-w-[1680px] mx-auto">
            <h2 className="text-[26px] sm:text-[32px] font-bold tracking-[-0.025em] text-[#141311] mb-8">
              More Architectural Residences
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-7">
              {relatedProperties.map((item) => (
                <Link
                  key={item.id}
                  href={`/properties/${item.id}`}
                  className="group rounded-[24px] border border-[#E8E4DE] bg-white overflow-hidden hover:border-[#141311]/25 transition-all"
                >
                  <div className="relative aspect-[4/3] overflow-hidden bg-[#141311]">
                    <img
                      src={item.image}
                      alt={item.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 ease-out"
                    />
                  </div>
                  <div className="p-5 flex items-center justify-between gap-3">
                    <div>
                      <h3 className="text-[17px] font-bold text-[#141311]">{item.title}</h3>
                      <p className="text-[13px] text-[#78736D] mt-0.5 tabular-nums">
                        {item.location} · {item.price}
                      </p>
                    </div>
                    <span className="w-9 h-9 rounded-full bg-[#F7F5F2] group-hover:bg-[#D96B27] text-[#141311] group-hover:text-white flex items-center justify-center transition-colors shrink-0">
                      <ArrowUpRight className="w-4 h-4" />
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      </div>
    </MotionConfig>
  );
}
