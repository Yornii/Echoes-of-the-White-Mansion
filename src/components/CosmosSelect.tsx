import React, { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';

export interface CosmosSelectOption {
  value: string;
  label: string;
}

interface CosmosSelectProps {
  value: string;
  options: CosmosSelectOption[];
  onChange: (value: string) => void;
  placeholder?: string;
  ariaLabel?: string;
}

export const CosmosSelect: React.FC<CosmosSelectProps> = ({
  value,
  options,
  onChange,
  placeholder = 'Select…',
  ariaLabel,
}) => {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const selected = options.find((o) => o.value === value);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleKey, true);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleKey, true);
    };
  }, [open]);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className={`flex h-11 w-full cursor-pointer items-center justify-between rounded-2xl border bg-[var(--bg-input)] px-4 text-left text-[14px] text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-elevation-hover)] focus:outline-none ${
          open ? 'border-[var(--border-strong)]' : 'border-[var(--border-primary)]'
        }`}
      >
        <span className="truncate font-normal">
          {selected ? selected.label : placeholder}
        </span>
        <ChevronDown
          className={`ml-2 h-4 w-4 shrink-0 text-[var(--text-tertiary)] transition-transform duration-200 ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      {open && (
        <div
          role="listbox"
          style={{ boxShadow: 'var(--shadow-popover)' }}
          className="animate-cosmos-fade absolute top-[calc(100%+6px)] right-0 left-0 z-[100] max-h-56 overflow-y-auto rounded-2xl border border-[var(--border-primary)] bg-[var(--bg-popover)] p-1.5"
        >
          {options.map((opt) => {
            const isSelected = opt.value === value;
            return (
              <button
                key={opt.value}
                type="button"
                role="option"
                aria-selected={isSelected}
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                }}
                className={`flex w-full cursor-pointer items-center justify-between rounded-xl px-3 py-2 text-left text-[14px] transition-colors hover:bg-[var(--bg-elevation)] ${
                  isSelected
                    ? 'font-medium text-[var(--text-primary)]'
                    : 'font-normal text-[var(--text-secondary)]'
                }`}
              >
                <span className="truncate">{opt.label}</span>
                {isSelected && (
                  <Check className="ml-2 h-3.5 w-3.5 shrink-0 text-[var(--text-primary)]" />
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
