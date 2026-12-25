'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { ExternalLink, Pencil, Plus, RefreshCw, Star, Trash2 } from 'lucide-react';
import { PROPERTIES, type Property } from '../data/realEstateData';
import ConfirmModal from './ConfirmModal';
import { useToast } from './ToastProvider';

export function CrmPropertiesClient() {
  const toast = useToast();
  const [properties, setProperties] = useState<Property[]>(PROPERTIES);
  const [fromDb, setFromDb] = useState(false);
  const [loading, setLoading] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState<Property | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadProperties = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/crm/properties?includeDrafts=1', { cache: 'no-store' });
      const data = await res.json();
      if (Array.isArray(data.properties)) {
        setProperties(data.properties);
      }
      setFromDb(Boolean(data.fromDb));
    } catch {
      toast.error('Could not load properties.');
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    void loadProperties();
  }, [loadProperties]);

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/crm/properties?id=${encodeURIComponent(deleteTarget.id)}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (res.ok) {
        toast.success(`Deleted "${deleteTarget.title}".`);
        setDeleteTarget(null);
        void loadProperties();
      } else {
        toast.error(data.error || 'Could not delete property.');
      }
    } catch {
      toast.error('Network error while deleting property.');
    } finally {
      setDeleting(false);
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
              Showing seeded defaults — run the updated <code>supabase/schema.sql</code> to persist uploads &amp; edits in Supabase.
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

          <Link
            href="/crm/properties/new"
            className="inline-flex items-center gap-2 rounded-full bg-[#D96B27] hover:bg-[#C25A1A] text-white px-5 py-2 text-[13.5px] font-semibold"
          >
            <Plus className="w-4 h-4" />
            Add Property
          </Link>
        </div>
      </div>

      {/* Even-Height Properties Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {properties.map((prop) => {
          const status = prop.listingStatus || 'available';
          const statusBadge =
            status === 'sold'
              ? 'bg-red-600/90 text-white'
              : status === 'draft'
                ? 'bg-amber-500/90 text-white'
                : 'bg-emerald-600/90 text-white';

          return (
            <div
              key={prop.id}
              className="h-full min-w-0 rounded-[26px] border border-[#E8E4DE] bg-white overflow-hidden flex flex-col"
            >
              <div className="relative shrink-0 aspect-[16/10] w-full bg-[#141311] overflow-hidden">
                <img src={prop.image} alt={prop.title} className="w-full h-full object-cover" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-transparent to-transparent" />
                <span className="absolute top-3 left-3 bg-[#141311]/85 text-white text-[11px] font-semibold px-3 py-1 rounded-full">
                  {prop.category} · {prop.type}
                </span>
                <div className="absolute top-3 right-3 flex items-center gap-1.5">
                  {prop.isFeatured && (
                    <span className="inline-flex items-center gap-1 bg-[#141311]/85 text-white text-[10.5px] font-semibold px-2.5 py-1 rounded-full">
                      <Star className="w-3 h-3 fill-[#E88446] text-[#E88446]" />
                      Featured
                    </span>
                  )}
                  <span className={`text-[10.5px] font-semibold px-2.5 py-1 rounded-full capitalize ${statusBadge}`}>
                    {status}
                  </span>
                </div>
                <span className="absolute bottom-3 left-3 text-white text-[20px] font-bold tabular-nums">
                  {prop.price}
                </span>
              </div>

              <div className="p-5 flex-1 min-w-0 overflow-hidden flex flex-col">
                <h3 title={prop.title} className="text-[18px] font-bold text-[#141311] truncate whitespace-nowrap">
                  {prop.title}
                </h3>
                <p className="text-[13px] text-[#78736D] mt-0.5 truncate">
                  {prop.location} · {prop.sqft.toLocaleString('en-IN')} sq. ft.
                </p>

                <div className="mt-auto pt-5 flex items-center gap-2">
                  <Link
                    href={`/crm/properties/${prop.id}`}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-full bg-[#141311] hover:bg-[#D96B27] text-white text-[13px] font-semibold py-2.5 transition-colors"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    Edit
                  </Link>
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
                    onClick={() => setDeleteTarget(prop)}
                    aria-label={`Delete ${prop.title}`}
                    className="inline-flex items-center justify-center rounded-full border border-red-100 bg-red-50 hover:bg-red-100 text-red-700 px-3.5 py-2.5 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete property listing?"
        description={`"${deleteTarget?.title || ''}" will be permanently removed from your inventory.`}
        confirmLabel="Delete Property"
        busy={deleting}
        onConfirm={() => void confirmDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
