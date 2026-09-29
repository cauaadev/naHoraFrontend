import { useEffect, useRef, useState } from "react";
import { MoreHorizontal } from "lucide-react";

interface Item {
  label: string;
  onClick: () => void;
  danger?: boolean;
}

export function RowMenu({ items }: { items: Item[] }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);

  return (
    <div ref={ref} className="relative inline-block">
      <button
        type="button"
        onClick={(e) => { e.stopPropagation(); setOpen((v) => !v); }}
        className="focus-ring rounded p-1.5 text-ink-muted hover:bg-ink/5 hover:text-ink"
        aria-label="Ações"
      >
        <MoreHorizontal size={15} />
      </button>
      {open && (
        <div className="absolute right-0 z-20 mt-1 min-w-[140px] rounded-lg border border-line bg-surface-card p-1 shadow-popover">
          {items.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={(e) => { e.stopPropagation(); setOpen(false); item.onClick(); }}
              className={`block w-full rounded px-2.5 py-1.5 text-left text-[13px] hover:bg-surface ${item.danger ? "text-red-600" : "text-ink"}`}
            >
              {item.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
