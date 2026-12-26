'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, ExternalLink, Loader2, Plus, Save, Star, Trash2 } from 'lucide-react';
import type { Property } from '../data/realEstateData';
import { CustomSelect } from './CustomSelect';
import FileUploadZone from './FileUploadZone';
import ConfirmModal from './ConfirmModal';
import { CrmLocationSection } from './CrmLocationSection';
import { useToast } from './ToastProvider';

interface CrmPropertyEditorClientProps {
  mode: 'create' | 'edit';
  propertyId?: string;
}

const DEFAULT_PROPERTY: Property = {
  id: '',
  title: '',
  location: 'Mumbai, Maharashtra',
  price: '₹8.5 Cr',
  priceValue: 85000000,
  category: 'Buy',
  type: 'Villa',
  configuration: '4 BHK Villa',
  beds: 4,
  baths: 4,
  sqft: 3500,
  image: '',
  gallery: [],
  floorPlanSpecs: [
    { level: 'Ground Level', dimensions: '38 × 25 ft', highlights: 'Living, Dining & Infinity Deck' },
    { level: 'Upper Level', dimensions: '24 × 20 ft', highlights: 'Primary Suite & Private Terrace' },
  ],
  floorPlanUrls: [],
  brochureUrl: null,
  reraId: '',
  possessionStatus: 'Ready to Move',
  listingStatus: 'available',
  isFeatured: false,
  latitude: null,
  longitude: null,
  googleMapsUrl: null,
  nearbyLandmarks: [],
  tag: 'Featured',
  description: '',
  architect: 'Kanso Studio',
  yearBuilt: 2026,
};

export default function CrmPropertyEditorClient({
  mode,
  propertyId,
}: CrmPropertyEditorClientProps) {
  const router = useRouter();
  const toast = useToast();
  const [form, setForm] = useState<Property>(DEFAULT_PROPERTY);
  const [loading, setLoading] = useState(mode === 'edit');
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  useEffect(() => {
    if (mode !== 'edit' || !propertyId) return;
    let active = true;
    (async () => {
      try {
        const res = await fetch(`/api/crm/properties?id=${encodeURIComponent(propertyId)}`, {
          cache: 'no-store',
        });
        const data = await res.json();
        if (!res.ok || !data.property) {
          if (active) toast.error(data.error || 'Could not load property.');
          return;
        }
        if (active) {
          const p = data.property as Property;
          setForm({
            ...DEFAULT_PROPERTY,
            ...p,
            gallery: p.gallery?.length ? p.gallery : p.image ? [p.image] : [],
            floorPlanSpecs: p.floorPlanSpecs || [],
            floorPlanUrls: p.floorPlanUrls || [],
            nearbyLandmarks: p.nearbyLandmarks || [],
          });
        }
      } catch {
        if (active) toast.error('Network error while loading property.');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [mode, propertyId, toast]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!form.title.trim()) {
      toast.error('Property title is required.');
      return;
    }

    setSaving(true);
    try {
      const cover = form.image || form.gallery[0] || '/images/hero-villa.jpg';
      const gallery = form.gallery.length > 0 ? form.gallery : [cover];
      const payload = {
        ...form,
        id: mode === 'edit' ? propertyId : form.id || undefined,
        image: cover,
        gallery,
        reraId: form.reraId?.trim() || null,
        brochureUrl: form.brochureUrl?.trim() || null,
      };

      const res = await fetch('/api/crm/properties', {
        method: mode === 'create' ? 'POST' : 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || 'Failed to save property.');
        return;
      }

      toast.success(mode === 'create' ? 'Property created.' : 'Property updated.');
      router.push('/crm/properties');
      router.refresh();
    } catch {
      toast.error('Network error while saving property.');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!propertyId) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/crm/properties?id=${encodeURIComponent(propertyId)}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || 'Could not delete property.');
        return;
      }
      toast.success('Property deleted.');
      router.push('/crm/properties');
      router.refresh();
    } catch {
      toast.error('Network error while deleting property.');
    } finally {
      setDeleting(false);
      setConfirmDeleteOpen(false);
    }
  }

  function updateSpec(index: number, key: 'level' | 'dimensions' | 'highlights', value: string) {
    const next = [...form.floorPlanSpecs];
    next[index] = { ...next[index], [key]: value };
    setForm({ ...form, floorPlanSpecs: next });
  }

  function addSpec() {
    setForm({
      ...form,
      floorPlanSpecs: [...form.floorPlanSpecs, { level: '', dimensions: '', highlights: '' }],
    });
  }

  function removeSpec(index: number) {
    setForm({
      ...form,
      floorPlanSpecs: form.floorPlanSpecs.filter((_, idx) => idx !== index),
    });
  }

  if (loading) {
    return (
      <div className="max-w-[1100px] mx-auto px-5 sm:px-8 py-12 flex items-center gap-2 text-sm text-[#78736D]">
        <Loader2 className="w-4 h-4 animate-spin" />
        Loading property editor...
      </div>
    );
  }

  return (
    <form onSubmit={handleSave} className="max-w-[1100px] mx-auto px-5 sm:px-8 lg:px-10 py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <Link
            href="/crm/properties"
            className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.12em] text-[#78736D] hover:text-[#141311]"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Properties
          </Link>
          <h1 className="text-[26px] sm:text-[32px] font-bold tracking-[-0.025em] text-[#141311]">
            {mode === 'create' ? 'New Property Listing' : form.title || 'Edit Property'}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {mode === 'edit' && propertyId && (
            <>
              <Link
                href={`/properties/${propertyId}`}
                target="_blank"
                className="inline-flex items-center gap-1.5 rounded-full border border-[#E8E4DE] bg-white px-4 py-2 text-[13px] font-semibold text-[#141311] hover:border-[#141311]"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                Live Page
              </Link>
              <button
                type="button"
                onClick={() => setConfirmDeleteOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-full border border-red-200 bg-red-50 px-4 py-2 text-[13px] font-semibold text-red-700 hover:bg-red-100 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Delete
              </button>
            </>
          )}
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-full bg-[#D96B27] hover:bg-[#C25A1A] px-6 py-2.5 text-[13.5px] font-semibold text-white cursor-pointer disabled:opacity-60"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            {saving ? 'Saving...' : mode === 'create' ? 'Publish Listing' : 'Save Changes'}
          </button>
        </div>
      </div>

      {/* Section 1: Core Details */}
      <section className="rounded-[28px] border border-[#E8E4DE] bg-white p-6 sm:p-7 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E8E4DE] pb-4">
          <h2 className="text-[16px] font-bold text-[#141311]">Core Details</h2>
          <button
            type="button"
            onClick={() => setForm({ ...form, isFeatured: !form.isFeatured })}
            className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
              form.isFeatured
                ? 'bg-[#141311] text-white'
                : 'border border-[#E8E4DE] bg-[#FBF9F6] text-[#5C5751] hover:border-[#141311]'
            }`}
          >
            <Star className={`w-3.5 h-3.5 ${form.isFeatured ? 'fill-[#E88446] text-[#E88446]' : ''}`} />
            {form.isFeatured ? 'Featured on Home' : 'Mark as Featured'}
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-[#5C5751] mb-1.5">Property Title *</label>
            <input
              type="text"
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="e.g., Alibaug Cliff Pavilion"
              className="w-full rounded-xl border border-[#E8E4DE] bg-[#FBF9F6] px-4 py-2.5 text-sm outline-none focus:border-[#D96B27] focus:bg-white"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#5C5751] mb-1.5">Location *</label>
            <input
              type="text"
              required
              value={form.location}
              onChange={(e) => setForm({ ...form, location: e.target.value })}
              placeholder="e.g., Alibaug, Maharashtra"
              className="w-full rounded-xl border border-[#E8E4DE] bg-[#FBF9F6] px-4 py-2.5 text-sm outline-none focus:border-[#D96B27] focus:bg-white"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#5C5751] mb-1.5">Configuration</label>
            <input
              type="text"
              value={form.configuration}
              onChange={(e) => setForm({ ...form, configuration: e.target.value })}
              placeholder="e.g., 4 BHK Sea-Facing Villa"
              className="w-full rounded-xl border border-[#E8E4DE] bg-[#FBF9F6] px-4 py-2.5 text-sm outline-none focus:border-[#D96B27] focus:bg-white"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#5C5751] mb-1.5">Display Price *</label>
            <input
              type="text"
              required
              value={form.price}
              onChange={(e) => setForm({ ...form, price: e.target.value })}
              placeholder="e.g., ₹18.5 Cr"
              className="w-full rounded-xl border border-[#E8E4DE] bg-[#FBF9F6] px-4 py-2.5 text-sm outline-none focus:border-[#D96B27] focus:bg-white"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#5C5751] mb-1.5">Numeric Price (INR)</label>
            <input
              type="number"
              min={0}
              value={form.priceValue}
              onChange={(e) => setForm({ ...form, priceValue: Number(e.target.value) })}
              placeholder="185000000"
              className="w-full rounded-xl border border-[#E8E4DE] bg-[#FBF9F6] px-4 py-2.5 text-sm outline-none focus:border-[#D96B27] focus:bg-white tabular-nums"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#5C5751] mb-1.5">Listing Status</label>
            <CustomSelect
              ariaLabel="Listing status"
              value={form.listingStatus || 'available'}
              onChange={(val) =>
                setForm({ ...form, listingStatus: val as NonNullable<Property['listingStatus']> })
              }
              options={[
                { value: 'available', label: 'Available (Live)' },
                { value: 'sold', label: 'Sold / Leased' },
                { value: 'draft', label: 'Draft (Hidden)' },
              ]}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#5C5751] mb-1.5">Possession Status</label>
            <CustomSelect
              ariaLabel="Possession status"
              value={form.possessionStatus || 'Ready to Move'}
              onChange={(val) => setForm({ ...form, possessionStatus: val })}
              options={[
                { value: 'Ready to Move', label: 'Ready to Move' },
                { value: 'Under Construction', label: 'Under Construction' },
                { value: 'New Launch', label: 'New Launch' },
                { value: 'Possession 2027', label: 'Possession 2027' },
              ]}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#5C5751] mb-1.5">Category</label>
            <CustomSelect
              ariaLabel="Category"
              value={form.category}
              onChange={(val) => setForm({ ...form, category: val as Property['category'] })}
              options={[
                { value: 'Buy', label: 'Buy' },
                { value: 'Rent', label: 'Rent' },
                { value: 'Sell', label: 'Sell' },
              ]}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#5C5751] mb-1.5">Property Type</label>
            <CustomSelect
              ariaLabel="Property type"
              value={form.type}
              onChange={(val) => setForm({ ...form, type: val as Property['type'] })}
              options={[
                { value: 'Villa', label: 'Villa' },
                { value: 'Modern House', label: 'Modern House' },
                { value: 'Penthouse', label: 'Penthouse' },
                { value: 'Waterfront', label: 'Waterfront' },
              ]}
            />
          </div>
        </div>
      </section>

      {/* Section 2: Specs & Compliance */}
      <section className="rounded-[28px] border border-[#E8E4DE] bg-white p-6 sm:p-7 space-y-5">
        <h2 className="text-[16px] font-bold text-[#141311] border-b border-[#E8E4DE] pb-4">
          Specifications &amp; Compliance
        </h2>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#5C5751] mb-1.5">Bedrooms</label>
            <input
              type="number"
              min={0}
              value={form.beds}
              onChange={(e) => setForm({ ...form, beds: Number(e.target.value) })}
              className="w-full rounded-xl border border-[#E8E4DE] bg-[#FBF9F6] px-4 py-2.5 text-sm outline-none focus:border-[#D96B27] focus:bg-white tabular-nums"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#5C5751] mb-1.5">Bathrooms</label>
            <input
              type="number"
              min={0}
              value={form.baths}
              onChange={(e) => setForm({ ...form, baths: Number(e.target.value) })}
              className="w-full rounded-xl border border-[#E8E4DE] bg-[#FBF9F6] px-4 py-2.5 text-sm outline-none focus:border-[#D96B27] focus:bg-white tabular-nums"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#5C5751] mb-1.5">Carpet Area (sq ft)</label>
            <input
              type="number"
              min={0}
              value={form.sqft}
              onChange={(e) => setForm({ ...form, sqft: Number(e.target.value) })}
              className="w-full rounded-xl border border-[#E8E4DE] bg-[#FBF9F6] px-4 py-2.5 text-sm outline-none focus:border-[#D96B27] focus:bg-white tabular-nums"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#5C5751] mb-1.5">Year Built</label>
            <input
              type="number"
              min={1950}
              max={2035}
              value={form.yearBuilt}
              onChange={(e) => setForm({ ...form, yearBuilt: Number(e.target.value) })}
              className="w-full rounded-xl border border-[#E8E4DE] bg-[#FBF9F6] px-4 py-2.5 text-sm outline-none focus:border-[#D96B27] focus:bg-white tabular-nums"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#5C5751] mb-1.5">Architect / Studio</label>
            <input
              type="text"
              value={form.architect}
              onChange={(e) => setForm({ ...form, architect: e.target.value })}
              className="w-full rounded-xl border border-[#E8E4DE] bg-[#FBF9F6] px-4 py-2.5 text-sm outline-none focus:border-[#D96B27] focus:bg-white"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#5C5751] mb-1.5">Tag Badge</label>
            <input
              type="text"
              value={form.tag}
              onChange={(e) => setForm({ ...form, tag: e.target.value })}
              placeholder="e.g., Signature Villa"
              className="w-full rounded-xl border border-[#E8E4DE] bg-[#FBF9F6] px-4 py-2.5 text-sm outline-none focus:border-[#D96B27] focus:bg-white"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#5C5751] mb-1.5">RERA ID</label>
            <input
              type="text"
              value={form.reraId || ''}
              onChange={(e) => setForm({ ...form, reraId: e.target.value })}
              placeholder="e.g., P52000048192"
              className="w-full rounded-xl border border-[#E8E4DE] bg-[#FBF9F6] px-4 py-2.5 text-sm outline-none focus:border-[#D96B27] focus:bg-white"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#5C5751] mb-1.5">
            Architectural Description
          </label>
          <textarea
            rows={4}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="Describe natural light, material palette, views, and neighborhood..."
            className="w-full rounded-2xl border border-[#E8E4DE] bg-[#FBF9F6] px-4 py-3 text-sm leading-relaxed outline-none focus:border-[#D96B27] focus:bg-white"
          />
        </div>
      </section>

      {/* Section 3: Media & Uploads */}
      <section className="rounded-[28px] border border-[#E8E4DE] bg-white p-6 sm:p-7 space-y-6">
        <h2 className="text-[16px] font-bold text-[#141311] border-b border-[#E8E4DE] pb-4">
          Media, Floor Plans &amp; Brochure
        </h2>

        <FileUploadZone
          label="Property Gallery & Cover Image"
          hint="Upload high-resolution photos directly to Supabase Storage. Reorder or mark any image as Cover."
          folder="properties"
          accept="image/jpeg,image/png,image/webp"
          multiple
          mode="image"
          urls={form.gallery}
          onChange={(nextUrls) =>
            setForm((prev) => ({
              ...prev,
              gallery: nextUrls,
              image: prev.image && nextUrls.includes(prev.image) ? prev.image : nextUrls[0] || '',
            }))
          }
          primaryUrl={form.image}
          onSetPrimary={(url) => setForm((prev) => ({ ...prev, image: url }))}
        />

        <div className="border-t border-[#E8E4DE] pt-6">
          <FileUploadZone
            label="Floor Plans (Images or PDF)"
            hint="Attach architectural floor plans shown on the property detail page."
            folder="floor-plans"
            accept="image/jpeg,image/png,image/webp,application/pdf"
            multiple
            mode="mixed"
            urls={form.floorPlanUrls || []}
            onChange={(nextUrls) => setForm((prev) => ({ ...prev, floorPlanUrls: nextUrls }))}
          />
        </div>

        <div className="border-t border-[#E8E4DE] pt-6">
          <FileUploadZone
            label="Property Brochure (PDF)"
            hint="Upload a downloadable PDF brochure for buyers."
            folder="brochures"
            accept="application/pdf"
            multiple={false}
            mode="pdf"
            urls={form.brochureUrl ? [form.brochureUrl] : []}
            onChange={(nextUrls) =>
              setForm((prev) => ({ ...prev, brochureUrl: nextUrls[0] || null }))
            }
          />
        </div>
      </section>

      {/* Section 4: Room Dimensions */}
      <section className="rounded-[28px] border border-[#E8E4DE] bg-white p-6 sm:p-7 space-y-4">
        <div className="flex items-center justify-between border-b border-[#E8E4DE] pb-4">
          <h2 className="text-[16px] font-bold text-[#141311]">Floor Plan Dimensions</h2>
          <button
            type="button"
            onClick={addSpec}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#E8E4DE] px-3.5 py-1.5 text-xs font-semibold text-[#141311] hover:border-[#141311] cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Room
          </button>
        </div>

        {form.floorPlanSpecs.length === 0 ? (
          <p className="text-xs text-[#78736D]">No room rows added yet.</p>
        ) : (
          <div className="space-y-3">
            {form.floorPlanSpecs.map((spec, idx) => (
              <div key={idx} className="grid grid-cols-1 sm:grid-cols-[1fr_1fr_1.5fr_auto] gap-2.5 items-center">
                <input
                  type="text"
                  value={spec.level}
                  onChange={(e) => updateSpec(idx, 'level', e.target.value)}
                  placeholder="Level (e.g., Ground Level)"
                  className="rounded-xl border border-[#E8E4DE] bg-[#FBF9F6] px-3.5 py-2 text-sm outline-none focus:border-[#D96B27] focus:bg-white"
                />
                <input
                  type="text"
                  value={spec.dimensions}
                  onChange={(e) => updateSpec(idx, 'dimensions', e.target.value)}
                  placeholder="Dims (e.g., 38 × 25 ft)"
                  className="rounded-xl border border-[#E8E4DE] bg-[#FBF9F6] px-3.5 py-2 text-sm outline-none focus:border-[#D96B27] focus:bg-white"
                />
                <input
                  type="text"
                  value={spec.highlights}
                  onChange={(e) => updateSpec(idx, 'highlights', e.target.value)}
                  placeholder="Highlights (e.g., Living, Dining & Deck)"
                  className="rounded-xl border border-[#E8E4DE] bg-[#FBF9F6] px-3.5 py-2 text-sm outline-none focus:border-[#D96B27] focus:bg-white"
                />
                <button
                  type="button"
                  onClick={() => removeSpec(idx)}
                  aria-label="Remove room row"
                  className="rounded-xl border border-red-100 bg-red-50 p-2 text-red-600 hover:bg-red-100 justify-self-start sm:justify-self-auto cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Section 5: Location & Nearby Landmarks (2 Optional Options) */}
      <CrmLocationSection
        title={form.title}
        location={form.location}
        latitude={form.latitude}
        longitude={form.longitude}
        googleMapsUrl={form.googleMapsUrl}
        landmarks={form.nearbyLandmarks || []}
        onChange={(patch) => setForm((prev) => ({ ...prev, ...patch }))}
      />

      <ConfirmModal
        open={confirmDeleteOpen}
        title="Delete property listing?"
        description={`"${form.title || propertyId}" will be permanently removed from Supabase. Existing tracking links will no longer find it.`}
        confirmLabel="Delete Property"
        busy={deleting}
        onConfirm={handleDelete}
        onCancel={() => setConfirmDeleteOpen(false)}
      />
    </form>
  );
}
