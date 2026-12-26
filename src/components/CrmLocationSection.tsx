'use client';

import { useState } from 'react';
import {
  Compass,
  ExternalLink,
  Loader2,
  MapPin,
  Plus,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import type { LandmarkCategory, NearbyLandmark } from '../data/realEstateData';
import {
  LANDMARK_CATEGORIES,
  buildGoogleMapsLink,
  isValidLatLng,
  parseCoordsFromInput,
} from '../lib/landmarks';
import { CustomSelect } from './CustomSelect';
import { PropertyLocationMapLoader } from './PropertyLocationMapLoader';
import { useToast } from './ToastProvider';

interface CrmLocationSectionProps {
  title: string;
  location: string;
  latitude: number | null | undefined;
  longitude: number | null | undefined;
  googleMapsUrl: string | null | undefined;
  landmarks: NearbyLandmark[];
  onChange: (patch: {
    latitude?: number | null;
    longitude?: number | null;
    googleMapsUrl?: string | null;
    nearbyLandmarks?: NearbyLandmark[];
  }) => void;
}

interface SearchHit {
  label: string;
  lat: number;
  lng: number;
}

export function CrmLocationSection({
  title,
  location,
  latitude,
  longitude,
  googleMapsUrl,
  landmarks,
  onChange,
}: CrmLocationSectionProps) {
  const toast = useToast();
  const [searchQuery, setSearchQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [searchHits, setSearchHits] = useState<SearchHit[]>([]);
  const [pasteInput, setPasteInput] = useState('');
  const [autoFinding, setAutoFinding] = useState(false);

  const hasCoords =
    typeof latitude === 'number' &&
    typeof longitude === 'number' &&
    isValidLatLng(latitude, longitude);

  const handleSearch = async () => {
    const q = (searchQuery || location).trim();
    if (q.length < 2) {
      toast.error('Enter a locality or address to search.');
      return;
    }
    setSearching(true);
    try {
      const res = await fetch(`/api/crm/places?q=${encodeURIComponent(q)}`);
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || 'Could not search location.');
        return;
      }
      setSearchHits(data.results || []);
      if (!data.results?.length) {
        toast.info('No matching places found. Try a broader city/area name.');
      }
    } catch {
      toast.error('Network error while searching location.');
    } finally {
      setSearching(false);
    }
  };

  const handleApplyPaste = () => {
    const parsed = parseCoordsFromInput(pasteInput);
    const isUrl = /^https?:\/\//i.test(pasteInput.trim());

    if (parsed) {
      onChange({
        latitude: Number(parsed.lat.toFixed(6)),
        longitude: Number(parsed.lng.toFixed(6)),
        ...(isUrl ? { googleMapsUrl: pasteInput.trim() } : {}),
      });
      toast.success('Coordinates extracted from input.');
      setPasteInput('');
      return;
    }

    if (isUrl) {
      onChange({ googleMapsUrl: pasteInput.trim() });
      toast.success('Google Maps link saved.');
      setPasteInput('');
      return;
    }

    toast.error('Paste a Google Maps URL or coordinates like "18.6414, 72.8722".');
  };

  const handleAutoFindNearby = async () => {
    if (!hasCoords) {
      toast.error('Drop a map pin or enter coordinates first.');
      return;
    }
    setAutoFinding(true);
    try {
      const res = await fetch('/api/crm/places', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ lat: latitude, lng: longitude, radiusMeters: 4500 }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || 'Auto-find failed.');
        return;
      }
      const found = (data.landmarks || []) as NearbyLandmark[];
      if (found.length === 0) {
        toast.info('No landmarks found nearby. You can add them manually below.');
        return;
      }

      // Merge without duplicating exact names
      const existingKeys = new Set(landmarks.map((l) => `${l.category}:${l.name.toLowerCase()}`));
      const fresh = found.filter((l) => !existingKeys.has(`${l.category}:${l.name.toLowerCase()}`));
      onChange({ nearbyLandmarks: [...landmarks, ...fresh] });
      toast.success(`Added ${fresh.length} nearby landmarks from OpenStreetMap.`);
    } catch {
      toast.error('Network error while finding nearby places.');
    } finally {
      setAutoFinding(false);
    }
  };

  const handleAddLandmark = () => {
    onChange({
      nearbyLandmarks: [
        ...landmarks,
        {
          id: `lm-${Date.now().toString(36)}`,
          category: 'market',
          name: '',
          distance: '',
          travelTime: '',
          latitude: null,
          longitude: null,
        },
      ],
    });
  };

  const updateLandmark = (index: number, patch: Partial<NearbyLandmark>) => {
    const next = [...landmarks];
    next[index] = { ...next[index], ...patch };
    onChange({ nearbyLandmarks: next });
  };

  const removeLandmark = (index: number) => {
    onChange({ nearbyLandmarks: landmarks.filter((_, idx) => idx !== index) });
  };

  return (
    <section className="rounded-[28px] border border-[#E8E4DE] bg-white p-6 sm:p-7 space-y-7">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E8E4DE] pb-4">
        <div>
          <h2 className="text-[16px] font-bold text-[#141311]">Location &amp; Connectivity</h2>
          <p className="text-xs text-[#78736D] mt-0.5">
            Both options are optional — add a map pin, nearby landmarks, or both. Saved once in Supabase.
          </p>
        </div>
        {(hasCoords || googleMapsUrl) && (
          <a
            href={buildGoogleMapsLink({
              googleMapsUrl,
              latitude,
              longitude,
              location,
              title: title || 'Property',
            })}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-full border border-[#E8E4DE] px-3.5 py-1.5 text-xs font-semibold text-[#141311] hover:border-[#D96B27]"
          >
            <ExternalLink className="w-3.5 h-3.5 text-[#D96B27]" />
            Open in Google Maps
          </a>
        )}
      </div>

      {/* Option 1: Map Location */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-[#141311]/70">
            <MapPin className="w-3.5 h-3.5 text-[#D96B27]" />
            Option 1 — Interactive Map Location &amp; Google Maps Link
          </p>
          {(hasCoords || googleMapsUrl) && (
            <button
              type="button"
              onClick={() => onChange({ latitude: null, longitude: null, googleMapsUrl: null })}
              className="text-xs font-semibold text-[#78736D] hover:text-red-600 cursor-pointer"
            >
              Clear pin &amp; link
            </button>
          )}
        </div>

        {/* Free Nominatim Place Search */}
        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#78736D] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  void handleSearch();
                }
              }}
              placeholder={`Search address (default: ${location || 'Mumbai'})...`}
              className="w-full rounded-xl border border-[#E8E4DE] bg-[#FBF9F6] pl-10 pr-4 py-2.5 text-sm outline-none focus:border-[#D96B27] focus:bg-white"
            />
          </div>
          <button
            type="button"
            disabled={searching}
            onClick={() => void handleSearch()}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#141311] hover:bg-[#D96B27] px-5 py-2.5 text-xs font-semibold text-white transition-colors cursor-pointer disabled:opacity-60"
          >
            {searching ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Compass className="w-3.5 h-3.5" />}
            Find on Map
          </button>
        </div>

        {searchHits.length > 0 && (
          <div className="rounded-2xl border border-[#E8E4DE] bg-[#FBF9F6] divide-y divide-[#E8E4DE] overflow-hidden">
            {searchHits.map((hit, idx) => (
              <div
                key={`${hit.lat}-${hit.lng}-${idx}`}
                className="flex items-center justify-between gap-3 px-4 py-2.5 text-xs"
              >
                <span className="text-[#141311] truncate">{hit.label}</span>
                <button
                  type="button"
                  onClick={() => {
                    onChange({
                      latitude: Number(hit.lat.toFixed(6)),
                      longitude: Number(hit.lng.toFixed(6)),
                    });
                    setSearchHits([]);
                  }}
                  className="shrink-0 rounded-full bg-[#D96B27] px-3 py-1 font-semibold text-white cursor-pointer"
                >
                  Use Pin
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Interactive Click/Drag Map */}
        <PropertyLocationMapLoader
          latitude={latitude}
          longitude={longitude}
          propertyTitle={title || 'Property'}
          landmarks={landmarks}
          editable
          heightClassName="h-[320px] sm:h-[360px]"
          onChangeCoords={(lat, lng) => onChange({ latitude: lat, longitude: lng })}
        />

        {/* Paste Google Maps URL or coords + Manual Inputs */}
        <div className="grid grid-cols-1 md:grid-cols-[1.5fr_auto] gap-2.5">
          <input
            type="text"
            value={pasteInput}
            onChange={(e) => setPasteInput(e.target.value)}
            placeholder="Paste Google Maps URL or coordinates (e.g., 18.6414, 72.8722)"
            className="w-full rounded-xl border border-[#E8E4DE] bg-[#FBF9F6] px-4 py-2.5 text-sm outline-none focus:border-[#D96B27] focus:bg-white"
          />
          <button
            type="button"
            onClick={handleApplyPaste}
            className="rounded-xl border border-[#E8E4DE] bg-white hover:border-[#141311] px-4 py-2.5 text-xs font-semibold text-[#141311] cursor-pointer"
          >
            Apply Link / Coords
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-[11px] font-semibold text-[#78736D] mb-1">Latitude</label>
            <input
              type="number"
              step="any"
              value={latitude ?? ''}
              onChange={(e) =>
                onChange({ latitude: e.target.value === '' ? null : Number(e.target.value) })
              }
              placeholder="18.6414"
              className="w-full rounded-xl border border-[#E8E4DE] bg-[#FBF9F6] px-3.5 py-2 text-sm tabular-nums outline-none focus:border-[#D96B27] focus:bg-white"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-[#78736D] mb-1">Longitude</label>
            <input
              type="number"
              step="any"
              value={longitude ?? ''}
              onChange={(e) =>
                onChange({ longitude: e.target.value === '' ? null : Number(e.target.value) })
              }
              placeholder="72.8722"
              className="w-full rounded-xl border border-[#E8E4DE] bg-[#FBF9F6] px-3.5 py-2 text-sm tabular-nums outline-none focus:border-[#D96B27] focus:bg-white"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-[#78736D] mb-1">
              Google Maps URL (optional)
            </label>
            <input
              type="url"
              value={googleMapsUrl || ''}
              onChange={(e) => onChange({ googleMapsUrl: e.target.value || null })}
              placeholder="https://maps.google.com/..."
              className="w-full rounded-xl border border-[#E8E4DE] bg-[#FBF9F6] px-3.5 py-2 text-sm outline-none focus:border-[#D96B27] focus:bg-white"
            />
          </div>
        </div>
      </div>

      {/* Option 2: Nearby Landmarks & Distances */}
      <div className="border-t border-[#E8E4DE] pt-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-[#141311]/70">
              Option 2 — Nearby Landmarks &amp; Distances
            </p>
            <p className="text-xs text-[#78736D] mt-0.5">
              Market, Railway Station, Bus Stop, Hospital, School, Metro, Airport, Mall, or Park.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={autoFinding || !hasCoords}
              onClick={() => void handleAutoFindNearby()}
              title={!hasCoords ? 'Set a map pin first' : 'Find nearby places via OpenStreetMap'}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#FBF3EE] border border-[#F3DFD2] px-3.5 py-1.5 text-xs font-semibold text-[#D96B27] hover:bg-[#D96B27] hover:text-white transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
            >
              {autoFinding ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Sparkles className="w-3.5 h-3.5" />
              )}
              {autoFinding ? 'Finding...' : 'Auto-find nearby'}
            </button>
            <button
              type="button"
              onClick={handleAddLandmark}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#E8E4DE] px-3.5 py-1.5 text-xs font-semibold text-[#141311] hover:border-[#141311] cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Landmark
            </button>
          </div>
        </div>

        {landmarks.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#D5CFC7] bg-[#FBF9F6] p-6 text-center text-xs text-[#78736D]">
            No nearby landmarks added yet. Use <strong>Auto-find nearby</strong> (after dropping a pin) or click <strong>Add Landmark</strong>.
          </div>
        ) : (
          <div className="space-y-3">
            {landmarks.map((lm, idx) => (
              <div
                key={lm.id || idx}
                className="grid grid-cols-1 md:grid-cols-[175px_1.4fr_110px_130px_auto] gap-2.5 items-center rounded-2xl border border-[#E8E4DE] bg-[#FBF9F6] p-3"
              >
                <CustomSelect
                  ariaLabel="Landmark category"
                  value={lm.category}
                  onChange={(val) => updateLandmark(idx, { category: val as LandmarkCategory })}
                  options={LANDMARK_CATEGORIES.map((c) => ({
                    value: c.value,
                    label: c.label,
                  }))}
                />
                <input
                  type="text"
                  value={lm.name}
                  onChange={(e) => updateLandmark(idx, { name: e.target.value })}
                  placeholder="Place name (e.g., Dadar Railway Station)"
                  className="rounded-xl border border-[#E8E4DE] bg-white px-3.5 py-2 text-sm outline-none focus:border-[#D96B27]"
                />
                <input
                  type="text"
                  value={lm.distance}
                  onChange={(e) => updateLandmark(idx, { distance: e.target.value })}
                  placeholder="850 m / 2.4 km"
                  className="rounded-xl border border-[#E8E4DE] bg-white px-3.5 py-2 text-sm tabular-nums outline-none focus:border-[#D96B27]"
                />
                <input
                  type="text"
                  value={lm.travelTime || ''}
                  onChange={(e) => updateLandmark(idx, { travelTime: e.target.value })}
                  placeholder="6 min drive"
                  className="rounded-xl border border-[#E8E4DE] bg-white px-3.5 py-2 text-sm outline-none focus:border-[#D96B27]"
                />
                <button
                  type="button"
                  onClick={() => removeLandmark(idx)}
                  aria-label="Remove landmark"
                  className="inline-flex items-center justify-center rounded-xl border border-red-100 bg-red-50 p-2 text-red-600 hover:bg-red-100 justify-self-start md:justify-self-auto cursor-pointer"
                >
                  {lm.latitude ? <Trash2 className="w-4 h-4" /> : <X className="w-4 h-4" />}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
