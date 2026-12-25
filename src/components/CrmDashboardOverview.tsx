'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowUpRight,
  Building2,
  CalendarCheck,
  Link2,
  RefreshCw,
  Users,
} from 'lucide-react';
import { PROPERTIES } from '../data/realEstateData';
import { LEAD_STATUS_OPTIONS } from '../lib/scoring';

interface LeadSummary {
  id: string;
  phone: string;
  name: string | null;
  status?: string;
  last_active_at: string;
  shares: { id: string; property_id: string; expires_at: string; revoked_at: string | null }[];
  events: {
    id: string;
    property_id: string;
    event_type: string;
    metadata: Record<string, unknown>;
    created_at: string;
  }[];
}

const EVENT_LABELS: Record<string, string> = {
  property_opened: 'Opened property link',
  returning_visit: 'Repeat visit',
  time_spent: 'Active viewing',
  gallery_interaction: 'Browsed gallery',
  floor_plan_viewed: 'Viewed floor plan',
  brochure_downloaded: 'Downloaded brochure',
  emi_calculator_used: 'Used EMI calculator',
  property_favorited: 'Saved favourite',
  property_compared: 'Compared residence',
  similar_property_viewed: 'Viewed similar residence',
  whatsapp_contact_clicked: 'Clicked WhatsApp',
  site_visit_requested: 'Booked site visit',
  inquiry_submitted: 'Submitted inquiry',
};

export function CrmDashboardOverview() {
  const [leads, setLeads] = useState<LeadSummary[]>([]);
  const [propertyCount, setPropertyCount] = useState(PROPERTIES.length);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [leadsRes, propsRes] = await Promise.all([
        fetch('/api/crm/leads', { cache: 'no-store' }),
        fetch('/api/crm/properties', { cache: 'no-store' }),
      ]);
      const leadsData = await leadsRes.json();
      const propsData = await propsRes.json();
      setLeads(leadsData.leads || []);
      if (Array.isArray(propsData.properties)) {
        setPropertyCount(propsData.properties.length);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
    const onFocus = () => void loadData();
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, [loadData]);

  const activeSharesCount = leads
    .flatMap((l) => l.shares)
    .filter((s) => !s.revoked_at && new Date(s.expires_at).getTime() > Date.now()).length;

  const siteVisitLeads = leads.filter((l) => l.status === 'site_visit_booked');

  const recentEvents = leads
    .flatMap((l) =>
      l.events.map((ev) => ({
        ...ev,
        leadId: l.id,
        leadName: l.name || l.phone,
      })),
    )
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    .slice(0, 8);

  const getStatusMeta = (status?: string) =>
    LEAD_STATUS_OPTIONS.find((opt) => opt.value === status) || LEAD_STATUS_OPTIONS[0];

  return (
    <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-10 py-8 space-y-8">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="text-[11.5px] font-semibold uppercase tracking-[0.14em] text-[#D96B27]">
            Overview
          </span>
          <h1 className="text-[28px] sm:text-[34px] font-bold tracking-[-0.025em] mt-1">
            CRM Dashboard
          </h1>
        </div>
        <button
          type="button"
          onClick={() => void loadData()}
          className="inline-flex items-center gap-2 rounded-full border border-[#E8E4DE] bg-white hover:border-[#141311] px-4 py-2 text-[13px] font-medium cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
        <Link
          href="/crm/leads"
          className="rounded-[24px] border border-[#E8E4DE] bg-white p-5 sm:p-6 hover:border-[#141311]/30 transition-colors"
        >
          <div className="flex items-center justify-between text-[#78736D]">
            <span className="text-[12.5px] font-semibold">Total Leads</span>
            <Users className="w-4 h-4 text-[#D96B27]" />
          </div>
          <div className="mt-3 text-[34px] font-bold tabular-nums">{leads.length}</div>
        </Link>

        <Link
          href="/crm/leads?status=site_visit_booked"
          className="rounded-[24px] border border-[#E8E4DE] bg-white p-5 sm:p-6 hover:border-[#141311]/30 transition-colors"
        >
          <div className="flex items-center justify-between text-[#78736D]">
            <span className="text-[12.5px] font-semibold">Site Visits</span>
            <CalendarCheck className="w-4 h-4 text-[#D96B27]" />
          </div>
          <div className="mt-3 text-[34px] font-bold tabular-nums">{siteVisitLeads.length}</div>
        </Link>

        <div className="rounded-[24px] border border-[#E8E4DE] bg-white p-5 sm:p-6">
          <div className="flex items-center justify-between text-[#78736D]">
            <span className="text-[12.5px] font-semibold">Active Share Links</span>
            <Link2 className="w-4 h-4 text-[#D96B27]" />
          </div>
          <div className="mt-3 text-[34px] font-bold tabular-nums">{activeSharesCount}</div>
        </div>

        <Link
          href="/crm/properties"
          className="rounded-[24px] border border-[#E8E4DE] bg-white p-5 sm:p-6 hover:border-[#141311]/30 transition-colors"
        >
          <div className="flex items-center justify-between text-[#78736D]">
            <span className="text-[12.5px] font-semibold">Properties</span>
            <Building2 className="w-4 h-4 text-[#D96B27]" />
          </div>
          <div className="mt-3 text-[34px] font-bold tabular-nums">{propertyCount}</div>
        </Link>
      </div>

      {/* 2-Column Content: Site Visits & Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Site Visits */}
        <div className="lg:col-span-5 rounded-[28px] border border-[#E8E4DE] bg-white p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-[16px] font-bold">Site Visits Booked</h2>
            <Link
              href="/crm/leads"
              className="text-[12.5px] font-semibold text-[#D96B27] hover:underline"
            >
              All leads
            </Link>
          </div>
          {siteVisitLeads.length === 0 ? (
            <p className="text-[13.5px] text-[#78736D] py-4">
              No site visits booked yet.
            </p>
          ) : (
            <div className="space-y-3">
              {siteVisitLeads.slice(0, 5).map((lead) => {
                const statusMeta = getStatusMeta(lead.status);
                return (
                  <Link
                    key={lead.id}
                    href={`/crm/leads/${lead.id}`}
                    className="flex items-center justify-between gap-3 rounded-[18px] border border-[#E8E4DE] bg-[#FBF9F6] p-4 hover:border-[#141311]/30 transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="font-bold text-[14.5px] truncate">
                        {lead.name || 'Unnamed Client'}
                      </div>
                      <div className="text-[12.5px] text-[#78736D] tabular-nums">{lead.phone}</div>
                    </div>
                    <span
                      className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full border shrink-0 ${statusMeta.color}`}
                    >
                      {statusMeta.label}
                    </span>
                  </Link>
                );
              })}
            </div>
          )}
        </div>

        {/* Recent Client Activity */}
        <div className="lg:col-span-7 rounded-[28px] border border-[#E8E4DE] bg-white p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-[16px] font-bold">Recent Activity</h2>
            <Link
              href="/crm/leads"
              className="text-[12.5px] font-semibold text-[#D96B27] hover:underline"
            >
              View clients
            </Link>
          </div>
          {recentEvents.length === 0 ? (
            <p className="text-[13.5px] text-[#78736D] py-4">
              No activity recorded yet. Open a lead to share a tracked WhatsApp link.
            </p>
          ) : (
            <div className="divide-y divide-[#EFECE7]">
              {recentEvents.map((ev) => {
                const targetId =
                  typeof ev.metadata?.targetPropertyId === 'string'
                    ? ev.metadata.targetPropertyId
                    : ev.property_id;
                const prop = PROPERTIES.find((p) => p.id === targetId);
                return (
                  <Link
                    key={ev.id}
                    href={`/crm/leads/${ev.leadId}`}
                    className="py-3 flex items-center justify-between gap-3 hover:bg-[#FBF9F6] px-2 -mx-2 rounded-[14px] transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="text-[13.5px] font-semibold text-[#141311] truncate">
                        {ev.leadName} · {EVENT_LABELS[ev.event_type] || ev.event_type}
                      </div>
                      <div className="text-[12px] text-[#78736D] truncate">
                        {prop?.title || targetId} · {new Date(ev.created_at).toLocaleString()}
                      </div>
                    </div>
                    <ArrowUpRight className="w-4 h-4 text-[#78736D] shrink-0" />
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
