'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Building2,
  Check,
  Copy,
  ExternalLink,
  Pencil,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  Share2,
  ShieldAlert,
  Sparkles,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { AGENTS, PROPERTIES, type Property } from '../data/realEstateData';
import { LEAD_STATUS_OPTIONS, type LeadStatus } from '../lib/scoring';
import { CustomSelect } from './CustomSelect';
import { WhatsAppIcon } from './WhatsAppIcon';

interface ShareRecord {
  id: string;
  token: string;
  property_id: string;
  agent_id: string;
  expires_at: string;
  revoked_at: string | null;
  open_count: number;
  first_opened_at: string | null;
  created_at: string;
}

interface SessionRecord {
  id: string;
  share_id: string;
  fingerprint_id: string | null;
  is_returning: boolean;
  started_at: string;
  last_seen_at: string;
}

interface EventRecord {
  id: string;
  share_id: string | null;
  property_id: string;
  event_type: string;
  metadata: Record<string, unknown>;
  score_delta: number;
  created_at: string;
}

interface LeadRecord {
  id: string;
  phone: string;
  name: string | null;
  email?: string | null;
  status?: LeadStatus;
  source?: string;
  notes?: string | null;
  interest_score: number;
  last_active_at: string;
  created_at: string;
  shares: ShareRecord[];
  sessions: SessionRecord[];
  events: EventRecord[];
}

const EVENT_LABELS: Record<string, string> = {
  property_opened: 'Opened property page',
  returning_visit: 'Returned to property (repeat visit)',
  time_spent: 'Spent active time viewing',
  gallery_interaction: 'Browsed photo gallery',
  floor_plan_viewed: 'Inspected floor plan levels',
  brochure_downloaded: 'Downloaded architectural brochure',
  emi_calculator_used: 'Used EMI financing calculator',
  property_favorited: 'Saved residence to favourites',
  property_compared: 'Compared with another residence',
  similar_property_viewed: 'Clicked similar residence',
  whatsapp_contact_clicked: 'Clicked WhatsApp advisor contact',
  site_visit_requested: 'Booked private site visit',
  inquiry_submitted: 'Submitted property inquiry',
};

const COUNTRY_CODES = ['+91', '+971', '+1', '+44', '+65'];

function splitPhone(fullPhone: string): { code: string; number: string } {
  const matched = COUNTRY_CODES.find((c) => fullPhone.startsWith(c));
  if (matched) {
    return { code: matched, number: fullPhone.slice(matched.length).trim() };
  }
  return { code: '+91', number: fullPhone.replace(/^\+/, '') };
}

export function CrmDashboardClient() {
  const [activeTab, setActiveTab] = useState<'leads' | 'properties'>('leads');
  const [configured, setConfigured] = useState(true);
  const [loading, setLoading] = useState(true);
  const [leads, setLeads] = useState<LeadRecord[]>([]);
  const [selectedLeadId, setSelectedLeadId] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState(0);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | LeadStatus>('all');
  const [dateFilter, setDateFilter] = useState<'all' | 'today' | '7d' | '30d'>('all');

  // Editable properties list (local session preview; can be persisted in Supabase table)
  const [managedProperties, setManagedProperties] = useState<Property[]>(PROPERTIES);
  const [editingProperty, setEditingProperty] = useState<Property | null>(null);

  // Lead edit state
  const [editName, setEditName] = useState('');
  const [editCountryCode, setEditCountryCode] = useState('+91');
  const [editPhone, setEditPhone] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editNotes, setEditNotes] = useState('');
  const [savingLead, setSavingLead] = useState(false);
  const [saveNotice, setSaveNotice] = useState<string | null>(null);

  // Share Modal state
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [countryCode, setCountryCode] = useState('+91');
  const [phone, setPhone] = useState('');
  const [leadName, setLeadName] = useState('');
  const [propertyId, setPropertyId] = useState(PROPERTIES[0].id);
  const [agentId, setAgentId] = useState(AGENTS[0].id);
  const [expiryDays, setExpiryDays] = useState(30);
  const [submitting, setSubmitting] = useState(false);
  const [shareError, setShareError] = useState<string | null>(null);
  const [generatedShare, setGeneratedShare] = useState<{
    trackingUrl: string;
    whatsappUrl: string;
    message: string;
    propertyId: string;
  } | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const loadLeads = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const res = await fetch('/api/crm/leads', { cache: 'no-store' });
      const data = await res.json();
      setConfigured(data.configured !== false);
      const nextLeads: LeadRecord[] = data.leads || [];
      setLeads(nextLeads);
      setNowMs(Date.now());
      setSelectedLeadId((prev) => prev || nextLeads[0]?.id || null);
    } catch {
      // ignore transient network errors
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  // Initial load + Smart adaptive sync (refetch on tab focus + 15s when visible)
  useEffect(() => {
    void loadLeads(false);
    const interval = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void loadLeads(true);
      }
    }, 15000);
    const handleFocus = () => void loadLeads(true);
    window.addEventListener('focus', handleFocus);
    document.addEventListener('visibilitychange', handleFocus);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener('focus', handleFocus);
      document.removeEventListener('visibilitychange', handleFocus);
    };
  }, [loadLeads]);

  const filteredLeads = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return leads.filter((lead) => {
      const leadStatus = (lead.status || 'new') as LeadStatus;
      if (statusFilter !== 'all' && leadStatus !== statusFilter) return false;

      const activeMs = new Date(lead.last_active_at).getTime();
      if (dateFilter === 'today' && nowMs > 0) {
        const startOfToday = new Date(nowMs);
        startOfToday.setHours(0, 0, 0, 0);
        if (activeMs < startOfToday.getTime()) return false;
      } else if (dateFilter === '7d' && nowMs > 0 && nowMs - activeMs > 7 * 24 * 60 * 60 * 1000) {
        return false;
      } else if (dateFilter === '30d' && nowMs > 0 && nowMs - activeMs > 30 * 24 * 60 * 60 * 1000) {
        return false;
      }

      if (q) {
        const haystack = `${lead.name || ''} ${lead.phone} ${lead.email || ''}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }

      return true;
    });
  }, [leads, searchQuery, statusFilter, dateFilter, nowMs]);

  const selectedLead =
    filteredLeads.find((l) => l.id === selectedLeadId) ||
    leads.find((l) => l.id === selectedLeadId) ||
    filteredLeads[0] ||
    null;

  // Sync edit fields when switching selected lead
  useEffect(() => {
    if (selectedLead) {
      const split = splitPhone(selectedLead.phone);
      setEditName(selectedLead.name || '');
      setEditCountryCode(split.code);
      setEditPhone(split.number);
      setEditEmail(selectedLead.email || '');
      setEditNotes(selectedLead.notes || '');
      setSaveNotice(null);
    }
  }, [selectedLead?.id]);

  const openShareModal = (opts?: {
    lead?: LeadRecord;
    preselectedPropertyId?: string;
  }) => {
    setGeneratedShare(null);
    setShareError(null);
    if (opts?.lead) {
      const split = splitPhone(opts.lead.phone);
      setCountryCode(split.code);
      setPhone(split.number);
      setLeadName(opts.lead.name || '');
    } else {
      setCountryCode('+91');
      setPhone('');
      setLeadName('');
    }
    if (opts?.preselectedPropertyId) {
      setPropertyId(opts.preselectedPropertyId);
    }
    setShareModalOpen(true);
  };

  const handleCreateShare = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setShareError(null);
    try {
      const res = await fetch('/api/shares', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          countryCode,
          phone,
          name: leadName || undefined,
          propertyId,
          agentId,
          expiryDays,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setShareError(data.error || 'Failed to generate tracking link.');
      } else {
        setGeneratedShare({
          trackingUrl: data.trackingUrl,
          whatsappUrl: data.whatsappUrl,
          message: data.message,
          propertyId,
        });
        setSelectedLeadId(data.leadId);
        void loadLeads(true);
      }
    } catch {
      setShareError('Network error creating share.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleShareAction = async (shareId: string, action: 'revoke' | 'extend') => {
    await fetch('/api/shares', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ shareId, action, days: 30 }),
    });
    void loadLeads(true);
  };

  const handleUpdateLead = async (patch: {
    status?: LeadStatus;
    name?: string;
    phone?: string;
    countryCode?: string;
    email?: string;
    notes?: string;
  }) => {
    if (!selectedLead) return;
    setSavingLead(true);
    setSaveNotice(null);
    try {
      const res = await fetch('/api/crm/leads', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ leadId: selectedLead.id, ...patch }),
      });
      const data = await res.json();
      if (!res.ok) {
        setSaveNotice(data.error || 'Failed to save.');
      } else {
        setSaveNotice('Saved');
        setTimeout(() => setSaveNotice(null), 2000);
        void loadLeads(true);
      }
    } finally {
      setSavingLead(false);
    }
  };

  const handleCopy = (text: string, id: string) => {
    void navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  const propertyStats = useMemo(() => {
    return managedProperties.map((prop) => {
      const allShares = leads.flatMap((l) => l.shares).filter((s) => s.property_id === prop.id);
      const totalOpens = allShares.reduce((sum, s) => sum + (s.open_count || 0), 0);
      const allEvents = leads.flatMap((l) => l.events);
      const inquiries = allEvents.filter(
        (ev) =>
          ev.property_id === prop.id &&
          (ev.event_type === 'site_visit_requested' || ev.event_type === 'inquiry_submitted'),
      ).length;
      return { property: prop, shareCount: allShares.length, totalOpens, inquiries };
    });
  }, [leads, managedProperties]);

  const generatedProperty =
    managedProperties.find((p) => p.id === generatedShare?.propertyId) || managedProperties[0];

  const getStatusMeta = (status?: string) =>
    LEAD_STATUS_OPTIONS.find((opt) => opt.value === status) || LEAD_STATUS_OPTIONS[0];

  return (
    <div className="min-h-screen w-full bg-[#FBF9F6] text-[#141311]">
      {/* Top Bar */}
      <header className="w-full border-b border-[#E8E4DE] bg-white/90 backdrop-blur-md sticky top-0 z-30">
        <div className="max-w-[1680px] mx-auto px-5 sm:px-10 py-3.5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Link
              href="/"
              className="inline-flex items-center gap-2 rounded-full bg-[#F7F5F2] hover:bg-[#EFECE7] px-4 py-2 text-[13px] font-medium transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              Website
            </Link>
            <div>
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#D96B27]">
                  Kanso CRM
                </span>
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  Live Sync
                </span>
              </div>
              <h1 className="text-[19px] sm:text-[21px] font-bold tracking-[-0.02em]">
                Clients, Properties &amp; Pipeline
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            {/* Tab Switcher: Leads vs Properties */}
            <div className="inline-flex items-center bg-[#F3EFE9] rounded-full p-1">
              <button
                type="button"
                onClick={() => setActiveTab('leads')}
                className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-[13px] font-semibold transition-colors cursor-pointer ${
                  activeTab === 'leads' ? 'bg-[#141311] text-white' : 'text-[#5C5751]'
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                Leads ({leads.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('properties')}
                className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-[13px] font-semibold transition-colors cursor-pointer ${
                  activeTab === 'properties' ? 'bg-[#141311] text-white' : 'text-[#5C5751]'
                }`}
              >
                <Building2 className="w-3.5 h-3.5" />
                Properties ({PROPERTIES.length})
              </button>
            </div>

            <button
              type="button"
              onClick={() => void loadLeads(false)}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#E8E4DE] bg-white hover:border-[#141311] px-3.5 py-2 text-[13px] font-medium transition-colors cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              Sync
            </button>

            <button
              type="button"
              onClick={() => openShareModal()}
              className="inline-flex items-center gap-2 rounded-full bg-[#D96B27] hover:bg-[#C25A1A] text-white px-5 py-2 text-[13.5px] font-semibold shadow-sm transition-colors cursor-pointer"
            >
              <Share2 className="w-4 h-4" />
              Share Property
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-[1680px] mx-auto px-5 sm:px-10 py-8">
        {!configured && (
          <div className="mb-8 rounded-[24px] border border-[#F3DFD2] bg-[#FBF3EE] p-6 flex items-start gap-3.5">
            <ShieldAlert className="w-5 h-5 text-[#D96B27] shrink-0 mt-0.5" />
            <div>
              <h2 className="font-bold text-[15px] text-[#141311]">
                Connect Supabase to enable live CRM
              </h2>
              <p className="text-[13.5px] text-[#5C5751] mt-1">
                Run <code className="font-mono bg-white px-1.5 py-0.5 rounded">supabase/schema.sql</code> in Supabase SQL Editor and set{' '}
                <code className="font-mono bg-white px-1.5 py-0.5 rounded">SUPABASE_URL</code> and{' '}
                <code className="font-mono bg-white px-1.5 py-0.5 rounded">SUPABASE_SERVICE_ROLE_KEY</code>.
              </p>
            </div>
          </div>
        )}

        {activeTab === 'properties' ? (
          /* ================= PROPERTIES MANAGER TAB ================= */
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {propertyStats.map(({ property, shareCount, totalOpens, inquiries }) => (
              <div
                key={property.id}
                className="rounded-[26px] border border-[#E8E4DE] bg-white overflow-hidden flex flex-col"
              >
                <div className="relative aspect-[16/10] bg-[#141311]">
                  <img
                    src={property.image}
                    alt={property.title}
                    className="w-full h-full object-cover"
                  />
                  <span className="absolute top-3 left-3 bg-[#141311]/85 text-white text-[11.5px] font-semibold px-3 py-1 rounded-full">
                    {property.configuration}
                  </span>
                  <span className="absolute bottom-3 left-3 text-white text-[20px] font-bold tabular-nums">
                    {property.price}
                  </span>
                </div>

                <div className="p-5 flex-1 flex flex-col gap-5">
                  <div className="min-w-0">
                    <h3
                      title={property.title}
                      className="text-[18px] font-bold text-[#141311] truncate"
                    >
                      {property.title}
                    </h3>
                    <p className="text-[13px] text-[#78736D] mt-0.5 truncate">
                      {property.location} · {property.sqft.toLocaleString('en-IN')} sq. ft.
                    </p>

                    <div className="mt-4 grid grid-cols-3 gap-2 text-center bg-[#F7F5F2] rounded-[16px] p-3 tabular-nums">
                      <div>
                        <div className="text-[17px] font-bold text-[#141311]">{shareCount}</div>
                        <div className="text-[11px] text-[#78736D]">Shares</div>
                      </div>
                      <div>
                        <div className="text-[17px] font-bold text-[#141311]">{totalOpens}</div>
                        <div className="text-[11px] text-[#78736D]">Opens</div>
                      </div>
                      <div>
                        <div className="text-[17px] font-bold text-[#D96B27]">{inquiries}</div>
                        <div className="text-[11px] text-[#78736D]">Visits/Inq</div>
                      </div>
                    </div>
                  </div>

                  <div className="mt-auto flex gap-2">
                    <button
                      type="button"
                      onClick={() => openShareModal({ preselectedPropertyId: property.id })}
                      className="flex-1 inline-flex items-center justify-center gap-2 rounded-full bg-[#D96B27] hover:bg-[#C25A1A] text-white text-[13px] font-semibold py-2.5 px-4 transition-colors cursor-pointer"
                    >
                      <WhatsAppIcon className="w-4 h-4" />
                      Share
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingProperty(property)}
                      aria-label={`Edit ${property.title}`}
                      className="inline-flex items-center justify-center rounded-full border border-[#E8E4DE] hover:border-[#141311] px-3.5 py-2.5 text-[13px] font-medium cursor-pointer"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <Link
                      href={`/properties/${property.id}`}
                      target="_blank"
                      className="inline-flex items-center justify-center rounded-full border border-[#E8E4DE] hover:border-[#141311] px-3.5 py-2.5 text-[13px] font-medium"
                    >
                      <ExternalLink className="w-4 h-4" />
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          /* ================= LEADS MANAGER TAB ================= */
          <div className="space-y-6">
            {/* Search & Filter Bar */}
            <div className="rounded-[22px] border border-[#E8E4DE] bg-white p-4 flex flex-col lg:flex-row lg:items-center gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-[#78736D] absolute left-4 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search clients by full name, phone, or email..."
                  className="w-full rounded-full bg-[#F7F5F2] pl-10 pr-4 py-2.5 text-[13.5px] focus:outline-none focus:ring-2 focus:ring-[#141311]/10"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <CustomSelect
                  ariaLabel="Filter by date"
                  value={dateFilter}
                  className="w-40"
                  onChange={(val) => setDateFilter(val as typeof dateFilter)}
                  options={[
                    { value: 'all', label: 'All Dates' },
                    { value: 'today', label: 'Active Today' },
                    { value: '7d', label: 'Last 7 Days' },
                    { value: '30d', label: 'Last 30 Days' },
                  ]}
                />

                <CustomSelect
                  ariaLabel="Filter by status"
                  value={statusFilter}
                  className="w-48"
                  menuAlign="right"
                  onChange={(val) => setStatusFilter(val as typeof statusFilter)}
                  options={[
                    { value: 'all', label: 'All Statuses' },
                    ...LEAD_STATUS_OPTIONS.map((opt) => ({
                      value: opt.value,
                      label: opt.label,
                    })),
                  ]}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              {/* Left 4 Cols: All Leads List */}
              <div className="lg:col-span-4 space-y-3">
                {filteredLeads.length === 0 ? (
                  <div className="rounded-[24px] border border-[#E8E4DE] bg-white p-10 text-center">
                    <Sparkles className="w-7 h-7 text-[#D96B27] mx-auto mb-3" />
                    <p className="font-semibold text-[15px]">No matching clients</p>
                    <p className="mt-1 text-[13px] text-[#78736D]">
                      Share a property or submit an inquiry on the site to see leads here.
                    </p>
                  </div>
                ) : (
                  filteredLeads.map((lead) => {
                    const isSelected = selectedLead?.id === lead.id;
                    const statusMeta = getStatusMeta(lead.status);
                    return (
                      <button
                        key={lead.id}
                        type="button"
                        onClick={() => setSelectedLeadId(lead.id)}
                        className={`w-full text-left rounded-[22px] border p-4 sm:p-5 transition-all cursor-pointer ${
                          isSelected
                            ? 'border-[#141311] bg-white shadow-[0_14px_34px_-16px_rgba(20,19,17,0.16)]'
                            : 'border-[#E8E4DE] bg-white hover:border-[#141311]/30'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="font-bold text-[15.5px] text-[#141311] truncate">
                              {lead.name || 'Unnamed Client'}
                            </div>
                            <div className="text-[12.5px] text-[#78736D] tabular-nums">
                              {lead.phone}
                            </div>
                          </div>
                          <span
                            className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full border shrink-0 ${statusMeta.color}`}
                          >
                            {statusMeta.label}
                          </span>
                        </div>

                        <div className="mt-3 flex items-center justify-between gap-2 text-[11.5px] text-[#78736D] tabular-nums">
                          <span>
                            {lead.shares.length} shared · {lead.events.length} events
                          </span>
                          <span>{new Date(lead.last_active_at).toLocaleDateString()}</span>
                        </div>
                      </button>
                    );
                  })
                )}
              </div>

              {/* Right 8 Cols: Full Client Dossier + Pipeline + Timeline (No Inner Scrollbox) */}
              <div className="lg:col-span-8">
                {selectedLead ? (
                  <div className="rounded-[28px] border border-[#E8E4DE] bg-white p-6 sm:p-8 space-y-8">
                    {/* Client Header + Quick Actions */}
                    <div className="flex flex-wrap items-start justify-between gap-4 pb-6 border-b border-[#E8E4DE]">
                      <div>
                        <span className="text-[11.5px] font-semibold uppercase tracking-wider text-[#D96B27]">
                          Client Dossier · {selectedLead.source || 'share'}
                        </span>
                        <h2 className="text-[26px] font-bold mt-1">
                          {selectedLead.name || 'Unnamed Client'}
                        </h2>
                        <p className="text-[13.5px] text-[#78736D] tabular-nums">
                          {selectedLead.phone}
                          {selectedLead.email ? ` · ${selectedLead.email}` : ''} · Last active{' '}
                          {new Date(selectedLead.last_active_at).toLocaleString()}
                        </p>
                      </div>

                      <div className="flex items-center gap-3 flex-wrap">
                        <button
                          type="button"
                          onClick={() => openShareModal({ lead: selectedLead })}
                          className="inline-flex items-center gap-2 rounded-full bg-[#D96B27] hover:bg-[#C25A1A] text-white px-5 py-3 text-[13.5px] font-semibold transition-colors cursor-pointer"
                        >
                          <WhatsAppIcon className="w-4 h-4" />
                          Share Property
                        </button>
                      </div>
                    </div>

                    {/* Pipeline Status & Editable Client Details */}
                    <div className="rounded-[22px] bg-[#FBF9F6] border border-[#E8E4DE] p-5 space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <span className="text-[13px] font-bold">Pipeline Status &amp; Details</span>
                        {saveNotice && (
                          <span className="text-[12px] font-semibold text-[#D96B27]">
                            {saveNotice}
                          </span>
                        )}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[11.5px] font-semibold text-[#78736D] mb-1">
                            Status
                          </label>
                          <CustomSelect
                            ariaLabel="Lead status"
                            value={selectedLead.status || 'new'}
                            onChange={(val) =>
                              void handleUpdateLead({ status: val as LeadStatus })
                            }
                            options={LEAD_STATUS_OPTIONS.map((opt) => ({
                              value: opt.value,
                              label: opt.label,
                            }))}
                          />
                        </div>

                        <div>
                          <label className="block text-[11.5px] font-semibold text-[#78736D] mb-1">
                            Full Name
                          </label>
                          <input
                            type="text"
                            value={editName}
                            onChange={(e) => setEditName(e.target.value)}
                            placeholder="Add client name"
                            className="w-full rounded-full border border-[#E8E4DE] bg-white px-3.5 py-2 text-[13px]"
                          />
                        </div>

                        <div>
                          <label className="block text-[11.5px] font-semibold text-[#78736D] mb-1">
                            Mobile / WhatsApp
                          </label>
                          <div className="flex gap-2">
                            <CustomSelect
                              ariaLabel="Edit country code"
                              value={editCountryCode}
                              onChange={setEditCountryCode}
                              className="w-24 shrink-0"
                              options={COUNTRY_CODES.map((code) => ({
                                value: code,
                                label: code,
                              }))}
                            />
                            <input
                              type="tel"
                              value={editPhone}
                              onChange={(e) => setEditPhone(e.target.value)}
                              placeholder="9876543210"
                              className="flex-1 min-w-0 rounded-full border border-[#E8E4DE] bg-white px-3.5 py-2 text-[13px] tabular-nums"
                            />
                          </div>
                        </div>

                        <div>
                          <label className="block text-[11.5px] font-semibold text-[#78736D] mb-1">
                            Email
                          </label>
                          <input
                            type="email"
                            value={editEmail}
                            onChange={(e) => setEditEmail(e.target.value)}
                            placeholder="client@email.com"
                            className="w-full rounded-full border border-[#E8E4DE] bg-white px-3.5 py-2 text-[13px]"
                          />
                        </div>
                      </div>

                      <div className="flex flex-col sm:flex-row gap-3">
                        <input
                          type="text"
                          value={editNotes}
                          onChange={(e) => setEditNotes(e.target.value)}
                          placeholder="Add follow-up notes, budget preference, visit feedback..."
                          className="flex-1 rounded-full border border-[#E8E4DE] bg-white px-4 py-2 text-[13px]"
                        />
                        <button
                          type="button"
                          disabled={savingLead}
                          onClick={() =>
                            void handleUpdateLead({
                              name: editName,
                              countryCode: editCountryCode,
                              phone: editPhone,
                              email: editEmail,
                              notes: editNotes,
                            })
                          }
                          className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[#141311] text-white px-5 py-2 text-[13px] font-semibold cursor-pointer disabled:opacity-60"
                        >
                          <Save className="w-3.5 h-3.5" />
                          Save
                        </button>
                      </div>
                    </div>

                    {/* Shared Property Links */}
                    <div>
                      <h3 className="text-[15px] font-bold mb-3">
                        Shared Property Links ({selectedLead.shares.length})
                      </h3>
                      {selectedLead.shares.length === 0 ? (
                        <p className="text-[13.5px] text-[#78736D]">
                          No properties shared yet — click <strong>Share Property</strong> above to send a personalized tracked WhatsApp link.
                        </p>
                      ) : (
                        <div className="space-y-3">
                          {selectedLead.shares.map((share) => {
                            const prop = PROPERTIES.find((p) => p.id === share.property_id);
                            const agent = AGENTS.find((a) => a.id === share.agent_id);
                            const isRevoked = Boolean(share.revoked_at);
                            const isExpired = new Date(share.expires_at).getTime() <= Date.now();
                            const shareUrl =
                              typeof window !== 'undefined'
                                ? `${window.location.origin}/p/${share.token}`
                                : `/p/${share.token}`;

                            return (
                              <div
                                key={share.id}
                                className="rounded-[20px] border border-[#E8E4DE] bg-[#FBF9F6] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                              >
                                <div className="min-w-0">
                                  <div className="flex items-center gap-2 flex-wrap">
                                    <span className="font-bold text-[14.5px]">
                                      {prop?.title || share.property_id}
                                    </span>
                                    <span
                                      className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${
                                        isRevoked
                                          ? 'bg-red-100 text-red-700'
                                          : isExpired
                                            ? 'bg-amber-100 text-amber-800'
                                            : 'bg-emerald-100 text-emerald-800'
                                      }`}
                                    >
                                      {isRevoked ? 'Revoked' : isExpired ? 'Expired' : 'Active'}
                                    </span>
                                  </div>
                                  <p className="text-[12.5px] text-[#78736D] mt-1 tabular-nums">
                                    By {agent?.name || share.agent_id} · Opened {share.open_count}x ·
                                    Expires {new Date(share.expires_at).toLocaleDateString()}
                                  </p>
                                  <a
                                    href={shareUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-[12px] text-[#D96B27] hover:underline break-all mt-1 inline-block"
                                  >
                                    {shareUrl}
                                  </a>
                                </div>

                                <div className="flex items-center gap-2 flex-wrap shrink-0">
                                  <button
                                    type="button"
                                    onClick={() => handleCopy(shareUrl, share.id)}
                                    className="inline-flex items-center gap-1.5 rounded-full border border-[#E8E4DE] bg-white px-3 py-1.5 text-[12px] font-medium cursor-pointer"
                                  >
                                    {copiedId === share.id ? (
                                      <>
                                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                                        Copied
                                      </>
                                    ) : (
                                      <>
                                        <Copy className="w-3.5 h-3.5" />
                                        Copy
                                      </>
                                    )}
                                  </button>

                                  {!isRevoked && !isExpired ? (
                                    <button
                                      type="button"
                                      onClick={() => void handleShareAction(share.id, 'revoke')}
                                      className="rounded-full bg-red-50 hover:bg-red-100 text-red-700 px-3 py-1.5 text-[12px] font-semibold cursor-pointer"
                                    >
                                      Revoke
                                    </button>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() => void handleShareAction(share.id, 'extend')}
                                      className="inline-flex items-center gap-1 rounded-full bg-[#141311] text-white px-3 py-1.5 text-[12px] font-semibold cursor-pointer"
                                    >
                                      <RotateCcw className="w-3 h-3" />
                                      Extend 30d
                                    </button>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    {/* Browsing Sessions */}
                    {selectedLead.sessions.length > 0 && (
                      <div>
                        <h3 className="text-[15px] font-bold mb-3">
                          Browsing Sessions ({selectedLead.sessions.length})
                        </h3>
                        <div className="flex flex-wrap gap-2.5">
                          {selectedLead.sessions.map((sess, i) => (
                            <div
                              key={sess.id}
                              className="inline-flex items-center gap-2 rounded-full border border-[#E8E4DE] bg-[#F7F5F2] px-3.5 py-1.5 text-[12px] tabular-nums"
                            >
                              <UserCheck className="w-3.5 h-3.5 text-[#D96B27]" />
                              <span>Session #{selectedLead.sessions.length - i}</span>
                              {sess.is_returning && (
                                <span className="font-semibold text-[#D96B27]">· Returning</span>
                              )}
                              <span className="text-[#78736D]">
                                {new Date(sess.started_at).toLocaleTimeString([], {
                                  hour: '2-digit',
                                  minute: '2-digit',
                                })}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Perfectly Aligned Full Activity Timeline */}
                    <div>
                      <h3 className="text-[15px] font-bold mb-5">
                        Activity Timeline ({selectedLead.events.length})
                      </h3>
                      {selectedLead.events.length === 0 ? (
                        <p className="text-[13.5px] text-[#78736D]">
                          Waiting for client activity.
                        </p>
                      ) : (
                        <div className="relative ml-2 pl-7 border-l-2 border-[#E8E4DE] space-y-5">
                          {selectedLead.events.map((ev) => {
                            const targetId =
                              typeof ev.metadata?.targetPropertyId === 'string'
                                ? ev.metadata.targetPropertyId
                                : ev.property_id;
                            const targetProp = PROPERTIES.find((p) => p.id === targetId);
                            const propTitle =
                              (typeof ev.metadata?.targetTitle === 'string'
                                ? ev.metadata.targetTitle
                                : undefined) ||
                              (typeof ev.metadata?.propertyTitle === 'string'
                                ? ev.metadata.propertyTitle
                                : undefined) ||
                              targetProp?.title ||
                              targetId;

                            return (
                              <div key={ev.id} className="relative">
                                {/* Centered dot on the 2px vertical line */}
                                <span className="absolute -left-[35px] top-1 w-3.5 h-3.5 rounded-full bg-[#D96B27] ring-4 ring-white" />

                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <span className="font-semibold text-[14px] text-[#141311]">
                                    {EVENT_LABELS[ev.event_type] || ev.event_type}
                                  </span>
                                  <span className="text-[12px] text-[#78736D] tabular-nums">
                                    {new Date(ev.created_at).toLocaleString()}
                                  </span>
                                </div>
                                <p className="text-[13px] text-[#5C5751] mt-0.5">{propTitle}</p>
                                {typeof ev.metadata?.preferredDate === 'string' &&
                                  ev.metadata.preferredDate && (
                                    <p className="text-[12px] text-[#D96B27] font-medium mt-0.5">
                                      Preferred Visit Date: {ev.metadata.preferredDate}
                                    </p>
                                  )}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="rounded-[28px] border border-[#E8E4DE] bg-white p-12 text-center text-[#78736D]">
                    Select a client on the left to manage status, share properties, and view their activity timeline.
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Share Property on WhatsApp Modal */}
      {shareModalOpen && (
        <div
          onClick={() => setShareModalOpen(false)}
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-[28px] bg-white p-6 sm:p-8 shadow-2xl border border-[#E8E4DE] max-h-[92vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-[21px] font-bold tracking-[-0.02em]">
                Share Property on WhatsApp
              </h2>
              <button
                type="button"
                onClick={() => setShareModalOpen(false)}
                className="w-9 h-9 rounded-full bg-[#F7F5F2] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {generatedShare ? (
              <div className="space-y-4">
                {/* Realistic WhatsApp Bubble + OG Link Preview */}
                <div className="rounded-[20px] bg-[#ECE5DD] p-4 space-y-2.5">
                  <div className="rounded-[14px] bg-white overflow-hidden border border-black/5 shadow-sm">
                    <div className="flex gap-3 p-2.5">
                      <img
                        src={generatedProperty.image}
                        alt={generatedProperty.title}
                        className="w-20 h-20 rounded-[10px] object-cover shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="text-[13.5px] font-bold text-[#141311] truncate">
                          {generatedProperty.title} ({generatedProperty.price})
                        </div>
                        <div className="text-[12px] text-[#5C5751] line-clamp-2 mt-0.5">
                          {generatedProperty.configuration} ·{' '}
                          {generatedProperty.sqft.toLocaleString('en-IN')} sq. ft. ·{' '}
                          {generatedProperty.location}
                        </div>
                        <div className="text-[11px] text-[#78736D] mt-1 truncate">
                          sowebuild-real-estate.vercel.app
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="rounded-[14px] bg-[#D9FDD3] p-3.5 text-[13px] text-[#111B21] leading-relaxed space-y-1">
                    <p className="font-bold">{generatedProperty.title}</p>
                    <p>
                      • <strong>Price:</strong> {generatedProperty.price}
                    </p>
                    <p>
                      • <strong>Configuration:</strong> {generatedProperty.configuration}
                    </p>
                    <p>
                      • <strong>Carpet Area:</strong>{' '}
                      {generatedProperty.sqft.toLocaleString('en-IN')} sq. ft.
                    </p>
                    <p>
                      • <strong>Location:</strong> {generatedProperty.location}
                    </p>
                    <p className="pt-2 text-[#54656F]">
                      View complete property details, photos &amp; floor plans:
                    </p>
                    <a
                      href={generatedShare.trackingUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#027EB5] underline break-all font-medium block"
                    >
                      {generatedShare.trackingUrl}
                    </a>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-3">
                  <a
                    href={generatedShare.whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 inline-flex items-center justify-center gap-2 rounded-full bg-[#D96B27] hover:bg-[#C25A1A] text-white font-semibold text-[14px] py-3 px-5 transition-colors"
                  >
                    <WhatsAppIcon className="w-4 h-4" />
                    Send on WhatsApp
                  </a>

                  <button
                    type="button"
                    onClick={() => handleCopy(generatedShare.trackingUrl, 'modal')}
                    className="inline-flex items-center justify-center gap-2 rounded-full border border-[#E8E4DE] px-5 py-3 text-[14px] font-semibold cursor-pointer"
                  >
                    {copiedId === 'modal' ? (
                      <>
                        <Check className="w-4 h-4 text-emerald-600" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="w-4 h-4" />
                        Copy Link
                      </>
                    )}
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleCreateShare} className="space-y-4">
                <div>
                  <label className="block text-[12.5px] font-semibold mb-1.5">
                    Customer Mobile Number *
                  </label>
                  <div className="flex gap-2">
                    <CustomSelect
                      ariaLabel="Country code"
                      value={countryCode}
                      onChange={setCountryCode}
                      className="w-28 shrink-0"
                      options={COUNTRY_CODES.map((code) => ({
                        value: code,
                        label: code,
                      }))}
                    />
                    <input
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="9876543210"
                      className="flex-1 min-w-0 rounded-full border border-[#E8E4DE] bg-[#F7F5F2] px-4 py-2.5 text-[14px] focus:outline-none focus:border-[#141311]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[12.5px] font-semibold mb-1.5">
                    Customer Full Name (optional)
                  </label>
                  <input
                    type="text"
                    value={leadName}
                    onChange={(e) => setLeadName(e.target.value)}
                    placeholder="e.g. Rohan Sharma"
                    className="w-full rounded-full border border-[#E8E4DE] bg-[#F7F5F2] px-4 py-2.5 text-[14px] focus:outline-none focus:border-[#141311]"
                  />
                </div>

                <div>
                  <label className="block text-[12.5px] font-semibold mb-1.5">
                    Property
                  </label>
                  <CustomSelect
                    ariaLabel="Property"
                    value={propertyId}
                    onChange={setPropertyId}
                    options={PROPERTIES.map((p) => ({
                      value: p.id,
                      label: p.title,
                      sublabel: `${p.price} · ${p.location}`,
                    }))}
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[12.5px] font-semibold mb-1.5">
                      Sharing Advisor
                    </label>
                    <CustomSelect
                      ariaLabel="Sharing advisor"
                      value={agentId}
                      onChange={setAgentId}
                      options={AGENTS.map((a) => ({
                        value: a.id,
                        label: a.name,
                        sublabel: a.region,
                      }))}
                    />
                  </div>

                  <div>
                    <label className="block text-[12.5px] font-semibold mb-1.5">
                      Link Expiry (days)
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={365}
                      value={expiryDays}
                      onChange={(e) => setExpiryDays(Number(e.target.value))}
                      className="w-full rounded-full border border-[#E8E4DE] bg-[#F7F5F2] px-4 py-2.5 text-[14px]"
                    />
                  </div>
                </div>

                {shareError && (
                  <p className="text-[13px] text-red-600 font-medium">{shareError}</p>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3.5 rounded-full bg-[#D96B27] hover:bg-[#C25A1A] text-white font-semibold text-[14px] transition-colors cursor-pointer disabled:opacity-60"
                >
                  {submitting ? 'Generating Tracked Link...' : 'Generate Tracked WhatsApp Link'}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
      {/* Edit Property Modal (CRM Properties Manager) */}
      {editingProperty && (
        <div
          onClick={() => setEditingProperty(null)}
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-[28px] bg-white p-6 sm:p-8 shadow-2xl border border-[#E8E4DE] space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-[20px] font-bold">Edit Property Details</h2>
              <button
                type="button"
                onClick={() => setEditingProperty(null)}
                className="w-9 h-9 rounded-full bg-[#F7F5F2] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-[12px] font-semibold mb-1">Title</label>
                <input
                  type="text"
                  value={editingProperty.title}
                  onChange={(e) =>
                    setEditingProperty({ ...editingProperty, title: e.target.value })
                  }
                  className="w-full rounded-full border border-[#E8E4DE] bg-[#F7F5F2] px-4 py-2 text-[14px]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[12px] font-semibold mb-1">Price</label>
                  <input
                    type="text"
                    value={editingProperty.price}
                    onChange={(e) =>
                      setEditingProperty({ ...editingProperty, price: e.target.value })
                    }
                    className="w-full rounded-full border border-[#E8E4DE] bg-[#F7F5F2] px-4 py-2 text-[14px]"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-semibold mb-1">Configuration</label>
                  <input
                    type="text"
                    value={editingProperty.configuration}
                    onChange={(e) =>
                      setEditingProperty({ ...editingProperty, configuration: e.target.value })
                    }
                    className="w-full rounded-full border border-[#E8E4DE] bg-[#F7F5F2] px-4 py-2 text-[14px]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[12px] font-semibold mb-1">Location</label>
                  <input
                    type="text"
                    value={editingProperty.location}
                    onChange={(e) =>
                      setEditingProperty({ ...editingProperty, location: e.target.value })
                    }
                    className="w-full rounded-full border border-[#E8E4DE] bg-[#F7F5F2] px-4 py-2 text-[14px]"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-semibold mb-1">Carpet Area (sq ft)</label>
                  <input
                    type="number"
                    value={editingProperty.sqft}
                    onChange={(e) =>
                      setEditingProperty({ ...editingProperty, sqft: Number(e.target.value) })
                    }
                    className="w-full rounded-full border border-[#E8E4DE] bg-[#F7F5F2] px-4 py-2 text-[14px]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[12px] font-semibold mb-1">Description</label>
                <textarea
                  rows={3}
                  value={editingProperty.description}
                  onChange={(e) =>
                    setEditingProperty({ ...editingProperty, description: e.target.value })
                  }
                  className="w-full rounded-[18px] border border-[#E8E4DE] bg-[#F7F5F2] px-4 py-2.5 text-[13.5px]"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setEditingProperty(null)}
                className="rounded-full border border-[#E8E4DE] px-5 py-2.5 text-[13.5px] font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  setManagedProperties((prev) =>
                    prev.map((p) => (p.id === editingProperty.id ? editingProperty : p)),
                  );
                  setEditingProperty(null);
                }}
                className="rounded-full bg-[#141311] hover:bg-[#D96B27] text-white px-6 py-2.5 text-[13.5px] font-semibold transition-colors cursor-pointer"
              >
                Save Changes
              </button>
            </div>
            <p className="text-[11.5px] text-[#78736D]">
              Note: Properties are currently static files for the demo. Ask to move properties into Supabase to persist edits across reloads &amp; devices.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
