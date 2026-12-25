'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Phone,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { PROPERTIES, type Property } from '../data/realEstateData';
import { LEAD_STATUS_OPTIONS, type LeadStatus } from '../lib/scoring';
import { CustomSelect } from './CustomSelect';
import { WhatsAppIcon } from './WhatsAppIcon';
import { useToast } from './ToastProvider';
import { getSupabaseBrowser } from '../lib/supabaseBrowser';

interface ShareRecord {
  id: string;
  property_id: string;
}

interface EventRecord {
  id: string;
  property_id: string;
  metadata: Record<string, unknown>;
}

interface LeadRecord {
  id: string;
  phone: string;
  name: string | null;
  email?: string | null;
  status?: LeadStatus;
  last_active_at: string;
  created_at: string;
  shares: ShareRecord[];
  events: EventRecord[];
}

const COUNTRY_CODES = ['+91', '+971', '+1', '+44', '+65'];
const PAGE_SIZE = 20;

export function CrmLeadsListClient() {
  const toast = useToast();
  const [leads, setLeads] = useState<LeadRecord[]>([]);
  const [properties, setProperties] = useState<Property[]>(PROPERTIES);
  const [loading, setLoading] = useState(true);
  const [nowMs, setNowMs] = useState(0);

  // Filters & pagination
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | LeadStatus>('all');
  const [dateFilter, setDateFilter] = useState<'all' | 'today' | '7d' | '30d'>('all');
  const [propertyFilter, setPropertyFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'recent' | 'newest' | 'name'>('recent');
  const [page, setPage] = useState(1);

  // Add Client Modal
  const [addOpen, setAddOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newCode, setNewCode] = useState('+91');
  const [newPhone, setNewPhone] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newNotes, setNewNotes] = useState('');
  const [addError, setAddError] = useState<string | null>(null);
  const [existingLeadId, setExistingLeadId] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);

  const loadData = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const [leadsRes, propsRes] = await Promise.all([
        fetch('/api/crm/leads', { cache: 'no-store' }),
        fetch('/api/crm/properties', { cache: 'no-store' }),
      ]);
      const leadsData = await leadsRes.json();
      const propsData = await propsRes.json();
      setLeads(leadsData.leads || []);
      if (Array.isArray(propsData.properties) && propsData.properties.length > 0) {
        setProperties(propsData.properties);
      }
      setNowMs(Date.now());
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData(false);
    const onFocus = () => void loadData(true);
    window.addEventListener('focus', onFocus);

    const supabase = getSupabaseBrowser();
    const channel = supabase
      ? supabase
          .channel('crm-leads-live')
          .on('postgres_changes', { event: '*', schema: 'public', table: 'leads' }, () => {
            void loadData(true);
          })
          .on('postgres_changes', { event: '*', schema: 'public', table: 'property_shares' }, () => {
            void loadData(true);
          })
          .on('postgres_changes', { event: '*', schema: 'public', table: 'tracking_events' }, () => {
            void loadData(true);
          })
          .subscribe()
      : null;

    return () => {
      window.removeEventListener('focus', onFocus);
      if (supabase && channel) {
        void supabase.removeChannel(channel);
      }
    };
  }, [loadData]);

  // Reset to page 1 when filters change
  useEffect(() => {
    setPage(1);
  }, [searchQuery, statusFilter, dateFilter, propertyFilter, sortBy]);

  const filteredLeads = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const list = leads.filter((lead) => {
      const leadStatus = (lead.status || 'new') as LeadStatus;
      if (statusFilter !== 'all' && leadStatus !== statusFilter) return false;

      const activeMs = new Date(lead.last_active_at).getTime();
      if (dateFilter === 'today' && nowMs > 0) {
        const start = new Date(nowMs);
        start.setHours(0, 0, 0, 0);
        if (activeMs < start.getTime()) return false;
      } else if (dateFilter === '7d' && nowMs > 0 && nowMs - activeMs > 7 * 86400000) {
        return false;
      } else if (dateFilter === '30d' && nowMs > 0 && nowMs - activeMs > 30 * 86400000) {
        return false;
      }

      if (propertyFilter !== 'all') {
        const touchedProp =
          lead.shares.some((s) => s.property_id === propertyFilter) ||
          lead.events.some(
            (ev) =>
              ev.property_id === propertyFilter ||
              ev.metadata?.targetPropertyId === propertyFilter,
          );
        if (!touchedProp) return false;
      }

      if (q) {
        const haystack = `${lead.name || ''} ${lead.phone} ${lead.email || ''}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }

      return true;
    });

    return list.sort((a, b) => {
      if (sortBy === 'name') {
        return (a.name || a.phone).localeCompare(b.name || b.phone);
      }
      if (sortBy === 'newest') {
        return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
      }
      return new Date(b.last_active_at).getTime() - new Date(a.last_active_at).getTime();
    });
  }, [leads, searchQuery, statusFilter, dateFilter, propertyFilter, sortBy, nowMs]);

  const totalPages = Math.max(1, Math.ceil(filteredLeads.length / PAGE_SIZE));
  const pagedLeads = filteredLeads.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const handleAddClient = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdding(true);
    setAddError(null);
    setExistingLeadId(null);
    try {
      const res = await fetch('/api/crm/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newName,
          countryCode: newCode,
          phone: newPhone,
          email: newEmail,
          notes: newNotes,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAddError(data.error || 'Could not add client.');
        if (res.status === 409 && data.existingId) {
          setExistingLeadId(String(data.existingId));
        }
        toast.error(data.error || 'Could not add client.');
      } else {
        setAddOpen(false);
        setNewName('');
        setNewPhone('');
        setNewEmail('');
        setNewNotes('');
        toast.success('Client created.');
        void loadData(true);
      }
    } catch {
      setAddError('Network error.');
      toast.error('Network error while adding client.');
    } finally {
      setAdding(false);
    }
  };

  const handleExportCsv = () => {
    const escapeCell = (val: unknown) => {
      const str = String(val ?? '');
      return `"${str.replace(/"/g, '""')}"`;
    };
    const headers = ['Name', 'Phone', 'Email', 'Status', 'Properties', 'Events', 'Last Active', 'Created'];
    const rows = filteredLeads.map((lead) => [
      lead.name || 'Unnamed Client',
      lead.phone,
      lead.email || '',
      getStatusMeta(lead.status).label,
      getInterestedPropertyTitles(lead).join('; '),
      lead.events.length,
      new Date(lead.last_active_at).toISOString(),
      new Date(lead.created_at).toISOString(),
    ]);
    const csv = [headers, ...rows].map((r) => r.map(escapeCell).join(',')).join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `kanso-leads-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    toast.success(`Exported ${filteredLeads.length} leads to CSV.`);
  };

  const getStatusMeta = (status?: string) =>
    LEAD_STATUS_OPTIONS.find((opt) => opt.value === status) || LEAD_STATUS_OPTIONS[0];

  const getInterestedPropertyTitles = (lead: LeadRecord): string[] => {
    const ids = new Set<string>();
    for (const s of lead.shares) ids.add(s.property_id);
    for (const ev of lead.events) {
      if (typeof ev.metadata?.targetPropertyId === 'string') {
        ids.add(ev.metadata.targetPropertyId);
      } else if (ev.property_id) {
        ids.add(ev.property_id);
      }
    }
    return Array.from(ids).map(
      (id) => properties.find((p) => p.id === id)?.title || id,
    );
  };

  return (
    <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-10 py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="text-[11.5px] font-semibold uppercase tracking-[0.14em] text-[#D96B27]">
            Client Directory
          </span>
          <h1 className="text-[28px] sm:text-[34px] font-bold tracking-[-0.025em] mt-1">
            Leads ({filteredLeads.length})
          </h1>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={filteredLeads.length === 0}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#E8E4DE] bg-white hover:border-[#141311] px-4 py-2 text-[13px] font-medium cursor-pointer disabled:opacity-45"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </button>

          <button
            type="button"
            onClick={() => void loadData(false)}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#E8E4DE] bg-white hover:border-[#141311] px-4 py-2 text-[13px] font-medium cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>

          <button
            type="button"
            onClick={() => {
              setAddError(null);
              setExistingLeadId(null);
              setAddOpen(true);
            }}
            className="inline-flex items-center gap-2 rounded-full bg-[#D96B27] hover:bg-[#C25A1A] text-white px-5 py-2 text-[13.5px] font-semibold cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Add Client
          </button>
        </div>
      </div>

      {/* Filters & Search Bar */}
      <div className="rounded-[24px] border border-[#E8E4DE] bg-white p-4 space-y-3">
        <div className="relative">
          <Search className="w-4 h-4 text-[#78736D] absolute left-4 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by full name, phone, or email..."
            className="w-full rounded-full bg-[#F7F5F2] pl-10 pr-4 py-2.5 text-[14px] focus:outline-none focus:ring-2 focus:ring-[#141311]/10"
          />
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
          <CustomSelect
            ariaLabel="Status filter"
            value={statusFilter}
            onChange={(val) => setStatusFilter(val as typeof statusFilter)}
            options={[
              { value: 'all', label: 'All Statuses' },
              ...LEAD_STATUS_OPTIONS.map((o) => ({ value: o.value, label: o.label })),
            ]}
          />

          <CustomSelect
            ariaLabel="Date filter"
            value={dateFilter}
            onChange={(val) => setDateFilter(val as typeof dateFilter)}
            options={[
              { value: 'all', label: 'All Dates' },
              { value: 'today', label: 'Active Today' },
              { value: '7d', label: 'Last 7 Days' },
              { value: '30d', label: 'Last 30 Days' },
            ]}
          />

          <CustomSelect
            ariaLabel="Property filter"
            value={propertyFilter}
            onChange={setPropertyFilter}
            options={[
              { value: 'all', label: 'All Properties' },
              ...properties.map((p) => ({ value: p.id, label: p.title })),
            ]}
          />

          <CustomSelect
            ariaLabel="Sort leads"
            value={sortBy}
            menuAlign="right"
            onChange={(val) => setSortBy(val as typeof sortBy)}
            options={[
              { value: 'recent', label: 'Sort: Recent Activity' },
              { value: 'newest', label: 'Sort: Newest Added' },
              { value: 'name', label: 'Sort: Name (A–Z)' },
            ]}
          />
        </div>
      </div>

      {/* Stacked Rectangular Lead Rows (Click card to open /crm/leads/[id]) */}
      {pagedLeads.length === 0 ? (
        <div className="rounded-[26px] border border-[#E8E4DE] bg-white p-12 text-center">
          <Sparkles className="w-7 h-7 text-[#D96B27] mx-auto mb-3" />
          <p className="font-semibold text-[16px]">No clients found</p>
          <p className="text-[13.5px] text-[#78736D] mt-1">
            Click <strong>Add Client</strong> or submit an inquiry on any property page.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {pagedLeads.map((lead) => {
            const statusMeta = getStatusMeta(lead.status);
            const interestedProps = getInterestedPropertyTitles(lead);
            const waNumber = lead.phone.replace(/[^\d]/g, '');

            return (
              <div
                key={lead.id}
                className="group relative rounded-[20px] border border-[#E8E4DE] bg-white hover:border-[#141311]/35 hover:shadow-[0_12px_30px_-16px_rgba(20,19,17,0.14)] transition-all"
              >
                <div className="p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                  {/* Clickable Lead Info */}
                  <Link
                    href={`/crm/leads/${lead.id}`}
                    className="flex-1 min-w-0 grid grid-cols-1 md:grid-cols-12 gap-3 md:gap-4 items-center"
                  >
                    {/* Name & Phone */}
                    <div className="md:col-span-4 min-w-0">
                      <div className="flex items-center gap-2.5 flex-wrap">
                        <span className="font-bold text-[16px] text-[#141311] group-hover:text-[#D96B27] transition-colors truncate">
                          {lead.name || 'Unnamed Client'}
                        </span>
                        <span
                          className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full border shrink-0 ${statusMeta.color}`}
                        >
                          {statusMeta.label}
                        </span>
                      </div>
                      <div className="text-[13px] text-[#78736D] tabular-nums mt-0.5">
                        {lead.phone}
                      </div>
                    </div>

                    {/* Interested / Shared Properties */}
                    <div className="md:col-span-5 min-w-0">
                      {interestedProps.length === 0 ? (
                        <span className="text-[12.5px] text-[#A09A92]">No properties shared yet</span>
                      ) : (
                        <div className="flex items-center gap-1.5 flex-wrap">
                          {interestedProps.slice(0, 2).map((title) => (
                            <span
                              key={title}
                              className="text-[12px] font-medium bg-[#F7F5F2] text-[#141311] px-3 py-1 rounded-full truncate max-w-[200px]"
                            >
                              {title}
                            </span>
                          ))}
                          {interestedProps.length > 2 && (
                            <span className="text-[11.5px] font-semibold text-[#78736D]">
                              +{interestedProps.length - 2} more
                            </span>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Last Active */}
                    <div className="md:col-span-3 text-[12px] text-[#78736D] tabular-nums md:text-right">
                      {new Date(lead.last_active_at).toLocaleDateString()} ·{' '}
                      {lead.events.length} events
                    </div>
                  </Link>

                  {/* Quick Call & WhatsApp Buttons */}
                  <div className="flex items-center gap-2 shrink-0">
                    <a
                      href={`tel:${lead.phone}`}
                      aria-label={`Call ${lead.name || lead.phone}`}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#E8E4DE] bg-[#FBF9F6] hover:border-[#141311] px-3.5 py-2 text-[12.5px] font-semibold text-[#141311] transition-colors"
                    >
                      <Phone className="w-3.5 h-3.5" />
                      Call
                    </a>

                    <a
                      href={`https://wa.me/${waNumber}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Open WhatsApp for ${lead.name || lead.phone}`}
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#141311] hover:bg-[#26231F] px-3.5 py-2 text-[12.5px] font-semibold text-white transition-colors"
                    >
                      <WhatsAppIcon className="w-3.5 h-3.5 text-[#25D366]" />
                      WhatsApp
                    </a>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Pagination Bar */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between pt-2">
          <span className="text-[13px] text-[#78736D] tabular-nums">
            Page {page} of {totalPages} ({filteredLeads.length} clients)
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="inline-flex items-center gap-1 rounded-full border border-[#E8E4DE] bg-white px-4 py-2 text-[13px] font-medium disabled:opacity-40 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
              Prev
            </button>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="inline-flex items-center gap-1 rounded-full border border-[#E8E4DE] bg-white px-4 py-2 text-[13px] font-medium disabled:opacity-40 cursor-pointer"
            >
              Next
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Add Client Modal */}
      {addOpen && (
        <div
          onClick={() => setAddOpen(false)}
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-[28px] bg-white p-6 sm:p-8 shadow-2xl border border-[#E8E4DE]"
          >
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-[20px] font-bold">Add New Client</h2>
              <button
                type="button"
                onClick={() => setAddOpen(false)}
                className="w-9 h-9 rounded-full bg-[#F7F5F2] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddClient} className="space-y-4">
              <div>
                <label className="block text-[12px] font-semibold mb-1">Full Name</label>
                <input
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="e.g. Rohan Sharma"
                  className="w-full rounded-full border border-[#E8E4DE] bg-[#F7F5F2] px-4 py-2.5 text-[14px]"
                />
              </div>

              <div>
                <label className="block text-[12px] font-semibold mb-1">Mobile / WhatsApp *</label>
                <div className="flex gap-2">
                  <CustomSelect
                    ariaLabel="Country code"
                    value={newCode}
                    onChange={setNewCode}
                    className="w-24 shrink-0"
                    options={COUNTRY_CODES.map((c) => ({ value: c, label: c }))}
                  />
                  <input
                    type="tel"
                    required
                    value={newPhone}
                    onChange={(e) => setNewPhone(e.target.value)}
                    placeholder="9876543210"
                    className="flex-1 min-w-0 rounded-full border border-[#E8E4DE] bg-[#F7F5F2] px-4 py-2.5 text-[14px] tabular-nums"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[12px] font-semibold mb-1">Email (optional)</label>
                <input
                  type="email"
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  placeholder="client@email.com"
                  className="w-full rounded-full border border-[#E8E4DE] bg-[#F7F5F2] px-4 py-2.5 text-[14px]"
                />
              </div>

              <div>
                <label className="block text-[12px] font-semibold mb-1">Notes (optional)</label>
                <input
                  type="text"
                  value={newNotes}
                  onChange={(e) => setNewNotes(e.target.value)}
                  placeholder="Budget, preferred location..."
                  className="w-full rounded-full border border-[#E8E4DE] bg-[#F7F5F2] px-4 py-2.5 text-[14px]"
                />
              </div>

              {addError && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-[12.5px] font-medium text-red-700 space-y-1.5">
                  <p>{addError}</p>
                  {existingLeadId && (
                    <Link
                      href={`/crm/leads/${existingLeadId}`}
                      onClick={() => setAddOpen(false)}
                      className="inline-flex items-center gap-1 font-semibold text-[#D96B27] underline"
                    >
                      Open existing client &rarr;
                    </Link>
                  )}
                </div>
              )}

              <button
                type="submit"
                disabled={adding}
                className="w-full py-3 rounded-full bg-[#D96B27] hover:bg-[#C25A1A] text-white font-semibold text-[14px] cursor-pointer disabled:opacity-60"
              >
                {adding ? 'Adding...' : 'Create Client'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
