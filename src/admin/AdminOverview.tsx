import { useEffect, useState } from "react";
import { api } from "../lib/api";
import { formatPercent } from "../lib/format";
import type { AdminOverview as Overview } from "../lib/types";
import { PageHeader } from "../components/ui/PageHeader";
import { Skeleton } from "../components/ui/Spinner";
import { formatUptime } from "./labels";

export default function AdminOverview() {
  const [data, setData] = useState<Overview | null>(null);
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null);

  useEffect(() => {
    const load = () => api.admin.overview().then((d) => { setData(d); setUpdatedAt(new Date()); }).catch(() => undefined);
    load();
    const t = setInterval(load, 10_000);
    return () => clearInterval(t);
  }, []);

  if (!data) return <Skeleton className="h-96 w-full" />;
  const max = Math.max(1, ...data.requestsPerMinute.map((p) => p.requests));
  const heapPct = data.system.heapMaxMb ? data.system.heapUsedMb / data.system.heapMaxMb : 0;

  return (
    <div>
      <PageHeader title="Visão geral" description={updatedAt ? `Atualizado às ${updatedAt.toLocaleTimeString("pt-BR")} · atualiza a cada 10 segundos` : undefined} />

      <div className="panel grid grid-cols-2 divide-line lg:grid-cols-4 [&>div]:border-line">
        <Stat label="Negócios ativos" value={`${data.activeBusinesses}`} hint={`${data.businesses} cadastrados`} />
        <Stat label="Usuários ativos" value={`${data.activeUsers15m}`} hint={`nos últimos 15 min · ${data.users} no total`} className="border-l" />
        <Stat label="Requisições por minuto" value={`${data.requestsLastMinute}`} hint={`${data.requestsLastHour} na última hora`} className="border-t lg:border-l lg:border-t-0" />
        <Stat label="Latência média" value={data.averageLatencyMs != null ? `${data.averageLatencyMs} ms` : "—"} hint="última hora" className="border-l border-t lg:border-t-0" />
        <Stat label="Erros 4xx" value={formatPercent(data.errorRate4xx, 1)} hint="última hora" className="border-t" />
        <Stat label="Erros 5xx" value={formatPercent(data.errorRate5xx, 1)} hint="última hora" className="border-l border-t" danger={data.errorRate5xx > 0.01} />
        <Stat label="Alertas abertos" value={`${data.openAlerts}`} hint="de segurança" className="border-t lg:border-l" danger={data.openAlerts > 0} />
        <Stat label="Tempo no ar" value={formatUptime(data.system.uptimeSeconds)} hint={`Java ${data.system.javaVersion}`} className="border-l border-t" />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-[1fr_320px]">
        <section className="panel p-5">
          <div className="flex items-baseline justify-between">
            <h2 className="text-sm font-medium">Requisições por minuto</h2>
            <span className="flex items-center gap-3 text-xs text-ink-muted">
              <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-sm bg-brand-500/80" /> total</span>
              <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-sm bg-red-500" /> erros 5xx</span>
            </span>
          </div>
          <div className="mt-4 flex h-40 items-end gap-[2px]">
            {data.requestsPerMinute.map((p) => (
              <div key={p.minute} className="group relative flex h-full flex-1 flex-col justify-end" title={`${p.minute}: ${p.requests} requisições, ${p.errors} erros`}>
                <div className="w-full bg-red-500" style={{ height: `${(p.errors / max) * 100}%` }} />
                <div className="w-full rounded-t-[1px] bg-brand-500/80 group-hover:bg-ink" style={{ height: `${Math.max(((p.requests - p.errors) / max) * 100, p.requests ? 2 : 0.5)}%` }} />
              </div>
            ))}
          </div>
          <div className="mt-2 flex justify-between text-2xs text-ink-muted num">
            <span>{data.requestsPerMinute[0]?.minute}</span>
            <span>{data.requestsPerMinute[data.requestsPerMinute.length - 1]?.minute}</span>
          </div>
        </section>

        <section className="panel p-5">
          <h2 className="text-sm font-medium">Servidor</h2>
          <dl className="mt-4 space-y-4 text-[13px]">
            <Meter label="CPU da aplicação" value={data.system.processCpu} />
            <Meter label="CPU da máquina" value={data.system.systemCpu} />
            <div>
              <div className="flex justify-between"><dt className="text-ink-muted">Memória (heap)</dt><dd className="num">{data.system.heapUsedMb} de {data.system.heapMaxMb} MB</dd></div>
              <Bar value={heapPct} />
            </div>
            <div className="flex justify-between"><dt className="text-ink-muted">Processadores</dt><dd className="num">{data.system.availableProcessors}</dd></div>
          </dl>
        </section>
      </div>

      <section className="panel mt-4">
        <h2 className="border-b border-line px-4 py-3 text-sm font-medium">Rotas com mais erros 5xx na última hora</h2>
        {data.topErrorPaths.length === 0 ? (
          <p className="px-4 py-6 text-[13px] text-ink-muted">Nenhum erro de servidor na última hora.</p>
        ) : (
          <ul className="divide-y divide-line text-[13px]">
            {data.topErrorPaths.map((p) => (
              <li key={p.path} className="flex justify-between px-4 py-2.5"><span className="font-mono text-xs">{p.path}</span><span className="num text-red-600">{p.count}</span></li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function Stat({ label, value, hint, className = "", danger }: { label: string; value: string; hint?: string; className?: string; danger?: boolean }) {
  return (
    <div className={`px-5 py-4 ${className}`}>
      <p className="text-xs text-ink-muted">{label}</p>
      <p className={`mt-1 text-xl font-semibold tracking-tight num ${danger ? "text-red-600" : ""}`}>{value}</p>
      {hint && <p className="mt-0.5 truncate text-xs text-ink-muted">{hint}</p>}
    </div>
  );
}

function Meter({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <div className="flex justify-between"><dt className="text-ink-muted">{label}</dt><dd className="num">{value < 0 ? "indisponível" : formatPercent(value, 1)}</dd></div>
      {value >= 0 && <Bar value={value} />}
    </div>
  );
}

function Bar({ value }: { value: number }) {
  const pct = Math.min(1, Math.max(0, value));
  return (
    <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-surface-sunken">
      <div className={`h-full rounded-full ${pct > 0.85 ? "bg-red-500" : pct > 0.6 ? "bg-amber-500" : "bg-brand-500"}`} style={{ width: `${pct * 100}%` }} />
    </div>
  );
}
