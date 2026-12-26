'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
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
  Download,
  Calculator,
  Layers,
  GitCompare,
  Share2,
} from 'lucide-react';
import { PROPERTIES, type Property } from '../data/realEstateData';
import { trackPropertyEvent } from '../lib/tracker';
import { formatWhatsAppShareText } from '../lib/scoring';
import { CustomSelect } from './CustomSelect';
import { WhatsAppIcon } from './WhatsAppIcon';
import FloatingWhatsAppButton from './FloatingWhatsAppButton';
import { PropertyLocationMapLoader } from './PropertyLocationMapLoader';
import { LandmarkIcon } from './LandmarkIcon';
import { buildGoogleMapsLink, getLandmarkMeta, hasLocationData } from '../lib/landmarks';

interface PropertyDetailClientProps {
  property: Property;
  relatedProperties: Property[];
  trackingToken?: string;
  agentPhone?: string;
  agentName?: string;
}

export function PropertyDetailClient({
  property,
  relatedProperties,
  trackingToken,
  agentPhone = '+919820100148',
  agentName = 'Aarav Deshmukh',
}: PropertyDetailClientProps) {
  const [saved, setSaved] = useState(false);
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [activeTab, setActiveTab] = useState<
    'overview' | 'floorplan' | 'location' | 'emi' | 'compare'
  >('overview');
  const [activeLandmarkId, setActiveLandmarkId] = useState<string | null>(null);
  const locationAvailable = hasLocationData(property);
  const landmarks = property.nearbyLandmarks || [];
  const googleMapsLink = buildGoogleMapsLink(property);
  const [compareId, setCompareId] = useState<string>(
    relatedProperties[0]?.id || PROPERTIES[0].id,
  );
  const [inquiryType, setInquiryType] = useState<'site_visit' | 'inquiry'>('site_visit');
  const [visitorName, setVisitorName] = useState('');
  const [countryCode, setCountryCode] = useState('+91');
  const [visitorPhone, setVisitorPhone] = useState('');
  const [email, setEmail] = useState('');
  const [preferredDate, setPreferredDate] = useState('');
  const [inquiryNotes, setInquiryNotes] = useState('');
  const [submittingTour, setSubmittingTour] = useState(false);
  const [tourError, setTourError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  // EMI Calculator state (INR)
  const basePrice = property.priceValue > 1000000 ? property.priceValue : 85000000;
  const [downPaymentPct, setDownPaymentPct] = useState(20);
  const [interestRate, setInterestRate] = useState(8.5);
  const [tenureYears, setTenureYears] = useState(20);
  const emiTrackedRef = useRef(false);

  const monthlyEmi = useMemo(() => {
    const principal = basePrice * (1 - downPaymentPct / 100);
    const monthlyRate = interestRate / 12 / 100;
    const months = tenureYears * 12;
    if (monthlyRate === 0) return Math.round(principal / months);
    const factor = Math.pow(1 + monthlyRate, months);
    return Math.round((principal * monthlyRate * factor) / (factor - 1));
  }, [basePrice, downPaymentPct, interestRate, tenureYears]);

  // Lenis smooth scroll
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

  // Centralized PRD tracking: property_opened + 30s time_spent heartbeat + pagehide beacon
  useEffect(() => {
    if (!trackingToken) return;

    void trackPropertyEvent({
      token: trackingToken,
      propertyId: property.id,
      eventType: 'property_opened',
      metadata: { title: property.title },
    });

    const interval = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void trackPropertyEvent({
          token: trackingToken,
          propertyId: property.id,
          eventType: 'time_spent',
          metadata: { seconds: 30 },
        });
      }
    }, 30000);

    const handlePageHide = () => {
      void trackPropertyEvent({
        token: trackingToken,
        propertyId: property.id,
        eventType: 'time_spent',
        metadata: { reason: 'pagehide' },
        useBeacon: true,
      });
    };

    window.addEventListener('pagehide', handlePageHide);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener('pagehide', handlePageHide);
    };
  }, [trackingToken, property.id, property.title]);

  const handleSelectGallery = (idx: number) => {
    setActiveImageIdx(idx);
    void trackPropertyEvent({
      token: trackingToken,
      propertyId: property.id,
      eventType: 'gallery_interaction',
      metadata: { imageIndex: idx },
    });
  };

  const handleTabSwitch = (
    tab: 'overview' | 'floorplan' | 'location' | 'emi' | 'compare',
  ) => {
    setActiveTab(tab);
    if (tab === 'floorplan') {
      void trackPropertyEvent({
        token: trackingToken,
        propertyId: property.id,
        eventType: 'floor_plan_viewed',
      });
    } else if (tab === 'location') {
      void trackPropertyEvent({
        token: trackingToken,
        propertyId: property.id,
        eventType: 'map_opened',
      });
    } else if (tab === 'emi' && !emiTrackedRef.current) {
      emiTrackedRef.current = true;
      void trackPropertyEvent({
        token: trackingToken,
        propertyId: property.id,
        eventType: 'emi_calculator_used',
        metadata: { monthlyEmi, downPaymentPct, interestRate, tenureYears },
      });
    } else if (tab === 'compare') {
      void trackPropertyEvent({
        token: trackingToken,
        propertyId: property.id,
        eventType: 'property_compared',
        metadata: { comparedWith: compareId },
      });
    }
  };

  const handleDownloadBrochure = () => {
    void trackPropertyEvent({
      token: trackingToken,
      propertyId: property.id,
      eventType: 'brochure_downloaded',
    });

    if (property.brochureUrl) {
      window.open(property.brochureUrl, '_blank', 'noopener,noreferrer');
      return;
    }

    const content = [
      `KANSO ARCHITECTURAL DOSSIER`,
      `====================================`,
      `Residence: ${property.title}`,
      `Configuration: ${property.configuration}`,
      `Price: ${property.price}`,
      `Location: ${property.location}`,
      `Living Area: ${property.sqft.toLocaleString()} sq. ft.`,
      `Bedrooms: ${property.beds} | Bathrooms: ${property.baths}`,
      `Architect: ${property.architect} (${property.yearBuilt})`,
      ``,
      `Overview:`,
      property.description,
      ``,
      `Floor Plan Levels:`,
      ...property.floorPlanSpecs.map(
        (lvl) => `- ${lvl.level} (${lvl.dimensions}): ${lvl.highlights}`,
      ),
    ].join('\n');

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${property.id}-brochure.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleToggleSave = () => {
    const next = !saved;
    setSaved(next);
    if (next) {
      void trackPropertyEvent({
        token: trackingToken,
        propertyId: property.id,
        eventType: 'property_favorited',
      });
    }
  };

  const handleNormalSlugWhatsAppShare = () => {
    const shareUrl =
      typeof window !== 'undefined'
        ? `${window.location.origin}/properties/${property.id}`
        : `/properties/${property.id}`;
    const text = formatWhatsAppShareText({
      title: property.title,
      price: property.price,
      configuration: property.configuration,
      sqft: property.sqft,
      location: property.location,
      trackingUrl: shareUrl,
    });
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
  };

  const handleWhatsAppContact = () => {
    void trackPropertyEvent({
      token: trackingToken,
      propertyId: property.id,
      eventType: 'whatsapp_contact_clicked',
      metadata: { agentName },
    });
    const cleanPhone = agentPhone.replace(/[^\d]/g, '');
    const text = `Hi ${agentName}, I'm interested in ${property.title} (${property.price}) in ${property.location}.`;
    window.open(
      `https://wa.me/${cleanPhone}?text=${encodeURIComponent(text)}`,
      '_blank',
      'noopener,noreferrer',
    );
  };

  const handleTourSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!visitorPhone.trim()) {
      setTourError('Please enter your mobile number.');
      return;
    }
    setSubmittingTour(true);
    setTourError(null);

    try {
      const res = await fetch('/api/inquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          inquiryType,
          name: visitorName.trim() || undefined,
          countryCode,
          phone: visitorPhone.trim(),
          email: email.trim() || undefined,
          preferredDate: preferredDate || undefined,
          notes: inquiryNotes.trim() || undefined,
          propertyId: property.id,
          token: trackingToken,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setTourError(data.error || 'Could not submit request. Please try again.');
      } else {
        setSubmitted(true);
      }
    } catch {
      setTourError('Network error submitting request.');
    } finally {
      setSubmittingTour(false);
    }
  };

  const galleryImages = property.gallery.length > 0 ? property.gallery : [property.image];
  const compareProperty =
    PROPERTIES.find((p) => p.id === compareId) || relatedProperties[0] || PROPERTIES[0];

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen w-full bg-[#FBF9F6] text-[#141311]">
        {/* Full-Screen Hero Image with Gallery Switcher */}
        <section className="relative w-full h-[76svh] min-h-[540px] p-2.5 sm:p-4 lg:p-5">
          <div className="relative w-full h-full rounded-[32px] sm:rounded-[40px] overflow-hidden smooth-corner bg-[#141311] flex flex-col justify-between">
            <motion.img
              key={galleryImages[activeImageIdx]}
              src={galleryImages[activeImageIdx]}
              alt={property.title}
              initial={{ scale: 1.08, opacity: 0.8 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
              className="absolute inset-0 w-full h-full object-cover will-change-transform"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#141311]/88 via-[#141311]/25 to-[#141311]/45" />

            {/* Top Floating Actions */}
            <div className="relative z-20 flex flex-wrap items-center justify-between gap-3 px-5 sm:px-10 pt-5 sm:pt-7">
              <Link
                href="/"
                className="inline-flex items-center gap-2 rounded-full bg-[#141311]/65 hover:bg-[#141311]/85 backdrop-blur-md text-white text-[13.5px] font-medium px-4.5 py-2.5 transition-colors"
              >
                <ArrowLeft className="w-4 h-4" />
                Back to Residences
              </Link>

              <div className="flex items-center gap-2.5">
                {/* Normal public slug-based WhatsApp share */}
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.94 }}
                  onClick={handleNormalSlugWhatsAppShare}
                  className="inline-flex items-center gap-2 rounded-full bg-[#141311]/65 hover:bg-[#141311]/85 backdrop-blur-md text-white text-[13.5px] font-medium px-4.5 py-2.5 transition-colors cursor-pointer"
                >
                  <Share2 className="w-4 h-4 text-[#E88446]" />
                  Share
                </motion.button>

                <motion.button
                  type="button"
                  whileTap={{ scale: 0.92 }}
                  onClick={handleToggleSave}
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
            </div>

            {/* Bottom Property Title, Price & Gallery Thumbnails */}
            <div className="relative z-20 px-5 sm:px-10 lg:px-14 pb-7 sm:pb-10 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
              <div>
                <span className="inline-flex items-center gap-2 text-[12px] font-semibold uppercase tracking-[0.12em] text-[#E88446]">
                  <span className="w-2 h-2 rounded-full bg-[#D96B27]" />
                  {property.configuration} · {property.tag}
                </span>
                <h1 className="mt-2 text-white text-[34px] sm:text-[52px] lg:text-[62px] font-bold leading-[1.05] tracking-[-0.03em]">
                  {property.title}
                </h1>
                <p className="mt-2.5 inline-flex items-center gap-2 text-white/80 text-[15px]">
                  <MapPin className="w-4 h-4 text-[#E88446]" />
                  {property.location}
                </p>
              </div>

              <div className="flex flex-col items-start lg:items-end gap-4">
                <div className="text-white text-[32px] sm:text-[42px] font-bold tracking-[-0.03em] tabular-nums">
                  {property.price}
                </div>

                {/* Gallery Switcher */}
                <div className="flex items-center gap-2 bg-[#141311]/65 backdrop-blur-md p-1.5 rounded-full">
                  {galleryImages.map((imgUrl, idx) => (
                    <button
                      key={imgUrl + idx}
                      type="button"
                      onClick={() => handleSelectGallery(idx)}
                      className={`w-11 h-8 rounded-full overflow-hidden border-2 transition-all cursor-pointer ${
                        activeImageIdx === idx
                          ? 'border-[#D96B27] scale-105'
                          : 'border-transparent opacity-70 hover:opacity-100'
                      }`}
                    >
                      <img src={imgUrl} alt="" className="w-full h-full object-cover" />
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Main Details + Interactive Tools + Tour Request Grid */}
        <section className="w-full px-6 sm:px-10 lg:px-16 xl:px-24 py-12 sm:py-16">
          <div className="max-w-[1680px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16">
            {/* Left 7 Columns: Specs + Interactive Tabs */}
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

              {/* Interactive Tool Tabs */}
              <div className="mt-8 flex flex-wrap items-center gap-2">
                {[
                  { id: 'overview', label: 'Overview', icon: Building2 },
                  { id: 'floorplan', label: 'Floor Plan', icon: Layers },
                  ...(locationAvailable
                    ? [{ id: 'location', label: 'Location & Map', icon: MapPin }]
                    : []),
                  { id: 'emi', label: 'EMI Calculator', icon: Calculator },
                  { id: 'compare', label: 'Compare', icon: GitCompare },
                ].map((tab) => {
                  const Icon = tab.icon;
                  const isActive = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() =>
                        handleTabSwitch(
                          tab.id as 'overview' | 'floorplan' | 'location' | 'emi' | 'compare',
                        )
                      }
                      className={`inline-flex items-center gap-2 px-4.5 py-2.5 rounded-full text-[13.5px] font-semibold transition-colors cursor-pointer ${
                        isActive
                          ? 'bg-[#141311] text-white'
                          : 'bg-[#EFECE7] text-[#5C5751] hover:bg-[#E4DFD8]'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      {tab.label}
                    </button>
                  );
                })}

                <button
                  type="button"
                  onClick={handleDownloadBrochure}
                  className="ml-auto inline-flex items-center gap-2 px-4.5 py-2.5 rounded-full border border-[#E8E4DE] bg-white hover:border-[#141311] text-[13.5px] font-semibold text-[#141311] transition-colors cursor-pointer"
                >
                  <Download className="w-4 h-4 text-[#D96B27]" />
                  Brochure
                </button>
              </div>

              {/* Tab Content */}
              <div className="mt-8">
                {activeTab === 'overview' && (
                  <div>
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
                      <div className="flex flex-wrap items-center gap-3 text-[12.5px]">
                        {property.possessionStatus && (
                          <span className="rounded-full bg-[#FBF3EE] px-3.5 py-1.5 font-semibold text-[#D96B27]">
                            {property.possessionStatus}
                          </span>
                        )}
                        {property.reraId && (
                          <span className="rounded-full border border-[#E8E4DE] bg-[#F7F5F2] px-3.5 py-1.5 font-medium text-[#5C5751]">
                            RERA: {property.reraId}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Compact Location & Connectivity Preview inside Overview */}
                    {locationAvailable && (
                      <div className="mt-6 rounded-[24px] border border-[#E8E4DE] bg-white p-6 space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div>
                            <span className="text-[11.5px] font-semibold uppercase tracking-wider text-[#D96B27]">
                              Location &amp; Connectivity
                            </span>
                            <p className="text-[16px] font-bold text-[#141311] mt-0.5 flex items-center gap-1.5">
                              <MapPin className="w-4 h-4 text-[#D96B27]" />
                              {property.location}
                            </p>
                          </div>
                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleTabSwitch('location')}
                              className="rounded-full bg-[#141311] hover:bg-[#D96B27] px-4 py-2 text-[12.5px] font-semibold text-white transition-colors cursor-pointer"
                            >
                              Open Map Preview
                            </button>
                            <a
                              href={googleMapsLink}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={() => {
                                void trackPropertyEvent({
                                  token: trackingToken,
                                  propertyId: property.id,
                                  eventType: 'directions_clicked',
                                });
                              }}
                              className="inline-flex items-center gap-1.5 rounded-full border border-[#E8E4DE] hover:border-[#141311] px-4 py-2 text-[12.5px] font-semibold text-[#141311] transition-colors"
                            >
                              Google Maps
                              <ArrowUpRight className="w-3.5 h-3.5" />
                            </a>
                          </div>
                        </div>

                        {landmarks.length > 0 && (
                          <div className="flex flex-wrap gap-2">
                            {landmarks.slice(0, 4).map((lm) => {
                              const meta = getLandmarkMeta(lm.category);
                              return (
                                <button
                                  key={lm.id}
                                  type="button"
                                  onClick={() => {
                                    setActiveLandmarkId(lm.id);
                                    handleTabSwitch('location');
                                  }}
                                  className="inline-flex items-center gap-2 rounded-full border border-[#E8E4DE] bg-[#FBF9F6] hover:border-[#D96B27] px-3.5 py-1.5 text-[12.5px] transition-colors cursor-pointer"
                                >
                                  <span style={{ color: meta.color }}>
                                    <LandmarkIcon category={lm.category} className="w-3.5 h-3.5" />
                                  </span>
                                  <span className="font-semibold text-[#141311]">{lm.name}</span>
                                  {lm.distance && (
                                    <span className="text-[#78736D] tabular-nums">· {lm.distance}</span>
                                  )}
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {activeTab === 'location' && (
                  <div className="space-y-5">
                    <div className="flex flex-wrap items-end justify-between gap-3">
                      <div>
                        <h2 className="text-[24px] font-bold tracking-[-0.02em] text-[#141311]">
                          Location &amp; Nearby Landmarks
                        </h2>
                        <p className="text-[14px] text-[#78736D] mt-0.5">
                          Hover any icon pin for details, or click a landmark card below to focus it on the map.
                        </p>
                      </div>
                      <a
                        href={googleMapsLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => {
                          void trackPropertyEvent({
                            token: trackingToken,
                            propertyId: property.id,
                            eventType: 'directions_clicked',
                          });
                        }}
                        className="inline-flex items-center gap-1.5 rounded-full bg-[#141311] hover:bg-[#D96B27] px-5 py-2.5 text-[13px] font-semibold text-white transition-colors"
                      >
                        Open in Google Maps
                        <ArrowUpRight className="w-4 h-4" />
                      </a>
                    </div>

                    <PropertyLocationMapLoader
                      latitude={property.latitude}
                      longitude={property.longitude}
                      propertyTitle={property.title}
                      landmarks={landmarks}
                      activeLandmarkId={activeLandmarkId}
                      onSelectLandmark={(id) => setActiveLandmarkId(id)}
                    />

                    {landmarks.length > 0 && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {landmarks.map((lm) => {
                          const meta = getLandmarkMeta(lm.category);
                          const isSelected = activeLandmarkId === lm.id;
                          return (
                            <button
                              key={lm.id}
                              type="button"
                              onClick={() => setActiveLandmarkId(lm.id)}
                              className={`text-left flex items-center gap-3.5 rounded-[20px] border p-4 transition-all cursor-pointer ${
                                isSelected
                                  ? 'border-[#D96B27] bg-[#FBF3EE] shadow-[0_10px_24px_-14px_rgba(217,107,39,0.45)]'
                                  : 'border-[#E8E4DE] bg-white hover:border-[#141311]/30'
                              }`}
                            >
                              <span
                                style={{ backgroundColor: meta.bgTint, color: meta.color }}
                                className="w-11 h-11 shrink-0 rounded-2xl flex items-center justify-center"
                              >
                                <LandmarkIcon category={lm.category} className="w-5 h-5" />
                              </span>
                              <div className="min-w-0 flex-1">
                                <span
                                  style={{ color: meta.color }}
                                  className="block text-[10.5px] font-semibold uppercase tracking-[0.1em]"
                                >
                                  {meta.label}
                                </span>
                                <span className="block text-[14.5px] font-bold text-[#141311] truncate">
                                  {lm.name}
                                </span>
                              </div>
                              <div className="text-right shrink-0 tabular-nums">
                                {lm.distance && (
                                  <span className="block text-[14px] font-bold text-[#141311]">
                                    {lm.distance}
                                  </span>
                                )}
                                {lm.travelTime && (
                                  <span className="block text-[11.5px] text-[#78736D]">
                                    {lm.travelTime}
                                  </span>
                                )}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}

                {activeTab === 'floorplan' && (
                  <div className="space-y-4">
                    <h2 className="text-[24px] font-bold tracking-[-0.02em] text-[#141311]">
                      Spatial Breakdown &amp; Floor Plans
                    </h2>
                    {property.floorPlanUrls && property.floorPlanUrls.length > 0 && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pb-2">
                        {property.floorPlanUrls.map((url, idx) => {
                          const isPdf = url.toLowerCase().split('?')[0].endsWith('.pdf');
                          if (isPdf) {
                            return (
                              <a
                                key={`${url}-${idx}`}
                                href={url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="flex items-center justify-between rounded-[20px] border border-[#E8E4DE] bg-white p-4 text-[13.5px] font-semibold text-[#141311] hover:border-[#D96B27]"
                              >
                                <span>Floor Plan PDF #{idx + 1}</span>
                                <ArrowUpRight className="w-4 h-4 text-[#D96B27]" />
                              </a>
                            );
                          }
                          return (
                            <a
                              key={`${url}-${idx}`}
                              href={url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="group overflow-hidden rounded-[22px] border border-[#E8E4DE] bg-white"
                            >
                              <img
                                src={url}
                                alt={`${property.title} floor plan ${idx + 1}`}
                                className="w-full h-56 object-cover group-hover:scale-[1.02] transition-transform"
                              />
                            </a>
                          );
                        })}
                      </div>
                    )}
                    {property.floorPlanSpecs.map((spec) => (
                      <div
                        key={spec.level}
                        className="rounded-[24px] border border-[#E8E4DE] bg-white p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                      >
                        <div>
                          <span className="text-[12px] font-semibold uppercase tracking-wider text-[#D96B27]">
                            {spec.dimensions}
                          </span>
                          <h3 className="mt-1 text-[18px] font-bold text-[#141311]">{spec.level}</h3>
                          <p className="mt-1.5 text-[14.5px] text-[#5C5751]">{spec.highlights}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {activeTab === 'emi' && (
                  <div className="rounded-[26px] border border-[#E8E4DE] bg-white p-6 sm:p-8 space-y-6">
                    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#E8E4DE]">
                      <div>
                        <span className="text-[12px] font-semibold uppercase tracking-wider text-[#D96B27]">
                          Estimated Monthly Payment
                        </span>
                        <div className="mt-1 text-[34px] font-bold text-[#141311] tabular-nums">
                          ₹{monthlyEmi.toLocaleString('en-IN')} / mo
                        </div>
                      </div>
                      <span className="text-[13px] text-[#78736D] tabular-nums">
                        Based on ₹{(basePrice / 10000000).toFixed(2)} Cr valuation
                      </span>
                    </div>

                    <div className="space-y-5">
                      <div>
                        <div className="flex justify-between text-[13.5px] font-medium mb-2 tabular-nums">
                          <span>Down Payment</span>
                          <span>{downPaymentPct}%</span>
                        </div>
                        <input
                          type="range"
                          min={10}
                          max={60}
                          step={5}
                          value={downPaymentPct}
                          onChange={(e) => {
                            setDownPaymentPct(Number(e.target.value));
                            if (!emiTrackedRef.current) {
                              emiTrackedRef.current = true;
                              void trackPropertyEvent({
                                token: trackingToken,
                                propertyId: property.id,
                                eventType: 'emi_calculator_used',
                              });
                            }
                          }}
                          className="w-full accent-[#D96B27] cursor-pointer"
                        />
                      </div>

                      <div>
                        <div className="flex justify-between text-[13.5px] font-medium mb-2 tabular-nums">
                          <span>Interest Rate</span>
                          <span>{interestRate}%</span>
                        </div>
                        <input
                          type="range"
                          min={3.5}
                          max={10}
                          step={0.25}
                          value={interestRate}
                          onChange={(e) => setInterestRate(Number(e.target.value))}
                          className="w-full accent-[#D96B27] cursor-pointer"
                        />
                      </div>

                      <div>
                        <div className="flex justify-between text-[13.5px] font-medium mb-2 tabular-nums">
                          <span>Loan Tenure</span>
                          <span>{tenureYears} years</span>
                        </div>
                        <input
                          type="range"
                          min={10}
                          max={30}
                          step={5}
                          value={tenureYears}
                          onChange={(e) => setTenureYears(Number(e.target.value))}
                          className="w-full accent-[#D96B27] cursor-pointer"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {activeTab === 'compare' && (
                  <div className="rounded-[26px] border border-[#E8E4DE] bg-white p-6 sm:p-8">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                      <h2 className="text-[20px] font-bold text-[#141311]">Side-by-Side Comparison</h2>
                      <CustomSelect
                        ariaLabel="Select property to compare"
                        value={compareId}
                        menuAlign="right"
                        className="sm:w-64"
                        onChange={(val) => {
                          setCompareId(val);
                          void trackPropertyEvent({
                            token: trackingToken,
                            propertyId: property.id,
                            eventType: 'property_compared',
                            metadata: { comparedWith: val },
                          });
                        }}
                        options={PROPERTIES.filter((p) => p.id !== property.id).map((p) => ({
                          value: p.id,
                          label: p.title,
                          sublabel: `${p.price} · ${p.location}`,
                        }))}
                      />
                    </div>

                    <div className="grid grid-cols-3 gap-4 text-[13.5px] border-t border-[#E8E4DE] pt-4 tabular-nums">
                      <div className="font-semibold text-[#78736D]">Metric</div>
                      <div className="font-bold text-[#141311]">{property.title}</div>
                      <div className="font-bold text-[#141311]">{compareProperty.title}</div>

                      <div className="text-[#78736D]">Price</div>
                      <div>{property.price}</div>
                      <div>{compareProperty.price}</div>

                      <div className="text-[#78736D]">Area</div>
                      <div>{property.sqft.toLocaleString()} sq ft</div>
                      <div>{compareProperty.sqft.toLocaleString()} sq ft</div>

                      <div className="text-[#78736D]">Beds / Baths</div>
                      <div>
                        {property.beds} / {property.baths}
                      </div>
                      <div>
                        {compareProperty.beds} / {compareProperty.baths}
                      </div>

                      <div className="text-[#78736D]">Location</div>
                      <div>{property.location}</div>
                      <div>{compareProperty.location}</div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Right 5 Columns: Private Tour Request + Direct WhatsApp Contact */}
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
                      {agentName} has received your{' '}
                      {inquiryType === 'site_visit' ? 'site visit booking' : 'inquiry'} for{' '}
                      <span className="font-semibold text-[#141311]">{property.title}</span> and will
                      reach out to{' '}
                      <span className="font-semibold text-[#141311]">
                        {countryCode} {visitorPhone}
                      </span>
                      .
                    </p>
                    <button
                      type="button"
                      onClick={() => setSubmitted(false)}
                      className="mt-6 text-[13.5px] font-semibold text-[#D96B27] hover:underline cursor-pointer"
                    >
                      Submit another request
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleTourSubmit}>
                    <span className="inline-flex items-center gap-2 text-[12px] font-semibold uppercase tracking-[0.12em] text-[#D96B27]">
                      Advisor · {agentName}
                    </span>
                    <h3 className="mt-2 text-[24px] font-bold tracking-[-0.02em] text-[#141311]">
                      {inquiryType === 'site_visit'
                        ? 'Book a Private Site Visit'
                        : 'Send Property Inquiry'}
                    </h3>

                    {/* Inquiry / Site Visit Toggle */}
                    <div className="mt-4 grid grid-cols-2 gap-1 bg-[#F7F5F2] rounded-full p-1">
                      <button
                        type="button"
                        onClick={() => setInquiryType('site_visit')}
                        className={`py-2 text-[12.5px] font-semibold rounded-full transition-colors cursor-pointer ${
                          inquiryType === 'site_visit'
                            ? 'bg-[#141311] text-white'
                            : 'text-[#66615B] hover:text-[#141311]'
                        }`}
                      >
                        Book Site Visit
                      </button>
                      <button
                        type="button"
                        onClick={() => setInquiryType('inquiry')}
                        className={`py-2 text-[12.5px] font-semibold rounded-full transition-colors cursor-pointer ${
                          inquiryType === 'inquiry'
                            ? 'bg-[#141311] text-white'
                            : 'text-[#66615B] hover:text-[#141311]'
                        }`}
                      >
                        General Inquiry
                      </button>
                    </div>

                    <div className="mt-5 space-y-3.5">
                      <div>
                        <label
                          htmlFor="tour-name"
                          className="block text-[12px] font-medium text-[#141311] mb-1"
                        >
                          Full name *
                        </label>
                        <input
                          id="tour-name"
                          type="text"
                          required
                          value={visitorName}
                          onChange={(e) => setVisitorName(e.target.value)}
                          placeholder="e.g. Rohan Sharma"
                          className="w-full rounded-full border border-[#E8E4DE] bg-[#F7F5F2] px-4 py-2.5 text-[14px] text-[#141311] placeholder:text-[#A09A92] focus:outline-none focus:border-[#141311]"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="tour-phone"
                          className="block text-[12px] font-medium text-[#141311] mb-1"
                        >
                          WhatsApp / Mobile number *
                        </label>
                        <div className="flex gap-2">
                          <CustomSelect
                            ariaLabel="Country code"
                            value={countryCode}
                            onChange={setCountryCode}
                            className="w-28 shrink-0"
                            options={[
                              { value: '+91', label: '+91' },
                              { value: '+971', label: '+971' },
                              { value: '+1', label: '+1' },
                              { value: '+44', label: '+44' },
                              { value: '+65', label: '+65' },
                            ]}
                          />
                          <input
                            id="tour-phone"
                            type="tel"
                            required
                            value={visitorPhone}
                            onChange={(e) => setVisitorPhone(e.target.value)}
                            placeholder="9876543210"
                            className="flex-1 min-w-0 rounded-full border border-[#E8E4DE] bg-[#F7F5F2] px-4 py-2.5 text-[14px] text-[#141311] placeholder:text-[#A09A92] focus:outline-none focus:border-[#141311]"
                          />
                        </div>
                      </div>

                      <div>
                        <label
                          htmlFor="tour-email"
                          className="block text-[12px] font-medium text-[#141311] mb-1"
                        >
                          Email (optional)
                        </label>
                        <input
                          id="tour-email"
                          type="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="you@domain.com"
                          className="w-full rounded-full border border-[#E8E4DE] bg-[#F7F5F2] px-4 py-2.5 text-[14px] text-[#141311] placeholder:text-[#A09A92] focus:outline-none focus:border-[#141311]"
                        />
                      </div>

                      {inquiryType === 'site_visit' && (
                        <div>
                          <label
                            htmlFor="tour-date"
                            className="block text-[12px] font-medium text-[#141311] mb-1"
                          >
                            Preferred visit date (optional)
                          </label>
                          <div className="relative">
                            <input
                              id="tour-date"
                              type="date"
                              value={preferredDate}
                              onChange={(e) => setPreferredDate(e.target.value)}
                              className="w-full rounded-full border border-[#E8E4DE] bg-[#F7F5F2] px-4 py-2.5 text-[14px] text-[#141311] focus:outline-none focus:border-[#141311]"
                            />
                            <Calendar className="w-4 h-4 text-[#78736D] absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                          </div>
                        </div>
                      )}

                      <div>
                        <label
                          htmlFor="tour-notes"
                          className="block text-[12px] font-medium text-[#141311] mb-1"
                        >
                          Notes / questions (optional)
                        </label>
                        <input
                          id="tour-notes"
                          type="text"
                          value={inquiryNotes}
                          onChange={(e) => setInquiryNotes(e.target.value)}
                          placeholder="e.g. Looking for weekend evening visit"
                          className="w-full rounded-full border border-[#E8E4DE] bg-[#F7F5F2] px-4 py-2.5 text-[14px] text-[#141311] placeholder:text-[#A09A92] focus:outline-none focus:border-[#141311]"
                        />
                      </div>
                    </div>

                    {tourError && (
                      <p className="mt-3 text-[12.5px] font-medium text-red-600">{tourError}</p>
                    )}

                    <div className="mt-5 space-y-2.5">
                      <motion.button
                        type="submit"
                        disabled={submittingTour}
                        whileTap={{ scale: 0.98 }}
                        className="w-full py-3.5 rounded-full bg-[#D96B27] hover:bg-[#C25A1A] text-white font-semibold text-[14.5px] transition-colors cursor-pointer disabled:opacity-60"
                      >
                        {submittingTour
                          ? 'Submitting...'
                          : inquiryType === 'site_visit'
                            ? 'Confirm Site Visit Request'
                            : 'Submit Inquiry'}
                      </motion.button>

                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.98 }}
                        onClick={handleWhatsAppContact}
                        className="w-full py-3.5 rounded-full bg-[#141311] hover:bg-[#26231F] text-white font-semibold text-[14.5px] inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                      >
                        <WhatsAppIcon className="w-4 h-4 text-[#25D366]" />
                        Message {agentName.split(' ')[0]} on WhatsApp
                      </motion.button>
                    </div>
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
              Similar Architectural Residences
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-7">
              {relatedProperties.map((item) => (
                <Link
                  key={item.id}
                  href={
                    trackingToken
                      ? `/properties/${item.id}?t=${encodeURIComponent(trackingToken)}`
                      : `/properties/${item.id}`
                  }
                  onClick={() => {
                    void trackPropertyEvent({
                      token: trackingToken,
                      propertyId: item.id,
                      eventType: 'similar_property_viewed',
                      metadata: {
                        fromPropertyId: property.id,
                        fromTitle: property.title,
                        targetPropertyId: item.id,
                        targetTitle: item.title,
                      },
                    });
                  }}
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

        <FloatingWhatsAppButton
          phone={agentPhone}
          advisorName={agentName}
          message={`Hello ${agentName}, I am interested in ${property.title} (${property.price}).`}
        />
      </div>
    </MotionConfig>
  );
}
