'use client';

import React from 'react';
import { WhatsAppIcon } from './WhatsAppIcon';

interface FloatingWhatsAppButtonProps {
  phone?: string;
  advisorName?: string;
  message?: string;
}

export default function FloatingWhatsAppButton({
  phone = '+919820144120',
  advisorName = 'Kanso Advisory',
  message = 'Hello Kanso Advisory, I would like to inquire about your architectural residences.',
}: FloatingWhatsAppButtonProps) {
  const digits = phone.replace(/\D/g, '') || '919820144120';
  const href = `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`Chat with ${advisorName} on WhatsApp`}
      title={`Chat with ${advisorName} on WhatsApp`}
      className="fixed bottom-24 right-5 z-40 inline-flex h-12 w-12 items-center justify-center rounded-full bg-[#25D366] text-white shadow-[0_14px_34px_-10px_rgba(37,211,102,0.7)] transition hover:scale-105 hover:bg-[#1ebe5a] active:scale-95 sm:bottom-6 sm:right-6"
    >
      <WhatsAppIcon className="h-6 w-6" />
    </a>
  );
}
