import { useId } from "react";

interface SwitchProps {
  checked: boolean;
  onChange: (value: boolean) => void;
  label?: string;
  description?: string;
  disabled?: boolean;
  "aria-label"?: string;
}

export function Switch({ checked, onChange, label, description, disabled, "aria-label": ariaLabel }: SwitchProps) {
  const labelId = useId();
  const descriptionId = useId();
  const toggle = (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label ? undefined : ariaLabel}
      aria-labelledby={label ? labelId : undefined}
      aria-describedby={description ? descriptionId : undefined}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`focus-ring relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors disabled:opacity-50 ${checked ? "bg-ink" : "bg-ink/15"}`}
    >
      <span className={`h-4 w-4 rounded-full bg-white shadow-xs transition-transform ${checked ? "translate-x-[18px]" : "translate-x-0.5"}`} />
    </button>
  );
  if (!label) return toggle;
  return (
    <div className="flex items-start justify-between gap-4">
      <div>
        <p id={labelId} className="text-[13px] font-medium text-ink">{label}</p>
        {description && <p id={descriptionId} className="mt-0.5 text-[13px] text-ink-soft">{description}</p>}
      </div>
      {toggle}
    </div>
  );
}
