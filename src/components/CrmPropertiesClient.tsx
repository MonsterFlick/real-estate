'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { ExternalLink, Pencil, Plus, RefreshCw, Trash2, X } from 'lucide-react';
import { PROPERTIES, type Property } from '../data/realEstateData';
import { CustomSelect } from './CustomSelect';

const EMPTY_PROP: Partial<Property> = {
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
  image: '/images/hero-villa.jpg',
  tag: 'Featured',
  description: '',
  architect: 'Kanso Studio',
  yearBuilt: 2026,
};

export function CrmPropertiesClient() {
  const [properties, setProperties] = useState<Property[]>(PROPERTIES);
  const [fromDb, setFromDb] = useState(false);
  const [loading, setLoading] = useState(true);
  const [modalMode, setModalMode] = useState<'create' | 'edit' | null>(null);
  const [form, setForm] = useState<Partial<Property>>(EMPTY_PROP);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadProperties = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/crm/properties', { cache: 'no-store' });
      const data = await res.json();
      if (Array.isArray(data.properties)) {
        setProperties(data.properties);
      }
      setFromDb(Boolean(data.fromDb));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadProperties();
  }, [loadProperties]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const res = await fetch('/api/crm/properties', {
        method: modalMode === 'create' ? 'POST' : 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Failed to save property.');
      } else {
        setModalMode(null);
        void loadProperties();
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this property listing?')) return;
    const res = await fetch(`/api/crm/properties?id=${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    if (res.ok) {
      void loadProperties();
    } else {
      const data = await res.json();
      window.alert(data.error || 'Could not delete property.');
    }
  };

  return (
    <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-10 py-8 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="text-[11.5px] font-semibold uppercase tracking-[0.14em] text-[#D96B27]">
            Inventory
          </span>
          <h1 className="text-[28px] sm:text-[34px] font-bold tracking-[-0.025em] mt-1">
            Properties ({properties.length})
          </h1>
          {!fromDb && (
            <p className="text-[12.5px] text-[#78736D] mt-1">
              Showing seeded defaults — run the updated <code>supabase/schema.sql</code> to persist edits &amp; new listings in Supabase.
            </p>
          )}
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => void loadProperties()}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#E8E4DE] bg-white px-4 py-2 text-[13px] font-medium cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>

          <button
            type="button"
            onClick={() => {
              setForm(EMPTY_PROP);
              setError(null);
              setModalMode('create');
            }}
            className="inline-flex items-center gap-2 rounded-full bg-[#D96B27] hover:bg-[#C25A1A] text-white px-5 py-2 text-[13.5px] font-semibold cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Add Property
          </button>
        </div>
      </div>

      {/* Even-Height Properties Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {properties.map((prop) => (
          <div
            key={prop.id}
            className="h-full rounded-[26px] border border-[#E8E4DE] bg-white overflow-hidden flex flex-col"
          >
            <div className="relative aspect-[16/10] bg-[#141311]">
              <img src={prop.image} alt={prop.title} className="w-full h-full object-cover" />
              <span className="absolute top-3 left-3 bg-[#141311]/85 text-white text-[11px] font-semibold px-3 py-1 rounded-full">
                {prop.category} · {prop.type}
              </span>
              <span className="absolute bottom-3 left-3 text-white text-[20px] font-bold tabular-nums">
                {prop.price}
              </span>
            </div>

            <div className="p-5 flex-1 flex flex-col">
              <h3 title={prop.title} className="text-[18px] font-bold text-[#141311] truncate">
                {prop.title}
              </h3>
              <p className="text-[13px] text-[#78736D] mt-0.5 truncate">
                {prop.location} · {prop.sqft.toLocaleString('en-IN')} sq. ft.
              </p>

              <div className="mt-auto pt-5 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setForm(prop);
                    setError(null);
                    setModalMode('edit');
                  }}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-full bg-[#141311] hover:bg-[#D96B27] text-white text-[13px] font-semibold py-2.5 transition-colors cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  Edit
                </button>
                <Link
                  href={`/properties/${prop.id}`}
                  target="_blank"
                  aria-label={`View ${prop.title}`}
                  className="inline-flex items-center justify-center rounded-full border border-[#E8E4DE] hover:border-[#141311] px-3.5 py-2.5"
                >
                  <ExternalLink className="w-4 h-4" />
                </Link>
                <button
                  type="button"
                  onClick={() => void handleDelete(prop.id)}
                  aria-label={`Delete ${prop.title}`}
                  className="inline-flex items-center justify-center rounded-full border border-red-100 bg-red-50 hover:bg-red-100 text-red-700 px-3.5 py-2.5 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Add / Edit Property Modal */}
      {modalMode && (
        <div
          onClick={() => setModalMode(null)}
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <form
            onSubmit={handleSave}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl rounded-[28px] bg-white p-6 sm:p-8 shadow-2xl border border-[#E8E4DE] space-y-4 max-h-[92vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-[20px] font-bold">
                {modalMode === 'create' ? 'Add New Property' : 'Edit Property'}
              </h2>
              <button
                type="button"
                onClick={() => setModalMode(null)}
                className="w-9 h-9 rounded-full bg-[#F7F5F2] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-[12px] font-semibold mb-1">Title *</label>
                <input
                  type="text"
                  required
                  value={form.title || ''}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  className="w-full rounded-full border border-[#E8E4DE] bg-[#F7F5F2] px-4 py-2 text-[14px]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[12px] font-semibold mb-1">Price Label *</label>
                  <input
                    type="text"
                    required
                    value={form.price || ''}
                    onChange={(e) => setForm({ ...form, price: e.target.value })}
                    className="w-full rounded-full border border-[#E8E4DE] bg-[#F7F5F2] px-4 py-2 text-[14px]"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-semibold mb-1">Configuration</label>
                  <input
                    type="text"
                    value={form.configuration || ''}
                    onChange={(e) => setForm({ ...form, configuration: e.target.value })}
                    className="w-full rounded-full border border-[#E8E4DE] bg-[#F7F5F2] px-4 py-2 text-[14px]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[12px] font-semibold mb-1">Category</label>
                  <CustomSelect
                    ariaLabel="Category"
                    value={form.category || 'Buy'}
                    onChange={(val) => setForm({ ...form, category: val as Property['category'] })}
                    options={[
                      { value: 'Buy', label: 'Buy' },
                      { value: 'Rent', label: 'Rent' },
                      { value: 'Sell', label: 'Sell' },
                    ]}
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-semibold mb-1">Type</label>
                  <CustomSelect
                    ariaLabel="Property type"
                    value={form.type || 'Villa'}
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

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[12px] font-semibold mb-1">Location</label>
                  <input
                    type="text"
                    value={form.location || ''}
                    onChange={(e) => setForm({ ...form, location: e.target.value })}
                    className="w-full rounded-full border border-[#E8E4DE] bg-[#F7F5F2] px-4 py-2 text-[14px]"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-semibold mb-1">Carpet Area (sq ft)</label>
                  <input
                    type="number"
                    value={form.sqft || 0}
                    onChange={(e) => setForm({ ...form, sqft: Number(e.target.value) })}
                    className="w-full rounded-full border border-[#E8E4DE] bg-[#F7F5F2] px-4 py-2 text-[14px]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[12px] font-semibold mb-1">Cover Image URL</label>
                <input
                  type="text"
                  value={form.image || ''}
                  onChange={(e) => setForm({ ...form, image: e.target.value })}
                  className="w-full rounded-full border border-[#E8E4DE] bg-[#F7F5F2] px-4 py-2 text-[14px]"
                />
              </div>

              <div>
                <label className="block text-[12px] font-semibold mb-1">Description</label>
                <textarea
                  rows={3}
                  value={form.description || ''}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full rounded-[18px] border border-[#E8E4DE] bg-[#F7F5F2] px-4 py-2.5 text-[13.5px]"
                />
              </div>
            </div>

            {error && <p className="text-[13px] font-medium text-red-600">{error}</p>}

            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setModalMode(null)}
                className="rounded-full border border-[#E8E4DE] px-5 py-2.5 text-[13.5px] font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-full bg-[#D96B27] hover:bg-[#C25A1A] text-white px-6 py-2.5 text-[13.5px] font-semibold cursor-pointer disabled:opacity-60"
              >
                {saving ? 'Saving...' : modalMode === 'create' ? 'Create Property' : 'Save Changes'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
