'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, MapPin, BedDouble, Bath, Maximize2, Check, Heart } from 'lucide-react';
import type { Property } from '../data/realEstateData';

interface PropertyModalProps {
  property: Property | null;
  isSaved: boolean;
  onToggleSave: (id: string) => void;
  onClose: () => void;
}

export function PropertyModal({
  property,
  isSaved,
  onToggleSave,
  onClose,
}: PropertyModalProps) {
  const [tourRequested, setTourRequested] = useState(false);

  useEffect(() => {
    setTourRequested(false);
  }, [property?.id]);

  return (
    <AnimatePresence>
      {property && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={onClose}
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl rounded-[28px] bg-white overflow-hidden shadow-2xl border border-[#E8E4DE]"
          >
            <div className="relative aspect-[16/9] bg-[#141311]">
              <img
                src={property.image}
                alt={property.title}
                className="w-full h-full object-cover"
              />
              <button
                type="button"
                aria-label="Close modal"
                onClick={onClose}
                className="absolute top-4 right-4 w-10 h-10 rounded-full bg-black/45 hover:bg-black/70 text-white backdrop-blur-md flex items-center justify-center transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
              <div className="absolute bottom-4 left-5 bg-[#141311]/85 backdrop-blur-md text-white px-4 py-1.5 rounded-full text-[13px] font-medium">
                {property.architect} · {property.yearBuilt}
              </div>
            </div>

            <div className="p-6 sm:p-8">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div>
                  <h3 className="text-[24px] font-bold tracking-[-0.02em] text-[#141311]">
                    {property.title}
                  </h3>
                  <p className="mt-1 inline-flex items-center gap-1.5 text-[14px] text-[#78736D]">
                    <MapPin className="w-4 h-4 text-[#141311]" />
                    {property.location}
                  </p>
                </div>
                <div className="text-[24px] font-bold tracking-[-0.02em] text-[#141311] tabular-nums">
                  {property.price}
                </div>
              </div>

              <div className="mt-5 flex flex-wrap items-center gap-6 py-3.5 border-y border-[#E8E4DE] text-[13.5px] text-[#141311] tabular-nums">
                <span className="inline-flex items-center gap-2">
                  <BedDouble className="w-4 h-4 text-[#78736D]" />
                  {property.beds} Bedrooms
                </span>
                <span className="inline-flex items-center gap-2">
                  <Bath className="w-4 h-4 text-[#78736D]" />
                  {property.baths} Bathrooms
                </span>
                <span className="inline-flex items-center gap-2">
                  <Maximize2 className="w-4 h-4 text-[#78736D]" />
                  {property.sqft.toLocaleString()} sq ft
                </span>
              </div>

              <p className="mt-5 text-[14.5px] leading-[1.6] text-[#66615B]">
                {property.description}
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.97 }}
                  onClick={() => setTourRequested(true)}
                  disabled={tourRequested}
                  className={`flex-1 min-w-[200px] py-3 px-6 rounded-full font-semibold text-[14px] inline-flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                    tourRequested
                      ? 'bg-[#141311] text-white'
                      : 'bg-[#D96B27] hover:bg-[#C25A1A] text-white'
                  }`}
                >
                  {tourRequested ? (
                    <>
                      <Check className="w-4 h-4 text-[#E88446]" />
                      Private tour requested
                    </>
                  ) : (
                    'Request Private Tour'
                  )}
                </motion.button>

                <motion.button
                  type="button"
                  whileTap={{ scale: 0.95 }}
                  onClick={() => onToggleSave(property.id)}
                  className={`py-3 px-5 rounded-full border text-[14px] font-medium inline-flex items-center gap-2 transition-colors cursor-pointer ${
                    isSaved
                      ? 'border-[#141311] bg-[#141311] text-white'
                      : 'border-[#E8E4DE] hover:border-[#141311] text-[#141311]'
                  }`}
                >
                  <Heart className={`w-4 h-4 ${isSaved ? 'fill-[#D96B27] text-[#D96B27]' : ''}`} />
                  {isSaved ? 'Saved' : 'Save'}
                </motion.button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

interface AuthModalProps {
  isOpen: boolean;
  initialAgent?: string;
  onClose: () => void;
}

export function AuthModal({ isOpen, initialAgent, onClose }: AuthModalProps) {
  const [email, setEmail] = useState('');
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setSubmitted(false);
    }
  }, [isOpen]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubmitted(true);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={onClose}
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-[28px] bg-white p-7 sm:p-8 shadow-2xl border border-[#E8E4DE]"
          >
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-2 text-[18px] font-bold tracking-tight text-[#141311]">
                <span className="w-2 h-2 rounded-full bg-[#D96B27]" />
                Kanso
              </span>
              <button
                type="button"
                aria-label="Close modal"
                onClick={onClose}
                className="w-9 h-9 rounded-full bg-[#F7F5F2] hover:bg-[#EAE5DD] text-[#141311] flex items-center justify-center transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {submitted ? (
              <div className="mt-6 py-4">
                <div className="w-11 h-11 rounded-full bg-[#D96B27] text-white flex items-center justify-center mb-4">
                  <Check className="w-5 h-5 stroke-[2.5]" />
                </div>
                <h3 className="text-[22px] font-bold tracking-[-0.02em] text-[#141311]">
                  You&apos;re on the list
                </h3>
                <p className="mt-2 text-[14px] text-[#78736D] leading-relaxed">
                  {initialAgent
                    ? `${initialAgent} will reach out to ${email} with private showing times.`
                    : `We sent private portfolio access and showing availability to ${email}.`}
                </p>
                <button
                  type="button"
                  onClick={onClose}
                  className="mt-6 w-full py-3 rounded-full bg-[#141311] text-white font-semibold text-[14px] cursor-pointer"
                >
                  Done
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="mt-6">
                <h3 className="text-[24px] font-bold tracking-[-0.02em] text-[#141311]">
                  {initialAgent ? `Connect with ${initialAgent}` : 'Book a Private Consultation'}
                </h3>
                <p className="mt-1.5 text-[14px] text-[#78736D]">
                  Enter your email to schedule a private architectural tour or request disclosures.
                </p>

                <div className="mt-6">
                  <label
                    htmlFor="modal-email"
                    className="block text-[12.5px] font-medium text-[#141311] mb-1.5"
                  >
                    Email address
                  </label>
                  <input
                    id="modal-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@domain.com"
                    className="w-full rounded-full border border-[#E8E4DE] bg-[#F7F5F2] px-5 py-3 text-[14px] text-[#141311] placeholder:text-[#A09A92] focus:outline-none focus:border-[#141311] transition-colors"
                  />
                </div>

                <motion.button
                  type="submit"
                  whileTap={{ scale: 0.98 }}
                  className="mt-5 w-full py-3 rounded-full bg-[#D96B27] hover:bg-[#C25A1A] text-white font-semibold text-[14px] transition-colors cursor-pointer"
                >
                  Request Consultation
                </motion.button>
              </form>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
