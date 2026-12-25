'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Pencil, Phone, Plus, RefreshCw, Trash2, X } from 'lucide-react';
import { AGENTS, type AgentProfile } from '../data/realEstateData';
import FileUploadZone from './FileUploadZone';
import ConfirmModal from './ConfirmModal';
import { useToast } from './ToastProvider';

const EMPTY_AGENT: AgentProfile = {
  id: '',
  name: '',
  role: 'Senior Advisor',
  region: 'Mumbai & Alibaug',
  volume: '₹0 Cr+',
  deals: 0,
  phone: '+91 98200 00000',
  image: '',
  bio: '',
};

export function CrmAgentsClient() {
  const toast = useToast();
  const [agents, setAgents] = useState<AgentProfile[]>(AGENTS);
  const [fromDb, setFromDb] = useState(false);
  const [loading, setLoading] = useState(true);
  const [modalMode, setModalMode] = useState<'create' | 'edit' | null>(null);
  const [form, setForm] = useState<AgentProfile>(EMPTY_AGENT);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<AgentProfile | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadAgents = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/crm/agents', { cache: 'no-store' });
      const data = await res.json();
      if (Array.isArray(data.agents)) {
        setAgents(data.agents);
      }
      setFromDb(Boolean(data.fromDb));
    } catch {
      toast.error('Could not load advisors.');
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    void loadAgents();
  }, [loadAgents]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!form.name.trim()) {
      toast.error('Advisor name is required.');
      return;
    }
    setSaving(true);
    try {
      const res = await fetch('/api/crm/agents', {
        method: modalMode === 'create' ? 'POST' : 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          image: form.image || '/images/hero-villa.jpg',
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || 'Could not save advisor.');
        return;
      }
      toast.success(modalMode === 'create' ? 'Advisor added.' : 'Advisor updated.');
      setModalMode(null);
      void loadAgents();
    } catch {
      toast.error('Network error while saving advisor.');
    } finally {
      setSaving(false);
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/crm/agents?id=${encodeURIComponent(deleteTarget.id)}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || 'Could not delete advisor.');
        return;
      }
      toast.success(`Removed "${deleteTarget.name}".`);
      setDeleteTarget(null);
      void loadAgents();
    } catch {
      toast.error('Network error while deleting advisor.');
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-10 py-8 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="text-[11.5px] font-semibold uppercase tracking-[0.14em] text-[#D96B27]">
            Advisory Team
          </span>
          <h1 className="text-[28px] sm:text-[34px] font-bold tracking-[-0.025em] mt-1">
            Advisors ({agents.length})
          </h1>
          {!fromDb && (
            <p className="text-[12.5px] text-[#78736D] mt-1">
              Showing seeded defaults — run the updated <code>supabase/schema.sql</code> to manage advisors in Supabase.
            </p>
          )}
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => void loadAgents()}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#E8E4DE] bg-white px-4 py-2 text-[13px] font-medium cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <button
            type="button"
            onClick={() => {
              setForm(EMPTY_AGENT);
              setModalMode('create');
            }}
            className="inline-flex items-center gap-2 rounded-full bg-[#D96B27] hover:bg-[#C25A1A] text-white px-5 py-2 text-[13.5px] font-semibold cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Add Advisor
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {agents.map((agent) => (
          <div
            key={agent.id}
            className="h-full rounded-[26px] border border-[#E8E4DE] bg-white overflow-hidden flex flex-col"
          >
            <div className="aspect-[16/11] bg-[#141311] relative overflow-hidden">
              <img src={agent.image} alt={agent.name} className="w-full h-full object-cover object-top" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-transparent to-transparent" />
              <div className="absolute bottom-3 left-4 right-4 text-white">
                <p className="text-[19px] font-bold leading-tight truncate">{agent.name}</p>
                <p className="text-[12px] text-white/80 truncate">{agent.role}</p>
              </div>
            </div>

            <div className="p-5 flex-1 flex flex-col gap-3">
              <div className="grid grid-cols-2 gap-3 text-[12.5px]">
                <div className="rounded-xl bg-[#FBF9F6] px-3 py-2">
                  <p className="text-[10.5px] uppercase tracking-wider text-[#78736D]">Volume</p>
                  <p className="font-bold text-[#141311] mt-0.5">{agent.volume}</p>
                </div>
                <div className="rounded-xl bg-[#FBF9F6] px-3 py-2">
                  <p className="text-[10.5px] uppercase tracking-wider text-[#78736D]">Closed</p>
                  <p className="font-bold text-[#141311] mt-0.5">{agent.deals} deals</p>
                </div>
              </div>

              <div className="text-[13px] text-[#5C5751] space-y-1">
                <p className="truncate">{agent.region}</p>
                <p className="inline-flex items-center gap-1.5 text-[#141311] font-medium">
                  <Phone className="w-3.5 h-3.5 text-[#D96B27]" />
                  {agent.phone}
                </p>
              </div>

              <div className="mt-auto pt-3 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setForm(agent);
                    setModalMode('edit');
                  }}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-full bg-[#141311] hover:bg-[#D96B27] text-white text-[13px] font-semibold py-2.5 transition-colors cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  Edit Advisor
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(agent)}
                  aria-label={`Delete ${agent.name}`}
                  className="inline-flex items-center justify-center rounded-full border border-red-100 bg-red-50 hover:bg-red-100 text-red-700 px-3.5 py-2.5 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Add / Edit Advisor Modal */}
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
                {modalMode === 'create' ? 'Add Advisor' : 'Edit Advisor'}
              </h2>
              <button
                type="button"
                onClick={() => setModalMode(null)}
                className="w-9 h-9 rounded-full bg-[#F7F5F2] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[12px] font-semibold mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full rounded-xl border border-[#E8E4DE] bg-[#F7F5F2] px-3.5 py-2 text-[14px]"
                />
              </div>
              <div>
                <label className="block text-[12px] font-semibold mb-1">Role</label>
                <input
                  type="text"
                  value={form.role}
                  onChange={(e) => setForm({ ...form, role: e.target.value })}
                  className="w-full rounded-xl border border-[#E8E4DE] bg-[#F7F5F2] px-3.5 py-2 text-[14px]"
                />
              </div>
              <div>
                <label className="block text-[12px] font-semibold mb-1">Region</label>
                <input
                  type="text"
                  value={form.region}
                  onChange={(e) => setForm({ ...form, region: e.target.value })}
                  className="w-full rounded-xl border border-[#E8E4DE] bg-[#F7F5F2] px-3.5 py-2 text-[14px]"
                />
              </div>
              <div>
                <label className="block text-[12px] font-semibold mb-1">Phone / WhatsApp</label>
                <input
                  type="text"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  className="w-full rounded-xl border border-[#E8E4DE] bg-[#F7F5F2] px-3.5 py-2 text-[14px]"
                />
              </div>
              <div>
                <label className="block text-[12px] font-semibold mb-1">Volume (e.g., ₹420 Cr+)</label>
                <input
                  type="text"
                  value={form.volume}
                  onChange={(e) => setForm({ ...form, volume: e.target.value })}
                  className="w-full rounded-xl border border-[#E8E4DE] bg-[#F7F5F2] px-3.5 py-2 text-[14px]"
                />
              </div>
              <div>
                <label className="block text-[12px] font-semibold mb-1">Deals Closed</label>
                <input
                  type="number"
                  min={0}
                  value={form.deals}
                  onChange={(e) => setForm({ ...form, deals: Number(e.target.value) })}
                  className="w-full rounded-xl border border-[#E8E4DE] bg-[#F7F5F2] px-3.5 py-2 text-[14px]"
                />
              </div>
            </div>

            <div>
              <label className="block text-[12px] font-semibold mb-1">Short Bio</label>
              <textarea
                rows={2}
                value={form.bio || ''}
                onChange={(e) => setForm({ ...form, bio: e.target.value })}
                className="w-full rounded-xl border border-[#E8E4DE] bg-[#F7F5F2] px-3.5 py-2 text-[13.5px]"
              />
            </div>

            <FileUploadZone
              label="Portrait Photo"
              hint="Upload a portrait directly to Supabase Storage."
              folder="agents"
              accept="image/jpeg,image/png,image/webp"
              multiple={false}
              mode="image"
              urls={form.image ? [form.image] : []}
              onChange={(nextUrls) => setForm({ ...form, image: nextUrls[0] || '' })}
            />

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
                {saving ? 'Saving...' : modalMode === 'create' ? 'Create Advisor' : 'Save Changes'}
              </button>
            </div>
          </form>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Remove advisor?"
        description={`"${deleteTarget?.name || ''}" will be removed from your Advisory Team.`}
        confirmLabel="Remove Advisor"
        busy={deleting}
        onConfirm={() => void confirmDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
