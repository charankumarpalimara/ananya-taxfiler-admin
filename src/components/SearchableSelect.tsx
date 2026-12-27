import React, { useState, useRef, useEffect, useMemo } from 'react';
import { ChevronDown, Search, Check, X } from 'lucide-react';

export interface SearchableOption {
  value: string;
  label: string;
  sublabel?: string;
}

export interface SearchableSelectProps {
  options: SearchableOption[];
  value: string;
  onChange: (value: string) => void;
  onSearchChange?: (query: string) => void;
  loading?: boolean;
  placeholder?: string;
  searchPlaceholder?: string;
  emptyMessage?: string;
  disabled?: boolean;
  className?: string;
}

export default function SearchableSelect({
  options,
  value,
  onChange,
  onSearchChange,
  loading = false,
  placeholder = 'Select an option...',
  searchPlaceholder = 'Search...',
  emptyMessage = 'No matches found',
  disabled = false,
  className = '',
}: SearchableSelectProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [cachedOption, setCachedOption] = useState<SearchableOption | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const selectedOption = useMemo(() => {
    if (!value) return null;
    const found = options.find((opt) => opt.value === value);
    if (found) return found;
    return cachedOption && cachedOption.value === value ? cachedOption : null;
  }, [options, value, cachedOption]);

  const filtered = useMemo(() => {
    if (onSearchChange) return options;
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter(
      (opt) =>
        opt.label.toLowerCase().includes(q) ||
        (opt.sublabel || '').toLowerCase().includes(q)
    );
  }, [options, query, onSearchChange]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 20);
    } else {
      setQuery('');
      onSearchChange?.('');
    }
  }, [open]);

  useEffect(() => {
    if (!open || !onSearchChange) return;
    const timer = setTimeout(() => {
      onSearchChange(query);
    }, query ? 250 : 0);
    return () => clearTimeout(timer);
  }, [query, open, onSearchChange]);

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <button
        type="button"
        disabled={disabled}
        onClick={() => setOpen((prev) => !prev)}
        className={`w-full px-3 py-2 rounded-sm bg-white border text-xs flex items-center justify-between gap-2 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
          open
            ? 'border-brand-primary ring-2 ring-brand-primary/15'
            : 'border-border-subtle hover:border-brand-primary/50'
        }`}
      >
        <span
          className={`truncate text-left ${
            selectedOption ? 'font-medium text-text-dark' : 'text-text-light'
          }`}
        >
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <div className="flex items-center gap-1 shrink-0">
          {selectedOption && !disabled && (
            <span
              role="button"
              tabIndex={-1}
              onClick={(e) => {
                e.stopPropagation();
                onChange('');
              }}
              className="p-0.5 text-text-light hover:text-text-dark rounded"
              title="Clear selection"
            >
              <X className="w-3 h-3" />
            </span>
          )}
          <ChevronDown
            className={`w-4 h-4 text-text-light transition-transform duration-150 ${
              open ? 'rotate-180 text-brand-primary' : ''
            }`}
          />
        </div>
      </button>

      {open && (
        <div className="absolute left-0 right-0 mt-1.5 z-50 bg-white rounded-sm border border-border-subtle shadow-xl overflow-hidden">
          <div className="p-2 border-b border-border-subtle bg-bg-light">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-text-light absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={searchPlaceholder}
                className="w-full pl-8 pr-3 py-1.5 rounded-sm bg-white border border-border-subtle text-xs text-text-dark focus:outline-none focus:border-brand-primary"
              />
            </div>
          </div>

          <ul className="max-h-52 overflow-y-auto divide-y divide-bg-subtle">
            {loading ? (
              <li className="px-3 py-4 text-center text-xs text-text-light">
                Searching...
              </li>
            ) : filtered.length === 0 ? (
              <li className="px-3 py-4 text-center text-xs text-text-light">
                {emptyMessage}
              </li>
            ) : (
              filtered.map((opt) => {
                const isSelected = opt.value === value;
                return (
                  <li key={opt.value}>
                    <button
                      type="button"
                      onClick={() => {
                        setCachedOption(opt);
                        onChange(opt.value);
                        setOpen(false);
                      }}
                      className={`w-full px-3 py-2 text-left flex items-center justify-between gap-2 text-xs transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-brand-primary/10 text-brand-primary'
                          : 'hover:bg-bg-light text-text-dark'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className={`truncate ${isSelected ? 'font-semibold' : 'font-medium'}`}>
                          {opt.label}
                        </p>
                        {opt.sublabel && (
                          <p className="text-[11px] text-text-light truncate">{opt.sublabel}</p>
                        )}
                      </div>
                      {isSelected && <Check className="w-3.5 h-3.5 text-brand-primary shrink-0" />}
                    </button>
                  </li>
                );
              })
            )}
          </ul>
        </div>
      )}
    </div>
  );
}
