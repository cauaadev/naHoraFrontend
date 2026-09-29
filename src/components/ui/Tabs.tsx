interface TabsProps<T extends string> {
  tabs: { value: T; label: string; count?: number }[];
  value: T;
  onChange: (value: T) => void;
  id: string;
  variant?: "segmented" | "underline";
}

export function Tabs<T extends string>({ tabs, value, onChange, variant = "segmented" }: TabsProps<T>) {
  if (variant === "underline") {
    return (
      <div className="flex gap-5 overflow-x-auto border-b border-line">
        {tabs.map((tab) => {
          const active = tab.value === value;
          return (
            <button
              key={tab.value}
              type="button"
              onClick={() => onChange(tab.value)}
              className={`-mb-px whitespace-nowrap border-b-2 pb-2.5 text-[13px] font-medium transition-colors ${
                active ? "border-ink text-ink" : "border-transparent text-ink-muted hover:text-ink"
              }`}
            >
              {tab.label}
              {tab.count !== undefined && <span className="ml-1.5 text-ink-muted num">{tab.count}</span>}
            </button>
          );
        })}
      </div>
    );
  }
  return (
    <div className="inline-flex max-w-full overflow-x-auto rounded border border-line bg-surface-sunken p-0.5">
      {tabs.map((tab) => {
        const active = tab.value === value;
        return (
          <button
            key={tab.value}
            type="button"
            onClick={() => onChange(tab.value)}
            className={`whitespace-nowrap rounded-sm px-2.5 py-1 text-[13px] font-medium transition-colors ${
              active ? "bg-surface-card text-ink shadow-xs" : "text-ink-soft hover:text-ink"
            }`}
          >
            {tab.label}
            {tab.count !== undefined && <span className="ml-1.5 text-ink-muted num">{tab.count}</span>}
          </button>
        );
      })}
    </div>
  );
}
