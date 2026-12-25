'use client';

import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, ChevronDown } from 'lucide-react';

export interface SelectOption {
  value: string;
  label: string;
  sublabel?: string;
}

interface CustomSelectProps {
  id?: string;
  ariaLabel?: string;
  value: string;
  onChange: (value: string) => void;
  options: SelectOption[];
  variant?: 'light' | 'dark' | 'bare-dark';
  className?: string;
  menuAlign?: 'left' | 'right';
}

export function CustomSelect({
  id,
  ariaLabel,
  value,
  onChange,
  options,
  variant = 'light',
  className = '',
  menuAlign = 'left',
}: CustomSelectProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  const selected = options.find((opt) => opt.value === value) || options[0];

  useEffect(() => {
    if (!open) return;

    const handleClickOutside = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [open]);

  const isDark = variant === 'dark' || variant === 'bare-dark';

  const triggerStyles =
    variant === 'bare-dark'
      ? 'bg-transparent text-white text-[14px] font-medium px-0 py-0.5 hover:text-[#E88446]'
      : variant === 'dark'
        ? 'bg-[#23201C] hover:bg-[#2E2A25] text-white text-[13.5px] font-medium rounded-full px-4 py-2.5 border border-white/10'
        : 'bg-[#F7F5F2] hover:bg-[#EFECE7] text-[#141311] text-[13px] font-medium rounded-full px-4 py-2.5 border border-[#E8E4DE]';

  const menuStyles = isDark
    ? 'bg-[#181614]/98 backdrop-blur-xl border border-white/12 text-white shadow-[0_24px_60px_-14px_rgba(0,0,0,0.65)]'
    : 'bg-white border border-[#E8E4DE] text-[#141311] shadow-[0_20px_50px_-14px_rgba(20,19,17,0.18)]';

  return (
    <div ref={rootRef} className={`relative ${className}`}>
      <button
        id={id}
        type="button"
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className={`w-full flex items-center justify-between gap-2 transition-colors cursor-pointer focus:outline-none ${triggerStyles}`}
      >
        <span className="truncate">{selected?.label ?? value}</span>
        <ChevronDown
          className={`w-4 h-4 shrink-0 transition-transform duration-200 ${
            open ? 'rotate-180' : ''
          } ${isDark ? 'text-white/60' : 'text-[#78736D]'}`}
        />
      </button>

      <AnimatePresence>
        {open && (
          <motion.ul
            role="listbox"
            initial={{ opacity: 0, y: 6, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.98 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            className={`absolute z-50 mt-2 min-w-[180px] w-full max-h-64 overflow-y-auto rounded-[20px] p-1.5 ${
              menuAlign === 'right' ? 'right-0' : 'left-0'
            } ${menuStyles}`}
          >
            {options.map((opt) => {
              const isActive = opt.value === value;
              return (
                <li key={opt.value} role="option" aria-selected={isActive}>
                  <button
                    type="button"
                    onClick={() => {
                      onChange(opt.value);
                      setOpen(false);
                    }}
                    className={`w-full flex items-center justify-between gap-3 rounded-[14px] px-3.5 py-2.5 text-left text-[13px] transition-colors cursor-pointer ${
                      isDark
                        ? isActive
                          ? 'bg-[#D96B27]/20 text-[#E88446] font-semibold'
                          : 'text-white/85 hover:bg-white/10'
                        : isActive
                          ? 'bg-[#FBF3EE] text-[#D96B27] font-semibold'
                          : 'text-[#141311] hover:bg-[#F7F5F2]'
                    }`}
                  >
                    <span className="min-w-0 truncate">
                      <span className="block truncate">{opt.label}</span>
                      {opt.sublabel && (
                        <span
                          className={`block text-[11px] font-normal truncate ${
                            isDark ? 'text-white/50' : 'text-[#78736D]'
                          }`}
                        >
                          {opt.sublabel}
                        </span>
                      )}
                    </span>
                    {isActive && <Check className="w-3.5 h-3.5 shrink-0" />}
                  </button>
                </li>
              );
            })}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  );
}
