import type { ReactNode } from "react";

interface SettingsSectionProps {
  title: string;
  description?: string;
  children: ReactNode;
  footer?: ReactNode;
  layout?: "split" | "stacked";
}

const layouts = {
  split: "grid gap-4 border-b border-line py-8 first:pt-0 last:border-b-0 lg:grid-cols-[220px_1fr] lg:gap-10",
  stacked: "space-y-3 pb-8 last:pb-0",
};

export function SettingsSection({ title, description, children, footer, layout = "split" }: SettingsSectionProps) {
  return (
    <section className={layouts[layout]}>
      <div>
        <h2 className="text-sm font-medium text-ink">{title}</h2>
        {description && <p className="mt-1 text-[13px] text-ink-soft">{description}</p>}
      </div>
      <div className="panel min-w-0">
        <div className="space-y-4 p-5">{children}</div>
        {footer && <div className="flex justify-end border-t border-line bg-surface px-5 py-3">{footer}</div>}
      </div>
    </section>
  );
}
