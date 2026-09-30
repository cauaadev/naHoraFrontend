import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { AlertTriangle, ArrowRight, Info } from "lucide-react";
import { api } from "../lib/api";
import { formatCurrency, formatPercent } from "../lib/format";
import { PLAN_INFO } from "../lib/labels";
import type { AdminInsights, AdminOverview as Overview, BusinessPlan } from "../lib/types";
import { PageHeader } from "../components/ui/PageHeader";
import { Skeleton } from "../components/ui/Spinner";
import { formatUptime } from "./labels";

const OVERVIEW_MS = 10_000;
const INSIGHTS_MS = 60_000;

export default function AdminOverview() {
  const [data, setData] = useState<Overview | null>(null);
  const [insights, setInsights] = useState<AdminInsights | null>(null);
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null);

  useEffect(() => {
    const loadOverview = () => api.admin.overview().then((d) => { setData(d); setUpdatedAt(new Date()); }).catch(() => undefined);
    const loadInsights = () => api.admin.insights().then(setInsights).catch(() => undefined);
    loadOverview();
    loadInsights();
    const a = setInterval(loadOverview, OVERVIEW_MS);
    const b = setInterval(loadInsights, INSIGHTS_MS);
    return () => { clearInterval(a); clearInterval(b); };
  }, []);

  return (
    <div>
      <PageHeader title="Visão geral" description={updatedAt ? `Atualizado às ${updatedAt.toLocaleTimeString("pt-BR")} · tráfego a cada 10 s, negócio a cada 1 min` : undefined} />

      {!insights ? <Skeleton className="h-72 w-full" /> : <BusinessSection insights={insights} />}

      <h2 className="mb-3 mt-10 text-xs font-medium uppercase tracking-wide text-ink-muted">Infraestrutura</h2>
      {!data ? <Skeleton className="h-72 w-full" /> : <InfraSection data={data} />}
    </div>
  );
}

function BusinessSection({ insights }: { insights: AdminInsights }) {
  const { revenue, customers, usage, attention } = insights;
  const net = revenue.receivedThisMonth - revenue.refundedThisMonth;
  const monthDelta = revenue.receivedLastMonth > 0 ? (net - revenue.receivedLastMonth) / revenue.receivedLastMonth : null;

  return (
    <div className="space-y-4">
      {attention.length > 0 && (
        <section aria-labelledby="attention-title" className="panel">
          <h2 id="attention-title" className="border-b border-line px-4 py-3 text-sm font-medium">Precisa de atenção</h2>
          <ul className="divide-y divide-line">
            {attention.map((item, i) => {
              const content = (
                <>
                  {item.severity === "info"
                    ? <Info size={15} className="mt-0.5 shrink-0 text-ink-muted" aria-hidden />
                    : <AlertTriangle size={15} className={`mt-0.5 shrink-0 ${item.severity === "high" ? "text-red-600" : "text-amber-600"}`} aria-hidden />}
                  <span className="min-w-0 flex-1">
                    <span className="block text-[13px] font-medium">{item.title}</span>
                    <span className="block text-xs text-ink-muted">{item.detail}</span>
                  </span>
                  {item.link && <ArrowRight size={14} className="mt-1 shrink-0 text-ink-muted" aria-hidden />}
                </>
              );
              return (
                <li key={i}>
                  {item.link
                    ? <Link to={item.link} className="focus-ring flex items-start gap-3 px-4 py-2.5 hover:bg-surface">{content}</Link>
                    : <div className="flex items-start gap-3 px-4 py-2.5">{content}</div>}
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <div className="panel grid grid-cols-2 lg:grid-cols-4">
        <Stat label="Receita recorrente (MRR)" value={formatCurrency(revenue.mrr)} hint={`ARPU ${formatCurrency(revenue.arpu)}`} />
        <Stat label="Recebido no mês" value={formatCurrency(net)} className="border-l border-line"
          hint={monthDelta === null ? (revenue.refundedThisMonth > 0 ? `${formatCurrency(revenue.refundedThisMonth)} reembolsados` : "sem histórico do mês anterior")
            : `${monthDelta >= 0 ? "+" : ""}${formatPercent(monthDelta, 0)} vs. mês anterior`} />
        <Stat label="MRR em risco" value={formatCurrency(revenue.atRisk)} hint={`${customers.pastDue} pendentes · ${customers.suspended} suspensos`}
          className="border-t border-line lg:border-l lg:border-t-0" danger={revenue.atRisk > 0} />
        <Stat label="Conversão de teste" value={customers.conversionRate === null ? "—" : formatPercent(customers.conversionRate, 0)}
          hint="negócios que pagaram após o teste" className="border-l border-t border-line lg:border-t-0" />
        <Stat label="Pagantes" value={`${customers.paying}`} className="border-t border-line"
          hint={(Object.keys(PLAN_INFO) as BusinessPlan[]).map((p) => `${customers.payingByPlan[p] ?? 0} ${PLAN_INFO[p].name}`).join(" · ")} />
        <Stat label="Em teste" value={`${customers.trialing}`} className="border-l border-t border-line"
          hint={`${customers.trialsEndingSoon} terminam em 3 dias · ${customers.trialsExpired} expirados`} />
        <Stat label="Novos negócios" value={`${customers.signupsLast7Days}`} hint={`7 dias · ${customers.signupsLast30Days} em 30 dias`}
          className="border-t border-line lg:border-l" />
        <Stat label="Cancelados" value={`${customers.canceledLast30Days}`} hint="últimos 30 dias" className="border-l border-t border-line"
          danger={customers.canceledLast30Days > 0} />
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
        <section className="panel p-5" aria-labelledby="signups-title">
          <div className="flex items-baseline justify-between">
            <h2 id="signups-title" className="text-sm font-medium">Cadastros por dia</h2>
            <span className="text-xs text-ink-muted">últimos 30 dias</span>
          </div>
          <MiniBars points={insights.signupsPerDay.map((d) => ({ label: new Date(`${d.day}T12:00:00`).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" }), value: d.count }))} />
        </section>
        <section className="panel p-5" aria-labelledby="usage-title">
          <h2 id="usage-title" className="text-sm font-medium">Uso da plataforma</h2>
          <dl className="mt-4 space-y-3 text-[13px]">
            <Row label="Agendamentos hoje" value={usage.appointmentsToday} />
            <Row label="Agendamentos em 7 dias" value={usage.appointmentsLast7Days} />
            <Row label="Pela página online (7 dias)" value={usage.onlineBookingsLast7Days} />
            <Row label="Negócios que usaram em 7 dias" value={usage.activeTenantsLast7Days} />
          </dl>
        </section>
      </div>
    </div>
  );
}

function InfraSection({ data }: { data: Overview }) {
  const max = Math.max(1, ...data.requestsPerMinute.map((p) => p.requests));
  const heapPct = data.system.heapMaxMb ? data.system.heapUsedMb / data.system.heapMaxMb : 0;
  return (
    <div className="space-y-4">
      <div className="panel grid grid-cols-2 lg:grid-cols-4">
        <Stat label="Usuários ativos" value={`${data.activeUsers15m}`} hint={`nos últimos 15 min · ${data.users} no total`} />
        <Stat label="Requisições por minuto" value={`${data.requestsLastMinute}`} hint={`${data.requestsLastHour} na última hora`} className="border-l border-line" />
        <Stat label="Latência média" value={data.averageLatencyMs != null ? `${data.averageLatencyMs} ms` : "—"} hint="última hora" className="border-t border-line lg:border-l lg:border-t-0" />
        <Stat label="Tempo no ar" value={formatUptime(data.system.uptimeSeconds)} hint={`Java ${data.system.javaVersion}`} className="border-l border-t border-line lg:border-t-0" />
        <Stat label="Erros 4xx" value={formatPercent(data.errorRate4xx, 1)} hint="última hora" className="border-t border-line" />
        <Stat label="Erros 5xx" value={formatPercent(data.errorRate5xx, 1)} hint="última hora, sem manutenção" className="border-l border-t border-line" danger={data.errorRate5xx > 0.01} />
        <Stat label="Alertas abertos" value={`${data.openAlerts}`} hint="de segurança" className="border-t border-line lg:border-l" danger={data.openAlerts > 0} />
        <Stat label="Negócios ativos" value={`${data.activeBusinesses}`} hint={`${data.businesses} cadastrados`} className="border-l border-t border-line" />
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
        <section className="panel p-5" aria-labelledby="traffic-title">
          <div className="flex items-baseline justify-between">
            <h2 id="traffic-title" className="text-sm font-medium">Requisições por minuto</h2>
            <span className="flex items-center gap-3 text-xs text-ink-muted">
              <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-sm bg-brand-500/80" /> total</span>
              <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-sm bg-red-500" /> erros 5xx</span>
            </span>
          </div>
          <div className="mt-4 flex h-40 items-end gap-[2px]" role="img" aria-label="Gráfico de requisições por minuto na última hora">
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

        <section className="panel p-5" aria-labelledby="server-title">
          <h2 id="server-title" className="text-sm font-medium">Servidor</h2>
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

      <section className="panel" aria-labelledby="errors-title">
        <h2 id="errors-title" className="border-b border-line px-4 py-3 text-sm font-medium">Rotas com mais erros 5xx na última hora</h2>
        {data.topErrorPaths.length === 0 ? (
          <p className="px-4 py-6 text-[13px] text-ink-muted">Nenhum erro de servidor na última hora.</p>
        ) : (
          <ul className="divide-y divide-line text-[13px]">
            {data.topErrorPaths.map((p) => (
              <li key={p.path} className="flex justify-between px-4 py-2.5"><span className="font-mono text-xs">{p.path}</span><span className="num text-red-700">{p.count}</span></li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function MiniBars({ points }: { points: { label: string; value: number }[] }) {
  const max = Math.max(1, ...points.map((p) => p.value));
  const total = points.reduce((sum, p) => sum + p.value, 0);
  return (
    <>
      <div className="mt-4 flex h-28 items-end gap-[3px]" role="img" aria-label={`${total} cadastros nos últimos 30 dias`}>
        {points.map((p) => (
          <div key={p.label} className="flex h-full flex-1 flex-col justify-end" title={`${p.label}: ${p.value}`}>
            <div className="w-full rounded-t-[1px] bg-ink/80 hover:bg-ink" style={{ height: `${p.value ? Math.max((p.value / max) * 100, 4) : 1}%` }} />
          </div>
        ))}
      </div>
      <div className="mt-2 flex justify-between text-2xs text-ink-muted num">
        <span>{points[0]?.label}</span>
        <span>{points[points.length - 1]?.label}</span>
      </div>
    </>
  );
}

function Row({ label, value }: { label: string; value: number }) {
  return <div className="flex justify-between"><dt className="text-ink-muted">{label}</dt><dd className="num font-medium">{value}</dd></div>;
}

function Stat({ label, value, hint, className = "", danger }: { label: string; value: string; hint?: string; className?: string; danger?: boolean }) {
  return (
    <div className={`px-5 py-4 ${className}`}>
      <p className="text-xs text-ink-muted">{label}</p>
      <p className={`mt-1 text-xl font-semibold tracking-tight num ${danger ? "text-red-700" : ""}`}>{value}</p>
      {hint && <p className="mt-0.5 truncate text-xs text-ink-muted" title={hint}>{hint}</p>}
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
