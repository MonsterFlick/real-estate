'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Check,
  Copy,
  ExternalLink,
  Flame,
  MessageCircle,
  RefreshCw,
  RotateCcw,
  Share2,
  ShieldAlert,
  Sparkles,
  UserCheck,
  X,
} from 'lucide-react';
import { AGENTS, PROPERTIES } from '../data/realEstateData';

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
  share_id: string;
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
  interest_score: number;
  last_active_at: string;
  created_at: string;
  shares: ShareRecord[];
  sessions: SessionRecord[];
  events: EventRecord[];
}

const EVENT_LABELS: Record<string, string> = {
  property_opened: 'Opened shared property link',
  returning_visit: 'Returned to property (repeat visit)',
  time_spent: 'Spent active time viewing residence',
  gallery_interaction: 'Browsed photo gallery',
  floor_plan_viewed: 'Inspected floor plan levels',
  brochure_downloaded: 'Downloaded architectural brochure',
  emi_calculator_used: 'Used EMI financing calculator',
  property_favorited: 'Saved residence to favourites',
  property_compared: 'Compared with another residence',
  similar_property_viewed: 'Viewed similar residence',
  whatsapp_contact_clicked: 'Clicked WhatsApp advisor contact',
  site_visit_requested: 'Requested private site visit',
};

export function CrmDashboardClient() {
  const [configured, setConfigured] = useState(true);
  const [loading, setLoading] = useState(true);
  const [leads, setLeads] = useState<LeadRecord[]>([]);
  const [selectedLeadId, setSelectedLeadId] = useState<string | null>(null);

  // Share Modal state
  const [shareModalOpen, setShareModalOpen] = useState(false);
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
  } | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const loadLeads = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/crm/leads', { cache: 'no-store' });
      const data = await res.json();
      setConfigured(data.configured !== false);
      const nextLeads: LeadRecord[] = data.leads || [];
      setLeads(nextLeads);
      if (nextLeads.length > 0 && !selectedLeadId) {
        setSelectedLeadId(nextLeads[0].id);
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, [selectedLeadId]);

  useEffect(() => {
    void loadLeads();
  }, [loadLeads]);

  const handleCreateShare = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setShareError(null);
    try {
      const res = await fetch('/api/shares', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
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
        });
        setSelectedLeadId(data.leadId);
        void loadLeads();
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
    void loadLeads();
  };

  const handleCopy = (text: string, id: string) => {
    void navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  const selectedLead = leads.find((l) => l.id === selectedLeadId) || leads[0] || null;

  return (
    <div className="min-h-screen w-full bg-[#FBF9F6] text-[#141311]">
      {/* Top Bar */}
      <header className="w-full border-b border-[#E8E4DE] bg-white/80 backdrop-blur-md sticky top-0 z-30">
        <div className="max-w-[1680px] mx-auto px-6 sm:px-10 py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Link
              href="/"
              className="inline-flex items-center gap-2 rounded-full bg-[#F7F5F2] hover:bg-[#EFECE7] px-4 py-2 text-[13px] font-medium transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              Website
            </Link>
            <div>
              <span className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#D96B27]">
                <span className="w-2 h-2 rounded-full bg-[#D96B27]" />
                Kanso CRM
              </span>
              <h1 className="text-[20px] sm:text-[22px] font-bold tracking-[-0.02em]">
                Property Sharing &amp; Lead Timeline
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => void loadLeads()}
              className="inline-flex items-center gap-2 rounded-full border border-[#E8E4DE] bg-white hover:border-[#141311] px-4 py-2.5 text-[13px] font-medium transition-colors cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>

            <button
              type="button"
              onClick={() => {
                setGeneratedShare(null);
                setShareError(null);
                setShareModalOpen(true);
              }}
              className="inline-flex items-center gap-2 rounded-full bg-[#D96B27] hover:bg-[#C25A1A] text-white px-5 py-2.5 text-[13.5px] font-semibold shadow-sm transition-colors cursor-pointer"
            >
              <Share2 className="w-4 h-4" />
              Share on WhatsApp
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-[1680px] mx-auto px-6 sm:px-10 py-8 sm:py-10">
        {!configured && (
          <div className="mb-8 rounded-[24px] border border-[#F3DFD2] bg-[#FBF3EE] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <ShieldAlert className="w-5 h-5 text-[#D96B27] shrink-0 mt-0.5" />
              <div>
                <h2 className="font-bold text-[15px] text-[#141311]">
                  Connect Supabase to persist shares &amp; live lead timelines
                </h2>
                <p className="text-[13.5px] text-[#5C5751] mt-1">
                  Run <code className="font-mono bg-white px-1.5 py-0.5 rounded">supabase/schema.sql</code> in your Supabase SQL Editor and add{' '}
                  <code className="font-mono bg-white px-1.5 py-0.5 rounded">NEXT_PUBLIC_SUPABASE_URL</code> +{' '}
                  <code className="font-mono bg-white px-1.5 py-0.5 rounded">SUPABASE_SERVICE_ROLE_KEY</code> to{' '}
                  <code className="font-mono bg-white px-1.5 py-0.5 rounded">.env.local</code>.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Main 2-Column CRM Workspace */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Left 5 Cols: Lead List */}
          <div className="lg:col-span-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-[16px] font-bold">Tracked Leads ({leads.length})</h2>
              <span className="text-[12px] text-[#78736D]">Sorted by last active</span>
            </div>

            {leads.length === 0 ? (
              <div className="rounded-[26px] border border-[#E8E4DE] bg-white p-10 text-center">
                <Sparkles className="w-8 h-8 text-[#D96B27] mx-auto mb-3" />
                <p className="font-semibold text-[16px]">No tracked leads yet</p>
                <p className="mt-1.5 text-[13.5px] text-[#78736D]">
                  Click <strong>Share on WhatsApp</strong> to generate a unique tracked property link for a customer.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {leads.map((lead) => {
                  const isSelected = selectedLead?.id === lead.id;
                  return (
                    <button
                      key={lead.id}
                      type="button"
                      onClick={() => setSelectedLeadId(lead.id)}
                      className={`w-full text-left rounded-[22px] border p-5 transition-all cursor-pointer ${
                        isSelected
                          ? 'border-[#141311] bg-white shadow-[0_14px_34px_-16px_rgba(20,19,17,0.16)]'
                          : 'border-[#E8E4DE] bg-white hover:border-[#141311]/30'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="font-bold text-[16px] text-[#141311]">
                            {lead.name || lead.phone}
                          </div>
                          {lead.name && (
                            <div className="text-[13px] text-[#78736D] tabular-nums">{lead.phone}</div>
                          )}
                        </div>

                        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FBF3EE] text-[#D96B27] px-3 py-1 text-[12.5px] font-bold tabular-nums">
                          <Flame className="w-3.5 h-3.5" />
                          {lead.interest_score}
                        </span>
                      </div>

                      <div className="mt-4 pt-3 border-t border-[#E8E4DE] flex items-center justify-between text-[12px] text-[#78736D] tabular-nums">
                        <span>
                          {lead.shares.length} shared · {lead.sessions.length} sessions
                        </span>
                        <span>
                          Last active {new Date(lead.last_active_at).toLocaleDateString()}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Right 7 Cols: Selected Lead Timeline & Shared Links */}
          <div className="lg:col-span-7">
            {selectedLead ? (
              <div className="rounded-[28px] border border-[#E8E4DE] bg-white p-6 sm:p-8 space-y-8">
                {/* Lead Header */}
                <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-[#E8E4DE]">
                  <div>
                    <span className="text-[11.5px] font-semibold uppercase tracking-wider text-[#D96B27]">
                      Lead Profile
                    </span>
                    <h2 className="text-[24px] font-bold mt-1">
                      {selectedLead.name || selectedLead.phone}
                    </h2>
                    <p className="text-[13.5px] text-[#78736D] tabular-nums">
                      {selectedLead.phone} · Last active{' '}
                      {new Date(selectedLead.last_active_at).toLocaleString()}
                    </p>
                  </div>

                  <div className="rounded-[20px] bg-[#141311] text-white px-5 py-3 text-right tabular-nums">
                    <div className="text-[11px] uppercase tracking-wider text-white/60">
                      Interest Score
                    </div>
                    <div className="text-[28px] font-bold text-[#E88446] leading-tight">
                      {selectedLead.interest_score}
                    </div>
                  </div>
                </div>

                {/* Shared Property Links */}
                <div>
                  <h3 className="text-[15px] font-bold mb-3">
                    Shared Property Links ({selectedLead.shares.length})
                  </h3>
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
                          <div>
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
                              Shared by {agent?.name || share.agent_id} · Opened {share.open_count}x ·
                              Expires {new Date(share.expires_at).toLocaleDateString()}
                            </p>
                          </div>

                          <div className="flex items-center gap-2 flex-wrap">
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
                                  Copy URL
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
                </div>

                {/* Sessions & Returning Visitor Signals */}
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

                {/* Activity Timeline */}
                <div>
                  <h3 className="text-[15px] font-bold mb-4">
                    Activity Timeline ({selectedLead.events.length})
                  </h3>
                  {selectedLead.events.length === 0 ? (
                    <p className="text-[13.5px] text-[#78736D]">
                      Waiting for customer to open the shared link.
                    </p>
                  ) : (
                    <div className="relative pl-5 border-l-2 border-[#E8E4DE] space-y-4">
                      {selectedLead.events.map((ev) => {
                        const prop = PROPERTIES.find((p) => p.id === ev.property_id);
                        return (
                          <div key={ev.id} className="relative">
                            <span className="absolute -left-[25px] top-1.5 w-2.5 h-2.5 rounded-full bg-[#D96B27] ring-4 ring-white" />
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="font-semibold text-[14px] text-[#141311]">
                                {EVENT_LABELS[ev.event_type] || ev.event_type}
                              </span>
                              <div className="flex items-center gap-2 tabular-nums">
                                {ev.score_delta > 0 && (
                                  <span className="text-[11.5px] font-bold text-[#D96B27] bg-[#FBF3EE] px-2 py-0.5 rounded-full">
                                    +{ev.score_delta} pts
                                  </span>
                                )}
                                <span className="text-[12px] text-[#78736D]">
                                  {new Date(ev.created_at).toLocaleString()}
                                </span>
                              </div>
                            </div>
                            <p className="text-[12.5px] text-[#78736D] mt-0.5">
                              {prop?.title || ev.property_id}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="rounded-[28px] border border-[#E8E4DE] bg-white p-12 text-center text-[#78736D]">
                Select a lead on the left to inspect their activity timeline.
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Share on WhatsApp Modal */}
      {shareModalOpen && (
        <div
          onClick={() => setShareModalOpen(false)}
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-[28px] bg-white p-7 sm:p-8 shadow-2xl border border-[#E8E4DE]"
          >
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-[22px] font-bold tracking-[-0.02em]">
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
                <div className="rounded-[18px] bg-[#F7F5F2] p-4 text-[13px] whitespace-pre-wrap text-[#141311] border border-[#E8E4DE]">
                  {generatedShare.message}
                </div>

                <div className="flex flex-col sm:flex-row gap-3">
                  <a
                    href={generatedShare.whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 inline-flex items-center justify-center gap-2 rounded-full bg-[#D96B27] hover:bg-[#C25A1A] text-white font-semibold text-[14px] py-3 px-5 transition-colors"
                  >
                    <MessageCircle className="w-4 h-4" />
                    Open WhatsApp
                  </a>

                  <button
                    type="button"
                    onClick={() => handleCopy(generatedShare.trackingUrl, 'modal')}
                    className="inline-flex items-center justify-center gap-2 rounded-full border border-[#E8E4DE] px-5 py-3 text-[14px] font-semibold cursor-pointer"
                  >
                    {copiedId === 'modal' ? (
                      <>
                        <Check className="w-4 h-4 text-emerald-600" />
                        Copied Link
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
                    Customer Phone Number *
                  </label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+1 310 555 0199 or 9876543210"
                    className="w-full rounded-full border border-[#E8E4DE] bg-[#F7F5F2] px-4 py-2.5 text-[14px] focus:outline-none focus:border-[#141311]"
                  />
                </div>

                <div>
                  <label className="block text-[12.5px] font-semibold mb-1.5">
                    Customer Name (optional)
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
                  <select
                    value={propertyId}
                    onChange={(e) => setPropertyId(e.target.value)}
                    className="w-full rounded-full border border-[#E8E4DE] bg-[#F7F5F2] px-4 py-2.5 text-[14px]"
                  >
                    {PROPERTIES.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.title} ({p.price})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[12.5px] font-semibold mb-1.5">
                      Sharing Agent
                    </label>
                    <select
                      value={agentId}
                      onChange={(e) => setAgentId(e.target.value)}
                      className="w-full rounded-full border border-[#E8E4DE] bg-[#F7F5F2] px-4 py-2.5 text-[14px]"
                    >
                      {AGENTS.map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.name}
                        </option>
                      ))}
                    </select>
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
    </div>
  );
}
