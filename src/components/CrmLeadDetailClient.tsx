'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Check,
  Copy,
  ExternalLink,
  Phone,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import { AGENTS, PROPERTIES, type AgentProfile, type Property } from '../data/realEstateData';
import { LEAD_STATUS_OPTIONS, type LeadStatus } from '../lib/scoring';
import { CustomSelect } from './CustomSelect';
import { WhatsAppIcon } from './WhatsAppIcon';
import ConfirmModal from './ConfirmModal';
import { useToast } from './ToastProvider';
import { getSupabaseBrowser } from '../lib/supabaseBrowser';

interface ShareRecord {
  id: string;
  token: string;
  property_id: string;
  agent_id: string;
  expires_at: string;
  revoked_at: string | null;
  open_count: number;
  created_at: string;
}

interface SessionRecord {
  id: string;
  share_id: string;
  is_returning: boolean;
  started_at: string;
}

interface EventRecord {
  id: string;
  share_id: string | null;
  property_id: string;
  event_type: string;
  metadata: Record<string, unknown>;
  created_at: string;
}

interface LeadDetail {
  id: string;
  phone: string;
  name: string | null;
  email?: string | null;
  status?: LeadStatus;
  source?: string;
  notes?: string | null;
  last_active_at: string;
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
  map_opened: 'Explored location & map preview',
  directions_clicked: 'Opened Google Maps directions',
};

const COUNTRY_CODES = ['+91', '+971', '+1', '+44', '+65'];

function splitPhone(fullPhone: string): { code: string; number: string } {
  const matched = COUNTRY_CODES.find((c) => fullPhone.startsWith(c));
  if (matched) {
    return { code: matched, number: fullPhone.slice(matched.length).trim() };
  }
  return { code: '+91', number: fullPhone.replace(/^\+/, '') };
}

export function CrmLeadDetailClient({ leadId }: { leadId: string }) {
  const router = useRouter();
  const toast = useToast();
  const [lead, setLead] = useState<LeadDetail | null>(null);
  const [properties, setProperties] = useState<Property[]>(PROPERTIES);
  const [agents, setAgents] = useState<AgentProfile[]>(AGENTS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  // Editable fields
  const [editName, setEditName] = useState('');
  const [editCode, setEditCode] = useState('+91');
  const [editPhone, setEditPhone] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editNotes, setEditNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  // Share Property Modal
  const [shareOpen, setShareOpen] = useState(false);
  const [propertyId, setPropertyId] = useState(PROPERTIES[0].id);
  const [propertySearch, setPropertySearch] = useState('');
  const [agentId, setAgentId] = useState(AGENTS[0].id);
  const [expiryDays, setExpiryDays] = useState(30);
  const [sharing, setSharing] = useState(false);
  const [shareError, setShareError] = useState<string | null>(null);
  const [generatedShare, setGeneratedShare] = useState<{
    trackingUrl: string;
    whatsappUrl: string;
    propertyId: string;
  } | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const loadLead = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const [leadRes, propsRes, agentsRes] = await Promise.all([
        fetch(`/api/crm/leads?leadId=${encodeURIComponent(leadId)}`, { cache: 'no-store' }),
        fetch('/api/crm/properties', { cache: 'no-store' }),
        fetch('/api/crm/agents', { cache: 'no-store' }),
      ]);
      const leadData = await leadRes.json();
      const propsData = await propsRes.json();
      const agentsData = await agentsRes.json();
      if (!leadRes.ok || !leadData.lead) {
        setError(leadData.error || 'Client not found.');
      } else {
        setLead(leadData.lead);
        const split = splitPhone(leadData.lead.phone);
        setEditName(leadData.lead.name || '');
        setEditCode(split.code);
        setEditPhone(split.number);
        setEditEmail(leadData.lead.email || '');
        setEditNotes(leadData.lead.notes || '');
        setError(null);
      }
      if (Array.isArray(propsData.properties) && propsData.properties.length > 0) {
        setProperties(propsData.properties);
      }
      if (Array.isArray(agentsData.agents) && agentsData.agents.length > 0) {
        setAgents(agentsData.agents);
      }
    } finally {
      if (!silent) setLoading(false);
    }
  }, [leadId]);

  useEffect(() => {
    void loadLead(false);
    const onFocus = () => void loadLead(true);
    window.addEventListener('focus', onFocus);

    const supabase = getSupabaseBrowser();
    const channel = supabase
      ? supabase
          .channel(`crm-lead-${leadId}`)
          .on(
            'postgres_changes',
            { event: '*', schema: 'public', table: 'leads', filter: `id=eq.${leadId}` },
            () => {
              void loadLead(true);
            },
          )
          .on(
            'postgres_changes',
            { event: '*', schema: 'public', table: 'property_shares', filter: `lead_id=eq.${leadId}` },
            () => {
              void loadLead(true);
            },
          )
          .on(
            'postgres_changes',
            { event: '*', schema: 'public', table: 'tracking_events', filter: `lead_id=eq.${leadId}` },
            () => {
              void loadLead(true);
            },
          )
          .subscribe()
      : null;

    return () => {
      window.removeEventListener('focus', onFocus);
      if (supabase && channel) {
        void supabase.removeChannel(channel);
      }
    };
  }, [loadLead, leadId]);

  const handleSave = async (patch: Record<string, unknown>) => {
    setSaving(true);
    setNotice(null);
    try {
      const res = await fetch('/api/crm/leads', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ leadId, ...patch }),
      });
      const data = await res.json();
      if (!res.ok) {
        setNotice(data.error || 'Failed to save.');
        toast.error(data.error || 'Failed to save client.');
      } else {
        setNotice('Saved');
        toast.success('Client updated.');
        setTimeout(() => setNotice(null), 1800);
        void loadLead(true);
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteLead = async () => {
    setDeleting(true);
    try {
      const res = await fetch(`/api/crm/leads?leadId=${encodeURIComponent(leadId)}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || 'Could not delete client.');
        return;
      }
      toast.success('Client deleted.');
      router.push('/crm/leads');
      router.refresh();
    } catch {
      toast.error('Network error while deleting client.');
    } finally {
      setDeleting(false);
      setConfirmDeleteOpen(false);
    }
  };

  const handleCreateShare = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!lead) return;
    setSharing(true);
    setShareError(null);
    try {
      const res = await fetch('/api/shares', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          countryCode: editCode,
          phone: editPhone || lead.phone,
          name: editName || lead.name || undefined,
          propertyId,
          agentId,
          expiryDays,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setShareError(data.error || 'Failed to create tracking link.');
      } else {
        setGeneratedShare({
          trackingUrl: data.trackingUrl,
          whatsappUrl: data.whatsappUrl,
          propertyId,
        });
        void loadLead(true);
      }
    } finally {
      setSharing(false);
    }
  };

  const handleShareAction = async (shareId: string, action: 'revoke' | 'extend') => {
    await fetch('/api/shares', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ shareId, action, days: 30 }),
    });
    void loadLead(true);
  };

  const handleCopy = (text: string, id: string) => {
    void navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  if (loading && !lead) {
    return (
      <div className="max-w-[1200px] mx-auto px-5 sm:px-8 py-12 text-[#78736D] text-[14px]">
        Loading client profile...
      </div>
    );
  }

  if (error || !lead) {
    return (
      <div className="max-w-[1200px] mx-auto px-5 sm:px-8 py-12 space-y-4">
        <Link
          href="/crm/leads"
          className="inline-flex items-center gap-2 text-[13.5px] font-medium text-[#78736D] hover:text-[#141311]"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Leads
        </Link>
        <div className="rounded-[24px] border border-[#E8E4DE] bg-white p-8">
          <p className="font-semibold text-[16px]">{error || 'Client not found.'}</p>
        </div>
      </div>
    );
  }

  const generatedProp =
    properties.find((p) => p.id === generatedShare?.propertyId) || properties[0];

  const shareQuery = propertySearch.trim().toLowerCase();
  const filteredShareProperties = shareQuery
    ? properties.filter((p) =>
        `${p.title} ${p.location} ${p.type} ${p.price} ${p.configuration}`
          .toLowerCase()
          .includes(shareQuery),
      )
    : properties;

  return (
    <div className="max-w-[1200px] mx-auto px-5 sm:px-8 lg:px-10 py-8 space-y-8">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Link
          href="/crm/leads"
          className="inline-flex items-center gap-2 rounded-full bg-white border border-[#E8E4DE] hover:border-[#141311] px-4 py-2 text-[13px] font-medium transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          All Leads
        </Link>

        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            type="button"
            onClick={() => void loadLead(false)}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#E8E4DE] bg-white px-4 py-2 text-[13px] font-medium cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>

          <a
            href={`tel:${lead.phone}`}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#E8E4DE] bg-white hover:border-[#141311] px-4 py-2 text-[13px] font-semibold"
          >
            <Phone className="w-3.5 h-3.5" />
            Call
          </a>

          <button
            type="button"
            onClick={() => setConfirmDeleteOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-full border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 px-4 py-2 text-[13px] font-semibold cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Delete
          </button>

          <button
            type="button"
            onClick={() => {
              setGeneratedShare(null);
              setShareError(null);
              setPropertySearch('');
              setShareOpen(true);
            }}
            className="inline-flex items-center gap-2 rounded-full bg-[#D96B27] hover:bg-[#C25A1A] text-white px-5 py-2 text-[13.5px] font-semibold cursor-pointer"
          >
            <WhatsAppIcon className="w-4 h-4" />
            Share Property
          </button>
        </div>
      </div>

      {/* Client Header + Editable Profile */}
      <div className="rounded-[28px] border border-[#E8E4DE] bg-white p-6 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-[#E8E4DE]">
          <div>
            <span className="text-[11.5px] font-semibold uppercase tracking-[0.12em] text-[#D96B27]">
              Client Profile · {lead.source || 'share'}
            </span>
            <h1 className="text-[28px] sm:text-[32px] font-bold tracking-[-0.025em] mt-1">
              {lead.name || 'Unnamed Client'}
            </h1>
            <p className="text-[13.5px] text-[#78736D] tabular-nums mt-0.5">
              {lead.phone} · Last active {new Date(lead.last_active_at).toLocaleString()}
            </p>
          </div>
          {notice && (
            <span className="text-[12.5px] font-semibold text-[#D96B27] bg-[#FBF3EE] px-3 py-1 rounded-full">
              {notice}
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-[12px] font-semibold text-[#78736D] mb-1">Status</label>
            <CustomSelect
              ariaLabel="Pipeline status"
              value={lead.status || 'new'}
              onChange={(val) => void handleSave({ status: val as LeadStatus })}
              options={LEAD_STATUS_OPTIONS.map((o) => ({ value: o.value, label: o.label }))}
            />
          </div>

          <div>
            <label className="block text-[12px] font-semibold text-[#78736D] mb-1">Full Name</label>
            <input
              type="text"
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              placeholder="Client full name"
              className="w-full rounded-full border border-[#E8E4DE] bg-[#F7F5F2] px-4 py-2.5 text-[14px]"
            />
          </div>

          <div>
            <label className="block text-[12px] font-semibold text-[#78736D] mb-1">
              Mobile / WhatsApp
            </label>
            <div className="flex gap-2">
              <CustomSelect
                ariaLabel="Country code"
                value={editCode}
                onChange={setEditCode}
                className="w-24 shrink-0"
                options={COUNTRY_CODES.map((c) => ({ value: c, label: c }))}
              />
              <input
                type="tel"
                value={editPhone}
                onChange={(e) => setEditPhone(e.target.value)}
                className="flex-1 min-w-0 rounded-full border border-[#E8E4DE] bg-[#F7F5F2] px-4 py-2.5 text-[14px] tabular-nums"
              />
            </div>
          </div>

          <div>
            <label className="block text-[12px] font-semibold text-[#78736D] mb-1">Email</label>
            <input
              type="email"
              value={editEmail}
              onChange={(e) => setEditEmail(e.target.value)}
              placeholder="client@email.com"
              className="w-full rounded-full border border-[#E8E4DE] bg-[#F7F5F2] px-4 py-2.5 text-[14px]"
            />
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            value={editNotes}
            onChange={(e) => setEditNotes(e.target.value)}
            placeholder="Follow-up notes, budget, preferred visit time..."
            className="flex-1 rounded-full border border-[#E8E4DE] bg-[#F7F5F2] px-4 py-2.5 text-[14px]"
          />
          <button
            type="button"
            disabled={saving}
            onClick={() =>
              void handleSave({
                name: editName,
                countryCode: editCode,
                phone: editPhone,
                email: editEmail,
                notes: editNotes,
              })
            }
            className="inline-flex items-center justify-center gap-2 rounded-full bg-[#141311] hover:bg-[#D96B27] text-white px-6 py-2.5 text-[13.5px] font-semibold transition-colors cursor-pointer disabled:opacity-60"
          >
            <Save className="w-4 h-4" />
            Save Client
          </button>
        </div>
      </div>

      {/* Shared Property Links */}
      <div className="rounded-[28px] border border-[#E8E4DE] bg-white p-6 sm:p-8 space-y-4">
        <h2 className="text-[17px] font-bold">Shared Property Links ({lead.shares.length})</h2>
        {lead.shares.length === 0 ? (
          <p className="text-[13.5px] text-[#78736D]">
            No links shared yet. Click <strong>Share Property</strong> above to send a tracked WhatsApp link.
          </p>
        ) : (
          <div className="space-y-3">
            {lead.shares.map((share) => {
              const prop = properties.find((p) => p.id === share.property_id);
              const agent = agents.find((a) => a.id === share.agent_id);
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
                      By {agent?.name || share.agent_id} · Opened {share.open_count}x · Expires{' '}
                      {new Date(share.expires_at).toLocaleDateString()}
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
                    <Link
                      href={`/p/${share.token}`}
                      target="_blank"
                      className="inline-flex items-center gap-1 rounded-full border border-[#E8E4DE] bg-white px-3 py-1.5 text-[12px] font-medium"
                    >
                      Open
                      <ExternalLink className="w-3 h-3" />
                    </Link>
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

      {/* Sessions + Mathematically Aligned Activity Timeline */}
      <div className="rounded-[28px] border border-[#E8E4DE] bg-white p-6 sm:p-8 space-y-6">
        {lead.sessions.length > 0 && (
          <div>
            <h2 className="text-[15px] font-bold mb-3">
              Browsing Sessions ({lead.sessions.length})
            </h2>
            <div className="flex flex-wrap gap-2">
              {lead.sessions.map((sess, i) => (
                <div
                  key={sess.id}
                  className="inline-flex items-center gap-2 rounded-full border border-[#E8E4DE] bg-[#F7F5F2] px-3.5 py-1.5 text-[12px] tabular-nums"
                >
                  <UserCheck className="w-3.5 h-3.5 text-[#D96B27]" />
                  <span>Session #{lead.sessions.length - i}</span>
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

        <div>
          <h2 className="text-[17px] font-bold mb-5">
            Activity Timeline ({lead.events.length})
          </h2>
          {lead.events.length === 0 ? (
            <p className="text-[13.5px] text-[#78736D]">Waiting for client activity.</p>
          ) : (
            <div className="space-y-0">
              {lead.events.map((ev, idx) => {
                const isLast = idx === lead.events.length - 1;
                const targetId =
                  typeof ev.metadata?.targetPropertyId === 'string'
                    ? ev.metadata.targetPropertyId
                    : ev.property_id;
                const propTitle =
                  (typeof ev.metadata?.targetTitle === 'string'
                    ? ev.metadata.targetTitle
                    : undefined) ||
                  (typeof ev.metadata?.propertyTitle === 'string'
                    ? ev.metadata.propertyTitle
                    : undefined) ||
                  properties.find((p) => p.id === targetId)?.title ||
                  targetId;

                return (
                  <div key={ev.id} className="grid grid-cols-[20px_1fr] gap-x-4">
                    {/* Track column: dot and line share the exact same center axis */}
                    <div className="flex flex-col items-center">
                      <span className="w-3 h-3 rounded-full bg-[#D96B27] ring-4 ring-[#FBF3EE] mt-1.5 shrink-0" />
                      {!isLast && <span className="w-[2px] flex-1 bg-[#E8E4DE] mt-1.5" />}
                    </div>

                    {/* Content column */}
                    <div className={isLast ? 'pb-1' : 'pb-6'}>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-semibold text-[14.5px] text-[#141311]">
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
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Share Property on WhatsApp Modal (Pre-filled for this Client) */}
      {shareOpen && (
        <div
          onClick={() => setShareOpen(false)}
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl rounded-[28px] bg-white shadow-2xl border border-[#E8E4DE] max-h-[88vh] overflow-hidden flex flex-col"
          >
            {/* Fixed Header */}
            <div className="shrink-0 flex items-center justify-between gap-4 px-6 py-5 border-b border-[#E8E4DE]">
              <div className="min-w-0">
                <h2 className="text-[19px] font-bold truncate">
                  Share with {lead.name || lead.phone}
                </h2>
                <p className="text-[12px] text-[#78736D] mt-0.5">
                  {generatedShare
                    ? 'Ready to send on WhatsApp'
                    : `Search across ${properties.length} properties`}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShareOpen(false)}
                className="w-9 h-9 shrink-0 rounded-full bg-[#F7F5F2] hover:bg-[#EAE5DD] flex items-center justify-center cursor-pointer transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {generatedShare ? (
              <div className="flex-1 min-h-0 overflow-y-auto kanso-scroll p-6 space-y-4">
                <div className="rounded-[20px] bg-[#ECE5DD] p-4 space-y-2.5">
                  <div className="rounded-[14px] bg-white overflow-hidden border border-black/5 shadow-sm flex gap-3 p-2.5">
                    <img
                      src={generatedProp.image}
                      alt={generatedProp.title}
                      className="w-20 h-20 rounded-[10px] object-cover shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="text-[13.5px] font-bold text-[#141311] truncate">
                        {generatedProp.title} ({generatedProp.price})
                      </div>
                      <div className="text-[12px] text-[#5C5751] line-clamp-2 mt-0.5">
                        {generatedProp.configuration} ·{' '}
                        {generatedProp.sqft.toLocaleString('en-IN')} sq. ft. ·{' '}
                        {generatedProp.location}
                      </div>
                    </div>
                  </div>
                  <div className="rounded-[14px] bg-[#D9FDD3] p-3.5 text-[13px] text-[#111B21] space-y-1">
                    <p className="font-bold">{generatedProp.title}</p>
                    <p>• <strong>Price:</strong> {generatedProp.price}</p>
                    <p>• <strong>Configuration:</strong> {generatedProp.configuration}</p>
                    <p>• <strong>Carpet Area:</strong> {generatedProp.sqft.toLocaleString('en-IN')} sq. ft.</p>
                    <p>• <strong>Location:</strong> {generatedProp.location}</p>
                    <a
                      href={generatedShare.trackingUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#027EB5] underline break-all font-medium block pt-2"
                    >
                      {generatedShare.trackingUrl}
                    </a>
                  </div>
                </div>

                <div className="flex gap-3">
                  <a
                    href={generatedShare.whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 inline-flex items-center justify-center gap-2 rounded-full bg-[#D96B27] hover:bg-[#C25A1A] text-white font-semibold text-[14px] py-3 px-5"
                  >
                    <WhatsAppIcon className="w-4 h-4" />
                    Send on WhatsApp
                  </a>
                  <button
                    type="button"
                    onClick={() => handleCopy(generatedShare.trackingUrl, 'modal')}
                    className="inline-flex items-center gap-2 rounded-full border border-[#E8E4DE] px-5 py-3 text-[14px] font-semibold cursor-pointer"
                  >
                    {copiedId === 'modal' ? 'Copied' : 'Copy'}
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleCreateShare} className="flex-1 min-h-0 flex flex-col">
                {/* Search Bar */}
                <div className="shrink-0 px-6 pt-4 pb-3 space-y-2">
                  <div className="relative">
                    <Search className="w-4 h-4 text-[#78736D] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      autoFocus
                      value={propertySearch}
                      onChange={(e) => setPropertySearch(e.target.value)}
                      placeholder="Search by title, city, type, or price..."
                      className="w-full rounded-full border border-[#E8E4DE] bg-[#F7F5F2] pl-10 pr-9 py-2.5 text-[13.5px] outline-none focus:border-[#D96B27] focus:bg-white transition-colors"
                    />
                    {propertySearch && (
                      <button
                        type="button"
                        aria-label="Clear search"
                        onClick={() => setPropertySearch('')}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-[#78736D] hover:text-[#141311] cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Inset Scrollable Property Picker (built for 100+ listings) */}
                <div className="flex-1 min-h-[200px] max-h-[340px] overflow-y-auto kanso-scroll px-6 py-1 space-y-2">
                  {filteredShareProperties.length === 0 ? (
                    <div className="py-10 text-center text-[13px] text-[#78736D]">
                      No properties match &ldquo;{propertySearch}&rdquo;.
                    </div>
                  ) : (
                    filteredShareProperties.map((p) => {
                      const selected = p.id === propertyId;
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => setPropertyId(p.id)}
                          className={`w-full text-left flex items-center gap-3 rounded-2xl p-2.5 border transition-all cursor-pointer ${
                            selected
                              ? 'border-[#D96B27] bg-[#FBF3EE] shadow-[0_0_0_1px_rgba(217,107,39,0.2)]'
                              : 'border-[#E8E4DE] bg-white hover:border-[#141311]/30'
                          }`}
                        >
                          <img
                            src={p.image}
                            alt={p.title}
                            className="w-14 h-12 rounded-xl object-cover shrink-0 bg-[#141311]"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-bold text-[13.5px] text-[#141311] truncate">
                                {p.title}
                              </span>
                              <span className="text-[12.5px] font-bold text-[#D96B27] shrink-0 tabular-nums">
                                {p.price}
                              </span>
                            </div>
                            <p className="text-[11.5px] text-[#78736D] truncate mt-0.5">
                              {p.location} · {p.configuration}
                            </p>
                          </div>
                          <span
                            className={`w-5 h-5 shrink-0 rounded-full flex items-center justify-center border ${
                              selected
                                ? 'bg-[#D96B27] border-[#D96B27] text-white'
                                : 'border-[#D5CFC7]'
                            }`}
                          >
                            {selected && <Check className="w-3 h-3 stroke-[3]" />}
                          </span>
                        </button>
                      );
                    })
                  )}
                </div>

                {/* Fixed Footer */}
                <div className="shrink-0 px-6 py-4 border-t border-[#E8E4DE] bg-[#FBF9F6] space-y-3 mt-2">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11.5px] font-semibold text-[#5C5751] mb-1">
                        Sharing Advisor
                      </label>
                      <CustomSelect
                        ariaLabel="Sharing advisor"
                        value={agentId}
                        onChange={setAgentId}
                        options={agents.map((a) => ({ value: a.id, label: a.name }))}
                      />
                    </div>
                    <div>
                      <label className="block text-[11.5px] font-semibold text-[#5C5751] mb-1">
                        Expiry (days)
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={365}
                        value={expiryDays}
                        onChange={(e) => setExpiryDays(Number(e.target.value))}
                        className="w-full rounded-full border border-[#E8E4DE] bg-white px-4 py-2.5 text-[13.5px] tabular-nums outline-none focus:border-[#D96B27]"
                      />
                    </div>
                  </div>
                  {shareError && <p className="text-[12.5px] text-red-600">{shareError}</p>}
                  <button
                    type="submit"
                    disabled={sharing || !propertyId}
                    className="w-full py-3 rounded-full bg-[#D96B27] hover:bg-[#C25A1A] text-white font-semibold text-[14px] cursor-pointer disabled:opacity-60 transition-colors"
                  >
                    {sharing ? 'Generating...' : 'Generate Tracked WhatsApp Link'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      <ConfirmModal
        open={confirmDeleteOpen}
        title="Delete client profile?"
        description={`"${lead.name || lead.phone}" and their activity history will be permanently deleted.`}
        confirmLabel="Delete Client"
        busy={deleting}
        onConfirm={() => void handleDeleteLead()}
        onCancel={() => setConfirmDeleteOpen(false)}
      />
    </div>
  );
}
