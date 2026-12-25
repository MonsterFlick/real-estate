'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Lenis from 'lenis';
import { MotionConfig } from 'framer-motion';
import {
  AGENTS,
  PROPERTIES,
  type AgentProfile,
  type ListingCategory,
  type Property,
} from '../data/realEstateData';
import { Navbar, type NavTab } from './Navbar';
import { Hero, type SearchFilters } from './Hero';
import { BentoShowcase } from './BentoShowcase';
import { StatsStrip } from './StatsStrip';
import { PropertiesSection } from './PropertiesSection';
import { AgentsSection } from './AgentsSection';
import { Footer } from './Footer';
import { PropertyModal, AuthModal } from './Modals';
import FloatingWhatsAppButton from './FloatingWhatsAppButton';

const DEFAULT_FILTERS: SearchFilters = {
  type: 'All',
  priceRange: 'All',
  location: 'All',
};

interface HomeClientProps {
  autoRecord?: boolean;
  initialProperties?: Property[];
  initialAgents?: AgentProfile[];
}

const easeInOutCubic = (t: number) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

export function HomeClient({
  autoRecord = false,
  initialProperties = PROPERTIES,
  initialAgents = AGENTS,
}: HomeClientProps) {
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
    if (prefersReduced && !autoRecord) return;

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
  }, [autoRecord]);

  // Choreographed auto-scroll sequence for /auto recording endpoint
  useEffect(() => {
    if (!autoRecord) return;

    let cancelled = false;
    let paused = false;
    let runToken = 0;

    const sleep = (ms: number) =>
      new Promise<void>((resolve) => {
        const started = performance.now();
        const check = () => {
          if (cancelled) {
            resolve();
            return;
          }
          if (!paused && performance.now() - started >= ms) {
            resolve();
            return;
          }
          requestAnimationFrame(check);
        };
        requestAnimationFrame(check);
      });

    const waitWhilePaused = () =>
      new Promise<void>((resolve) => {
        const check = () => {
          if (cancelled || !paused) {
            resolve();
            return;
          }
          requestAnimationFrame(check);
        };
        requestAnimationFrame(check);
      });

    const getTop = (id: string) => {
      const el = document.getElementById(id);
      return el ? el.getBoundingClientRect().top + window.scrollY : 0;
    };

    const scrollStep = async (target: number, durationSec: number, token: number) => {
      if (cancelled || token !== runToken) return;
      await waitWhilePaused();
      if (cancelled || token !== runToken) return;

      const lenis = lenisRef.current;
      if (lenis) {
        lenis.scrollTo(target, {
          duration: durationSec,
          easing: easeInOutCubic,
          lock: false,
        });
      } else {
        window.scrollTo({ top: target, behavior: 'smooth' });
      }
      await sleep(durationSec * 1000);
    };

    const runSequence = async (token: number) => {
      // Brief settle at initial zoomed-in hero ("Scroll to continue")
      await sleep(1000);
      if (cancelled || token !== runToken) return;

      const vh = window.innerHeight;
      const waypoints: Array<{ target: () => number; duration: number }> = [
        { target: () => Math.round(vh * 0.92), duration: 2.1 }, // Hero settled (kanso + dock)
        { target: () => getTop('design-standard'), duration: 1.8 }, // Design Standard + 01
        { target: () => getTop('design-standard') + 380, duration: 1.4 }, // Pillars 02 / 03
        { target: () => Math.max(0, getTop('stats-section') - 100), duration: 1.5 }, // Stats
        { target: () => getTop('properties-section'), duration: 1.8 }, // Featured Residences
        { target: () => getTop('acquisition-flow'), duration: 1.8 }, // Acquisition Flow
        { target: () => getTop('advisory-stack'), duration: 1.5 }, // Advisory Card 1
        { target: () => getTop('advisory-stack') + Math.round(vh * 0.34), duration: 1.4 }, // Card 2
        {
          target: () =>
            Math.max(0, document.documentElement.scrollHeight - window.innerHeight),
          duration: 1.5,
        }, // Card 3 + Footer
      ];

      for (const wp of waypoints) {
        if (cancelled || token !== runToken) return;
        await scrollStep(wp.target(), wp.duration, token);
        if (cancelled || token !== runToken) return;
        // Stop for 1 second on each section
        await sleep(1000);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        e.preventDefault();
        paused = !paused;
      } else if (e.key === 'r' || e.key === 'R') {
        paused = false;
        runToken += 1;
        lenisRef.current?.scrollTo(0, { immediate: true });
        void runSequence(runToken);
      }
    };

    const stopOnUserScroll = () => {
      cancelled = true;
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('wheel', stopOnUserScroll, { passive: true, once: true });
    window.addEventListener('touchstart', stopOnUserScroll, { passive: true, once: true });

    void runSequence(runToken);

    return () => {
      cancelled = true;
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('wheel', stopOnUserScroll);
      window.removeEventListener('touchstart', stopOnUserScroll);
    };
  }, [autoRecord]);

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
    return initialProperties.filter((item) => {
      if (categoryFilter !== 'All' && item.category !== categoryFilter) {
        return false;
      }
      if (searchFilters.type !== 'All' && item.type !== searchFilters.type) {
        return false;
      }
      if (searchFilters.location !== 'All' && !item.location.includes(searchFilters.location)) {
        return false;
      }
      if (searchFilters.priceRange === 'Under10Cr' && item.priceValue >= 100000000) {
        return false;
      }
      if (
        searchFilters.priceRange === '10CrTo15Cr' &&
        (item.priceValue < 100000000 || item.priceValue > 150000000)
      ) {
        return false;
      }
      if (searchFilters.priceRange === 'Over15Cr' && item.priceValue <= 150000000) {
        return false;
      }
      return true;
    });
  }, [initialProperties, categoryFilter, searchFilters]);

  return (
    <MotionConfig reducedMotion="user">
      <div id="top" className="min-h-screen w-full bg-[#FBF9F6] text-[#141311]">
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
            agents={initialAgents}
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

        <FloatingWhatsAppButton
          phone={initialAgents[0]?.phone}
          advisorName={initialAgents[0]?.name}
        />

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
