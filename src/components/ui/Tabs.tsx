import type { KeyboardEvent } from "react";

interface TabsProps<T extends string> {
  tabs: { value: T; label: string; count?: number }[];
  value: T;
  onChange: (value: T) => void;
  id: string;
  label?: string;
  variant?: "segmented" | "underline";
}

export function Tabs<T extends string>({ tabs, value, onChange, id, label, variant = "segmented" }: TabsProps<T>) {
  const underline = variant === "underline";

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const keys = ["ArrowLeft", "ArrowRight", "Home", "End"];
    if (!keys.includes(e.key)) return;
    e.preventDefault();
    const index = tabs.findIndex((tab) => tab.value === value);
    const next =
      e.key === "Home" ? 0 : e.key === "End" ? tabs.length - 1 : (index + (e.key === "ArrowRight" ? 1 : -1) + tabs.length) % tabs.length;
    onChange(tabs[next].value);
    document.getElementById(`${id}-${tabs[next].value}`)?.focus();
  };

  return (
    <div
      role={underline ? "tablist" : "radiogroup"}
      aria-label={label}
      onKeyDown={onKeyDown}
      className={underline ? "no-scrollbar flex gap-5 overflow-x-auto border-b border-line" : "no-scrollbar inline-flex max-w-full overflow-x-auto rounded border border-line bg-surface-sunken p-0.5"}
    >
      {tabs.map((tab) => {
        const active = tab.value === value;
        return (
          <button
            key={tab.value}
            id={`${id}-${tab.value}`}
            type="button"
            role={underline ? "tab" : "radio"}
            aria-selected={underline ? active : undefined}
            aria-checked={underline ? undefined : active}
            tabIndex={active ? 0 : -1}
            onClick={() => onChange(tab.value)}
            className={
              underline
                ? `focus-ring -mb-px whitespace-nowrap border-b-2 pb-2.5 text-[13px] font-medium transition-colors ${active ? "border-ink text-ink" : "border-transparent text-ink-muted hover:text-ink"}`
                : `focus-ring whitespace-nowrap rounded-sm px-2.5 py-1 text-[13px] font-medium transition-colors ${active ? "bg-surface-card text-ink shadow-xs" : "text-ink-soft hover:text-ink"}`
            }
          >
            {tab.label}
            {tab.count !== undefined && <span className="num ml-1.5 text-ink-muted">{tab.count}</span>}
          </button>
        );
      })}
    </div>
  );
}
