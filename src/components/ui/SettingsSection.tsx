import type { ReactNode } from "react";

export function SettingsSection({ title, description, children, footer }: { title: string; description?: string; children: ReactNode; footer?: ReactNode }) {
  return (
    <section className="grid gap-4 border-b border-line py-8 first:pt-2 last:border-b-0 md:grid-cols-[240px_1fr] md:gap-10">
      <div>
        <h3 className="text-sm font-medium text-ink">{title}</h3>
        {description && <p className="mt-1 text-[13px] text-ink-soft">{description}</p>}
      </div>
      <div className="panel">
        <div className="space-y-4 p-5">{children}</div>
        {footer && <div className="flex justify-end border-t border-line bg-surface px-5 py-3">{footer}</div>}
      </div>
    </section>
  );
}
