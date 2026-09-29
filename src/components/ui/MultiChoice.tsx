export interface ChoiceOption {
  value: number;
  label: string;
  meta?: string;
}

interface MultiChoiceProps {
  label: string;
  options: ChoiceOption[];
  values: number[];
  onChange: (values: number[]) => void;
  required?: boolean;
  emptyMessage?: string;
}

export function MultiChoice({ label, options, values, onChange, emptyMessage }: MultiChoiceProps) {
  function toggle(value: number) {
    onChange(values.includes(value) ? values.filter((v) => v !== value) : [...values, value]);
  }

  return (
    <div>
      <span className="mb-1.5 block text-[13px] font-medium text-ink">{label}</span>
      {options.length === 0 ? (
        <p className="rounded border border-dashed border-line-strong px-3 py-2.5 text-[13px] text-ink-muted">{emptyMessage ?? "Nada disponível."}</p>
      ) : (
        <div className="max-h-52 divide-y divide-line overflow-y-auto rounded border border-line-strong">
          {options.map((opt) => {
            const active = values.includes(opt.value);
            return (
              <label key={opt.value} className="flex cursor-pointer items-center gap-3 px-3 py-2 text-[13px] hover:bg-surface">
                <input type="checkbox" checked={active} onChange={() => toggle(opt.value)} className="h-4 w-4 rounded border-line-strong accent-ink" />
                <span className="flex-1 truncate text-ink">{opt.label}</span>
                {opt.meta && <span className="shrink-0 text-ink-muted num">{opt.meta}</span>}
              </label>
            );
          })}
        </div>
      )}
    </div>
  );
}
