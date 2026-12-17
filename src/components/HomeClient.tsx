'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Lenis from 'lenis';
import { MotionConfig } from 'framer-motion';
import { PROPERTIES, type ListingCategory, type Property } from '../data/realEstateData';
import { Navbar, type NavTab } from './Navbar';
import { Hero, type SearchFilters } from './Hero';
import { BentoShowcase } from './BentoShowcase';
import { StatsStrip } from './StatsStrip';
import { PropertiesSection } from './PropertiesSection';
import { AgentsSection } from './AgentsSection';
import { Footer } from './Footer';
import { PropertyModal, AuthModal } from './Modals';

const DEFAULT_FILTERS: SearchFilters = {
  type: 'All',
  priceRange: 'All',
  location: 'All',
};

export function HomeClient() {
  const lenisRef = useRef<Lenis | null>(null);
  const [activeTab, setActiveTab] = useState<NavTab>('Buy');
  const [categoryFilter, setCategoryFilter] = useState<'All' | ListingCategory>('All');
  const [searchFilters, setSearchFilters] = useState<SearchFilters>(DEFAULT_FILTERS);
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [selectedProperty, setSelectedProperty] = useState<Property | null>(null);
  const [authModalState, setAuthModalState] = useState<{ open: boolean; agent?: string }>({
    open: false,
  });

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const lenis = new Lenis({
      lerp: 0.085,
      smoothWheel: true,
      wheelMultiplier: 1.05,
      touchMultiplier: 1.5,
    });
    lenisRef.current = lenis;

    let rafId = 0;
    const raf = (time: number) => {
      lenis.raf(time);
      rafId = requestAnimationFrame(raf);
    };
    rafId = requestAnimationFrame(raf);

    return () => {
      cancelAnimationFrame(rafId);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, []);

  const scrollToElement = (selector: string | number) => {
    if (lenisRef.current) {
      lenisRef.current.scrollTo(selector, {
        duration: 1.15,
        easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      });
    } else if (typeof selector === 'number') {
      window.scrollTo({ top: selector, behavior: 'smooth' });
    } else {
      document.querySelector(selector)?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleSelectTab = (tab: NavTab) => {
    setActiveTab(tab);
    if (tab === 'Buy' || tab === 'Rent' || tab === 'Sell') {
      setCategoryFilter(tab);
      scrollToElement('#properties-section');
    } else if (tab === 'Agents') {
      scrollToElement('#agents-section');
    } else if (tab === 'Contact') {
      scrollToElement('#contact-section');
    }
  };

  const handleToggleSave = (id: string) => {
    setSavedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const handleResetFilters = () => {
    setCategoryFilter('All');
    setSearchFilters(DEFAULT_FILTERS);
  };

  const filteredProperties = useMemo(() => {
    return PROPERTIES.filter((item) => {
      if (categoryFilter !== 'All' && item.category !== categoryFilter) {
        return false;
      }
      if (searchFilters.type !== 'All' && item.type !== searchFilters.type) {
        return false;
      }
      if (searchFilters.location !== 'All' && !item.location.includes(searchFilters.location)) {
        return false;
      }
      if (searchFilters.priceRange === 'Under3M' && item.priceValue >= 3000000) {
        return false;
      }
      if (
        searchFilters.priceRange === '3Mto5M' &&
        (item.priceValue < 3000000 || item.priceValue > 5000000)
      ) {
        return false;
      }
      if (searchFilters.priceRange === 'Over5M' && item.priceValue <= 5000000) {
        return false;
      }
      return true;
    });
  }, [categoryFilter, searchFilters]);

  return (
    <MotionConfig reducedMotion="user">
      <div id="top" className="min-h-screen w-full bg-[#FBF9F6] text-[#141311] pb-20 sm:pb-24">
        <Navbar
          activeTab={activeTab}
          onSelectTab={handleSelectTab}
          savedCount={savedIds.length}
        />

        <main className="w-full">
          <Hero
            filters={searchFilters}
            onChangeFilters={setSearchFilters}
            onSearchSubmit={() => scrollToElement('#properties-section')}
          />

          <BentoShowcase onExploreClick={() => scrollToElement('#properties-section')} />

          <StatsStrip />

          <PropertiesSection
            properties={filteredProperties}
            categoryFilter={categoryFilter}
            onCategoryChange={setCategoryFilter}
            searchFilters={searchFilters}
            onResetFilters={handleResetFilters}
            savedIds={savedIds}
            onToggleSave={handleToggleSave}
            onSelectProperty={setSelectedProperty}
          />

          <AgentsSection
            onBookConsultation={(agent) => setAuthModalState({ open: true, agent })}
            footer={
              <Footer
                onSelectTab={handleSelectTab}
                onBookConsultation={() => setAuthModalState({ open: true })}
                onScrollTop={() => scrollToElement(0)}
              />
            }
          />
        </main>

        <PropertyModal
          property={selectedProperty}
          isSaved={selectedProperty ? savedIds.includes(selectedProperty.id) : false}
          onToggleSave={handleToggleSave}
          onClose={() => setSelectedProperty(null)}
        />

        <AuthModal
          isOpen={authModalState.open}
          initialAgent={authModalState.agent}
          onClose={() => setAuthModalState({ open: false })}
        />
      </div>
    </MotionConfig>
  );
}
