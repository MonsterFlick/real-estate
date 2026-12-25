'use client';

import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowUpRight, Heart, MapPin, BedDouble, Bath, Maximize2, RotateCcw } from 'lucide-react';
import type { Property, ListingCategory } from '../data/realEstateData';
import type { SearchFilters } from './Hero';
import { EXPO_EASE, MaskedLine } from './MotionPrimitives';

interface PropertiesSectionProps {
  properties: Property[];
  categoryFilter: 'All' | ListingCategory;
  onCategoryChange: (cat: 'All' | ListingCategory) => void;
  searchFilters: SearchFilters;
  onResetFilters: () => void;
  savedIds: string[];
  onToggleSave: (id: string) => void;
  onSelectProperty: (property: Property) => void;
}

const CATEGORIES: ('All' | ListingCategory)[] = ['All', 'Buy', 'Rent', 'Sell'];

export function PropertiesSection({
  properties,
  categoryFilter,
  onCategoryChange,
  searchFilters,
  onResetFilters,
  savedIds,
  onToggleSave,
  onSelectProperty,
}: PropertiesSectionProps) {
  const hasActiveSearch =
    searchFilters.type !== 'All' ||
    searchFilters.priceRange !== 'All' ||
    searchFilters.location !== 'All';

  return (
    <section
      id="properties-section"
      className="w-full px-6 sm:px-10 lg:px-16 xl:px-24 py-20 sm:py-28"
    >
      <div className="max-w-[1680px] mx-auto">
        {/* Header + Category Filter Pills */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
          <div>
            <MaskedLine delay={0.04}>
              <span className="inline-flex items-center gap-2 text-[12px] font-semibold uppercase tracking-[0.12em] text-[#78736D]">
                <span className="w-2 h-2 rounded-full bg-[#D96B27]" />
                Curated Portfolio
              </span>
            </MaskedLine>
            <h2 className="mt-2.5 text-[32px] sm:text-[44px] leading-[1.1] tracking-[-0.03em] text-[#141311]">
              <MaskedLine delay={0.12}>
                <span className="font-bold">Featured</span>{' '}
                <span className="font-light text-[#78736D]">Residences</span>
              </MaskedLine>
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {hasActiveSearch && (
              <button
                type="button"
                onClick={onResetFilters}
                className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-[#141311] bg-[#EFECE7] hover:bg-[#E4DFD8] px-4 py-2 rounded-full transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset search
              </button>
            )}

            <div className="inline-flex items-center bg-[#EFECE7] rounded-full p-1">
              {CATEGORIES.map((cat) => {
                const isActive = categoryFilter === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => onCategoryChange(cat)}
                    className={`relative px-4.5 py-1.5 text-[13.5px] font-medium rounded-full transition-colors cursor-pointer ${
                      isActive ? 'text-white' : 'text-[#66615B] hover:text-[#141311]'
                    }`}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="propertyCategoryPill"
                        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                        className="absolute inset-0 bg-[#141311] rounded-full"
                      />
                    )}
                    <span className="relative z-10">{cat}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Property Grid or Empty State */}
        {properties.length === 0 ? (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="rounded-[28px] border border-[#E8E4DE] bg-[#F7F5F2] p-14 text-center"
          >
            <p className="text-[19px] font-semibold text-[#141311]">
              No residences match that exact filter combination.
            </p>
            <p className="mt-2 text-[14.5px] text-[#78736D] max-w-md mx-auto">
              Try clearing your search criteria or switching between Buy, Rent, and Sell to view our full portfolio.
            </p>
            <button
              type="button"
              onClick={onResetFilters}
              className="mt-6 inline-flex items-center gap-2 bg-[#D96B27] hover:bg-[#C25A1A] text-white font-semibold text-[13.5px] px-6 py-3 rounded-full transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Show all residences
            </button>
          </motion.div>
        ) : (
          <motion.div layout className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7 xl:gap-8">
            <AnimatePresence mode="popLayout">
              {properties.map((property, index) => {
                const isSaved = savedIds.includes(property.id);
                return (
                  <motion.article
                    key={property.id}
                    layout
                    initial={{ opacity: 0, y: 52, scale: 0.95 }}
                    whileInView={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    viewport={{ once: true, amount: 0.12 }}
                    transition={{
                      duration: 0.8,
                      delay: Math.min(index * 0.09, 0.36),
                      ease: EXPO_EASE,
                    }}
                    className="group h-full min-w-0 rounded-[28px] border border-[#E8E4DE] bg-white overflow-hidden smooth-corner hover:border-[#141311]/25 hover:shadow-[0_24px_50px_-20px_rgba(20,19,17,0.14)] transition-all duration-300 flex flex-col"
                  >
                    {/* Image Container */}
                    <div className="relative shrink-0 aspect-[4/3] w-full overflow-hidden bg-[#141311]">
                      <img
                        src={property.image}
                        alt={property.title}
                        loading="lazy"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 ease-out"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent opacity-75" />

                      {/* Top Pills */}
                      <div className="absolute top-4 left-4 right-4 flex items-center justify-between">
                        <span className="bg-[#141311]/80 backdrop-blur-md text-white text-[12px] font-medium px-3.5 py-1 rounded-full">
                          {property.tag}
                        </span>

                        <motion.button
                          type="button"
                          aria-label={isSaved ? 'Remove from saved' : 'Save residence'}
                          whileTap={{ scale: 0.86 }}
                          onClick={() => onToggleSave(property.id)}
                          className={`w-9 h-9 rounded-full flex items-center justify-center backdrop-blur-md transition-colors cursor-pointer ${
                            isSaved
                              ? 'bg-[#D96B27] text-white'
                              : 'bg-black/35 text-white hover:bg-black/55'
                          }`}
                        >
                          <Heart className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`} />
                        </motion.button>
                      </div>

                      {/* Bottom Price Overlay */}
                      <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between">
                        <span className="text-white text-[22px] font-bold tracking-[-0.02em] tabular-nums">
                          {property.price}
                        </span>
                        <span className="text-[11px] font-semibold uppercase tracking-wider bg-white/95 text-[#141311] px-3 py-1 rounded-full">
                          {property.category}
                        </span>
                      </div>
                    </div>

                    {/* Card Body */}
                    <div className="p-6 flex-1 min-w-0 overflow-hidden flex flex-col">
                      <div className="min-w-0">
                        <div className="flex items-center justify-between gap-3 min-w-0">
                          <Link
                            href={`/properties/${property.id}`}
                            title={property.title}
                            className="flex-1 min-w-0 truncate whitespace-nowrap text-[19px] font-bold tracking-[-0.015em] text-[#141311] hover:text-[#D96B27] leading-snug transition-colors"
                          >
                            {property.title}
                          </Link>
                          <Link
                            href={`/properties/${property.id}`}
                            aria-label={`View ${property.title}`}
                            className="w-10 h-10 shrink-0 rounded-full bg-[#F7F5F2] group-hover:bg-[#D96B27] text-[#141311] group-hover:text-white flex items-center justify-center transition-colors"
                          >
                            <ArrowUpRight className="w-4 h-4 stroke-[2.2]" />
                          </Link>
                        </div>

                        <p className="mt-1.5 flex items-center gap-1.5 text-[13.5px] text-[#78736D] truncate">
                          <MapPin className="w-3.5 h-3.5 shrink-0 text-[#141311]" />
                          <span className="truncate">{property.location}</span>
                        </p>
                      </div>

                      {/* Specs Row */}
                      <div className="mt-auto pt-5">
                        <div className="pt-4 border-t border-[#E8E4DE] flex items-center justify-between text-[13px] text-[#66615B] tabular-nums">
                        <span className="inline-flex items-center gap-1.5">
                          <BedDouble className="w-3.5 h-3.5 text-[#141311]" />
                          {property.beds} Beds
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <Bath className="w-3.5 h-3.5 text-[#141311]" />
                          {property.baths} Baths
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <Maximize2 className="w-3.5 h-3.5 text-[#141311]" />
                          {property.sqft.toLocaleString()} sq ft
                        </span>
                        </div>
                      </div>
                    </div>
                  </motion.article>
                );
              })}
            </AnimatePresence>
          </motion.div>
        )}
      </div>
    </section>
  );
}
