import { useEffect, useId, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { Check, ChevronsUpDown, Search } from "lucide-react";

export interface ComboboxOption {
  value: number;
  label: string;
  meta?: string;
}

interface ComboboxProps {
  label: string;
  placeholder?: string;
  options: ComboboxOption[];
  value: number | null;
  onChange: (value: number | null) => void;
  required?: boolean;
  emptyMessage?: string;
  footer?: ReactNode;
}

export function Combobox({ label, placeholder = "Buscar...", options, value, onChange, emptyMessage, footer }: ComboboxProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const labelId = useId();
  const listId = useId();
  const selected = options.find((o) => o.value === value) ?? null;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter((o) => o.label.toLowerCase().includes(q) || o.meta?.toLowerCase().includes(q));
  }, [options, query]);

  useEffect(() => {
    function onClickOutside(e: MouseEvent) {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  const close = () => {
    setOpen(false);
    setQuery("");
    triggerRef.current?.focus();
  };

  return (
    <div ref={rootRef} className="relative" onKeyDown={(e) => { if (e.key === "Escape" && open) { e.stopPropagation(); close(); } }}>
      <span id={labelId} className="mb-1.5 block text-[13px] font-medium text-ink">{label}</span>
      <button
        ref={triggerRef}
        type="button"
        aria-labelledby={labelId}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        onClick={() => setOpen((v) => !v)}
        className="focus-ring flex h-9 w-full items-center justify-between rounded border border-line-strong bg-surface-card px-3 text-left text-[13px] shadow-xs"
      >
        {selected ? (
          <span className="flex min-w-0 items-center gap-2">
            <span className="truncate text-ink">{selected.label}</span>
            {selected.meta && <span className="shrink-0 text-ink-muted">{selected.meta}</span>}
          </span>
        ) : (
          <span className="text-ink-muted">{placeholder}</span>
        )}
        <ChevronsUpDown size={14} className="shrink-0 text-ink-muted" />
      </button>

      {open && (
        <div className="absolute z-30 mt-1 w-full overflow-hidden rounded-lg border border-line bg-surface-card shadow-popover">
          <div className="relative border-b border-line">
            <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted" />
            <input
              aria-label={`Buscar ${label.toLowerCase()}`}
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={placeholder}
              className="h-9 w-full bg-transparent pl-8 pr-3 text-[13px] outline-none placeholder:text-ink-muted"
            />
          </div>
          <div id={listId} role="listbox" aria-labelledby={labelId} className="max-h-56 overflow-y-auto p-1">
            {filtered.length === 0 ? (
              <p className="px-2.5 py-2 text-[13px] text-ink-muted">{emptyMessage ?? "Nada encontrado."}</p>
            ) : (
              filtered.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  role="option"
                  aria-selected={opt.value === value}
                  onClick={() => {
                    onChange(opt.value);
                    close();
                  }}
                  className="focus-ring flex w-full items-center justify-between gap-2 rounded px-2.5 py-1.5 text-left text-[13px] hover:bg-surface"
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <span className="truncate text-ink">{opt.label}</span>
                    {opt.meta && <span className="shrink-0 text-ink-muted">{opt.meta}</span>}
                  </span>
                  {opt.value === value && <Check size={14} className="shrink-0 text-ink" />}
                </button>
              ))
            )}
          </div>
          {footer && <div className="border-t border-line p-1">{footer}</div>}
        </div>
      )}
    </div>
  );
}
