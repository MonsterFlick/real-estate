'use client';

import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, X } from 'lucide-react';

interface ConfirmModalProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export default function ConfirmModal({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  destructive = true,
  busy = false,
  onConfirm,
  onCancel,
}: ConfirmModalProps) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          onClick={() => !busy && onCancel()}
          className="fixed inset-0 z-[95] flex items-center justify-center bg-[#141311]/55 p-4 backdrop-blur-sm"
        >
          <motion.div
            initial={{ opacity: 0, y: 12, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.96 }}
            transition={{ duration: 0.22, ease: [0.19, 1, 0.22, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-3xl border border-[#141311]/10 bg-[#FBF9F6] p-6 shadow-[0_28px_70px_-20px_rgba(20,19,17,0.45)]"
          >
            <div className="flex items-start justify-between gap-4">
              <div
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl ${
                  destructive ? 'bg-red-50 text-red-600' : 'bg-[#D96B27]/12 text-[#D96B27]'
                }`}
              >
                <AlertTriangle className="h-5 w-5" />
              </div>
              <button
                type="button"
                disabled={busy}
                onClick={onCancel}
                aria-label="Close modal"
                className="rounded-full p-1.5 text-[#141311]/45 transition hover:bg-[#141311]/6 hover:text-[#141311]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <h3 className="mt-4 text-lg font-semibold tracking-tight text-[#141311]">{title}</h3>
            <p className="mt-2 text-sm leading-relaxed text-[#141311]/65">{description}</p>

            <div className="mt-6 flex flex-wrap justify-end gap-2.5">
              <button
                type="button"
                disabled={busy}
                onClick={onCancel}
                className="rounded-full border border-[#141311]/12 bg-white px-4 py-2 text-xs font-semibold text-[#141311]/75 transition hover:bg-[#141311]/5 disabled:opacity-50"
              >
                {cancelLabel}
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={onConfirm}
                className={`rounded-full px-5 py-2 text-xs font-semibold text-white transition disabled:opacity-60 ${
                  destructive
                    ? 'bg-red-600 hover:bg-red-700'
                    : 'bg-[#141311] hover:bg-[#2A2622]'
                }`}
              >
                {busy ? 'Please wait...' : confirmLabel}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
