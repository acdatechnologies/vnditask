import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, Loader2, Search } from 'lucide-react';

export interface DropdownOption {
  value: string;
  label: string;
  sublabel?: string;
}

interface AsyncDropdownProps {
  value: string;
  onChange: (value: string) => void;
  options?: DropdownOption[];
  loadOptions?: (query: string) => Promise<DropdownOption[]>;
  placeholder?: string;
  searchPlaceholder?: string;
  searchable?: boolean;
  disabled?: boolean;
  compact?: boolean;
  className?: string;
  menuAlign?: 'left' | 'right';
  title?: string;
}

/**
 * Reusable searchable/async dropdown component with dark SaaS styling.
 */
export default function AsyncDropdown({
  value,
  onChange,
  options = [],
  loadOptions,
  placeholder = 'Select an option',
  searchPlaceholder = 'Search...',
  searchable,
  disabled = false,
  compact = false,
  className = '',
  menuAlign = 'left',
  title,
}: AsyncDropdownProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [asyncOptions, setAsyncOptions] = useState<DropdownOption[] | null>(null);
  const [loading, setLoading] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const showSearch = searchable ?? (Boolean(loadOptions) || options.length > 5);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    function handleEscape(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpen(false);
    }
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  useEffect(() => {
    if (!open || !loadOptions) return;
    let cancelled = false;
    setLoading(true);
    loadOptions(query)
      .then((res) => {
        if (!cancelled) setAsyncOptions(res);
      })
      .catch(() => {
        if (!cancelled) setAsyncOptions([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open, query, loadOptions]);

  const activeOptions = asyncOptions ?? options;

  const filteredOptions = useMemo(() => {
    if (loadOptions || !query.trim()) return activeOptions;
    const q = query.trim().toLowerCase();
    return activeOptions.filter(
      (opt) =>
        opt.label.toLowerCase().includes(q) ||
        (opt.sublabel && opt.sublabel.toLowerCase().includes(q))
    );
  }, [activeOptions, query, loadOptions]);

  const selectedOption = activeOptions.find((opt) => opt.value === value);

  function handleToggle(e: React.MouseEvent) {
    e.stopPropagation();
    if (disabled) return;
    setOpen((prev) => {
      if (!prev) setQuery('');
      return !prev;
    });
  }

  function handleSelect(e: React.MouseEvent, optValue: string) {
    e.stopPropagation();
    onChange(optValue);
    setOpen(false);
  }

  return (
    <div
      ref={containerRef}
      className={`relative ${compact ? 'inline-block' : 'w-full'} ${className}`}
      onPointerDown={(e) => e.stopPropagation()}
      onClick={(e) => e.stopPropagation()}
    >
      <button
        type="button"
        disabled={disabled}
        title={title}
        onClick={handleToggle}
        className={
          compact
            ? `inline-flex items-center justify-between gap-1.5 rounded-md px-1.5 py-0.5 text-[11px] text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-white/5 transition-colors cursor-pointer max-w-[130px] disabled:opacity-50 disabled:cursor-not-allowed ${
                open ? 'bg-white/10 text-[#F8FAFC]' : ''
              }`
            : `w-full flex items-center justify-between gap-2 bg-[#090B10] border rounded-xl px-3.5 py-2.5 text-sm text-left transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                open
                  ? 'border-[#2563EB] text-[#F8FAFC]'
                  : 'border-white/10 hover:border-white/20 text-[#F8FAFC]'
              }`
        }
      >
        <span className={`truncate ${!selectedOption ? 'text-[#94A3B8]' : ''}`}>
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <ChevronDown
          className={`shrink-0 text-[#94A3B8] transition-transform duration-150 ${
            compact ? 'w-3 h-3' : 'w-4 h-4'
          } ${open ? 'rotate-180 text-[#2563EB]' : ''}`}
        />
      </button>

      {open && (
        <div
          className={`absolute z-50 mt-1.5 min-w-[200px] ${
            compact ? 'w-52' : 'w-full'
          } ${
            menuAlign === 'right' ? 'right-0' : 'left-0'
          } bg-[#151922] border border-white/10 rounded-xl shadow-2xl overflow-hidden`}
        >
          {showSearch && (
            <div className="p-2 border-b border-white/10">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[#94A3B8] absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  autoFocus
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={searchPlaceholder}
                  className="w-full bg-[#090B10] border border-white/10 rounded-lg pl-8 pr-2.5 py-1.5 text-xs text-[#F8FAFC] placeholder-[#94A3B8]/60 focus:outline-none focus:border-[#2563EB]"
                />
              </div>
            </div>
          )}

          <div className="max-h-56 overflow-y-auto p-1.5 space-y-0.5">
            {loading ? (
              <div className="flex items-center justify-center gap-2 py-4 text-xs text-[#94A3B8]">
                <Loader2 className="w-3.5 h-3.5 animate-spin text-[#2563EB]" />
                <span>Loading...</span>
              </div>
            ) : filteredOptions.length === 0 ? (
              <div className="py-3 px-2 text-center text-xs text-[#94A3B8]">
                No options found
              </div>
            ) : (
              filteredOptions.map((opt) => {
                const isSelected = opt.value === value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={(e) => handleSelect(e, opt.value)}
                    className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-xs text-left transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#2563EB]/15 text-[#F8FAFC] font-medium'
                        : 'text-[#94A3B8] hover:bg-white/5 hover:text-[#F8FAFC]'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="truncate">{opt.label}</div>
                      {opt.sublabel && (
                        <div className="text-[10px] text-[#94A3B8]/80 truncate">
                          {opt.sublabel}
                        </div>
                      )}
                    </div>
                    {isSelected && <Check className="w-3.5 h-3.5 text-[#2563EB] shrink-0" />}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
