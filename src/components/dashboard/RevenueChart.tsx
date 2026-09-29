import { useState } from "react";
import { format, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";
import { formatCurrency } from "../../lib/format";

interface Point {
  date: string;
  revenue: number;
  appointments: number;
}

export function RevenueChart({ data }: { data: Point[] }) {
  const [hover, setHover] = useState<number | null>(null);
  const max = Math.max(1, ...data.map((d) => Number(d.revenue)));
  const labelEvery = Math.max(1, Math.ceil(data.length / 6));
  const h = hover !== null ? data[hover] : null;

  return (
    <div>
      <div className="mb-3 h-10">
        {h ? (
          <>
            <p className="text-xs text-ink-muted">{format(parseISO(h.date), "EEEE, dd 'de' MMM", { locale: ptBR })}</p>
            <p className="text-sm font-medium num">
              {formatCurrency(h.revenue)} <span className="font-normal text-ink-muted">· {h.appointments} atendimento{h.appointments === 1 ? "" : "s"}</span>
            </p>
          </>
        ) : (
          <p className="pt-3 text-xs text-ink-muted">Passe o mouse sobre as barras para ver o dia.</p>
        )}
      </div>
      <div className="relative flex h-44 items-end gap-[3px]" onMouseLeave={() => setHover(null)}>
        {[0.5, 1].map((t) => (
          <div key={t} className="pointer-events-none absolute inset-x-0 border-t border-dashed border-line" style={{ bottom: `${t * 100}%` }} />
        ))}
        {data.map((d, i) => {
          const pct = (Number(d.revenue) / max) * 100;
          return (
            <div key={d.date} className="relative flex h-full flex-1 items-end" onMouseEnter={() => setHover(i)}>
              <div
                className={`w-full rounded-t-[2px] transition-colors ${hover === i ? "bg-ink" : Number(d.revenue) > 0 ? "bg-brand-500/80" : "bg-line"}`}
                style={{ height: `${Math.max(pct, Number(d.revenue) > 0 ? 3 : 1.5)}%` }}
              />
            </div>
          );
        })}
      </div>
      <div className="mt-2 flex gap-[3px]">
        {data.map((d, i) => (
          <div key={d.date} className="flex-1 text-center text-2xs text-ink-muted num">
            {i % labelEvery === 0 ? format(parseISO(d.date), "dd/MM") : ""}
          </div>
        ))}
      </div>
    </div>
  );
}
