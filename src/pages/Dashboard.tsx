import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { startOfMonth, subDays } from "date-fns";
import { Check, Circle, Plus, X } from "lucide-react";
import { api } from "../lib/api";
import { useAuth } from "../lib/auth";
import { firstName, formatCurrency, formatPercent, formatTime, toIsoDate } from "../lib/format";
import type { Dashboard as DashboardData, ScheduleResponse } from "../lib/types";
import { PageHeader } from "../components/ui/PageHeader";
import { Button } from "../components/ui/Button";
import { Tabs } from "../components/ui/Tabs";
import { Skeleton } from "../components/ui/Spinner";
import { StatusBadge } from "../components/ui/Badge";
import { RevenueChart } from "../components/dashboard/RevenueChart";
import { AppointmentDrawer } from "../components/schedules/AppointmentDrawer";
import { ScheduleFormModal } from "../components/schedules/ScheduleFormModal";
import { bookingUrl } from "../components/layout/AppShell";

type Period = "7" | "30" | "month";
const PERIOD_LABEL: Record<Period, string> = { "7": "últimos 7 dias", "30": "últimos 30 dias", month: "este mês" };

function rangeFor(period: Period) {
  const today = new Date();
  if (period === "month") return { from: toIsoDate(startOfMonth(today)), to: toIsoDate(today) };
  return { from: toIsoDate(subDays(today, Number(period) - 1)), to: toIsoDate(today) };
}

export default function Dashboard() {
  const { user, business, isOwner } = useAuth();
  const [params, setParams] = useSearchParams();
  const [period, setPeriod] = useState<Period>("30");
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<ScheduleResponse | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<ScheduleResponse | null>(null);
  const welcome = params.get("bemvindo") === "1";

  const load = useMemo(() => async () => {
    const { from, to } = rangeFor(period);
    setData(await api.dashboard(from, to));
  }, [period]);

  useEffect(() => {
    setLoading(true);
    load().finally(() => setLoading(false));
  }, [load]);

  const revenueDelta = data && data.previousRevenue > 0 ? (data.revenue - data.previousRevenue) / data.previousRevenue : null;
  const apptDelta = data && data.previousAppointments > 0 ? (data.appointments - data.previousAppointments) / data.previousAppointments : null;
  const totalRevenue = data ? Number(data.revenue) + Number(data.membershipReceived) : 0;

  return (
    <div>
      <PageHeader
        title={`Olá, ${firstName(user?.name)}`}
        description={`Resumo dos ${PERIOD_LABEL[period]}`}
        actions={
          <>
            <Tabs id="period" label="Período" value={period} onChange={setPeriod} tabs={[{ value: "7", label: "7 dias" }, { value: "30", label: "30 dias" }, { value: "month", label: "Mês" }]} />
            <Button onClick={() => { setEditing(null); setFormOpen(true); }}><Plus size={15} /> Novo agendamento</Button>
          </>
        }
      />

      {welcome && business && (
        <div className="panel mb-5 flex items-start justify-between gap-4 p-4">
          <div>
            <p className="text-[13px] font-medium">Sua conta está pronta.</p>
            <p className="mt-0.5 text-[13px] text-ink-soft">
              Adicionamos serviços e horários de exemplo. Revise e compartilhe sua{" "}
              <a href={bookingUrl(business.slug)} target="_blank" rel="noreferrer" className="text-ink underline underline-offset-2">página de agendamento</a>.
            </p>
          </div>
          <button onClick={() => { params.delete("bemvindo"); setParams(params, { replace: true }); }} className="rounded p-1 text-ink-muted hover:bg-ink/5 hover:text-ink" aria-label="Fechar"><X size={15} /></button>
        </div>
      )}

      {isOwner && data && <Setup data={data} />}

      <div className="panel grid grid-cols-2 lg:grid-cols-4">
        <Stat label="Faturamento" loading={loading} value={formatCurrency(totalRevenue)} delta={revenueDelta}
          hint={data && Number(data.membershipReceived) > 0 ? `${formatCurrency(data.membershipReceived)} de assinaturas` : "Atendimentos concluídos"} />
        <Stat label="Atendimentos" loading={loading} value={String(data?.appointments ?? 0)} delta={apptDelta}
          hint={data ? `${data.onlineBookings} pela página online` : ""} className="border-l" />
        <Stat label="Ticket médio" loading={loading} value={formatCurrency(data?.averageTicket)} hint="Por atendimento concluído" className="border-t lg:border-l lg:border-t-0" />
        <Stat label="Faltas" loading={loading} value={data ? formatPercent(data.noShowRate, 1) : "0%"} hint={data ? `${data.noShows} no período` : ""} className="border-l border-t lg:border-t-0" invertDelta />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-[1fr_340px]">
        <section className="panel p-5">
          <div className="flex items-baseline justify-between">
            <h2 className="text-sm font-medium">Faturamento por dia</h2>
            {isOwner && data && <p className="text-xs text-ink-muted">{data.newClients} cliente{data.newClients === 1 ? "" : "s"} novo{data.newClients === 1 ? "" : "s"}</p>}
          </div>
          <div className="mt-2">{loading || !data ? <Skeleton className="h-56 w-full" /> : <RevenueChart data={data.series} />}</div>
        </section>

        <section className="panel flex flex-col">
          <div className="flex items-center justify-between border-b border-line px-4 py-3">
            <h2 className="text-sm font-medium">Hoje</h2>
            <Link to="/app/agenda" className="text-xs font-medium text-ink-soft hover:text-ink">Abrir agenda</Link>
          </div>
          <div className="flex-1">
            {loading || !data ? (
              <div className="space-y-2 p-4">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-10 w-full" />)}</div>
            ) : data.today.length === 0 ? (
              <p className="px-4 py-10 text-center text-[13px] text-ink-muted">Nenhum atendimento hoje.</p>
            ) : (
              <ul className="divide-y divide-line">
                {data.today.map((a) => (
                  <li key={a.id}>
                    <button onClick={() => setSelected(a)} className="flex w-full items-center gap-3 px-4 py-2.5 text-left hover:bg-surface">
                      <span className="w-10 shrink-0 text-[13px] font-medium num">{formatTime(a.startAt)}</span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[13px] text-ink">{a.clientName}</span>
                        <span className="block truncate text-xs text-ink-muted">{a.services.map((s) => s.name).join(", ")} · {firstName(a.professionalName)}</span>
                      </span>
                      <StatusBadge status={a.status} />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <section className="panel">
          <h2 className="border-b border-line px-4 py-3 text-sm font-medium">Serviços mais realizados</h2>
          {!data || loading ? (
            <div className="p-4"><Skeleton className="h-24 w-full" /></div>
          ) : data.topServices.length === 0 ? (
            <p className="px-4 py-8 text-center text-[13px] text-ink-muted">Sem atendimentos no período.</p>
          ) : (
            <table className="w-full text-[13px]">
              <thead>
                <tr className="text-left text-xs text-ink-muted">
                  <th className="px-4 py-2 font-medium">Serviço</th>
                  <th className="px-4 py-2 text-right font-medium">Qtd.</th>
                  <th className="px-4 py-2 text-right font-medium">Receita</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line border-t border-line">
                {data.topServices.map((s) => (
                  <tr key={s.id}>
                    <td className="px-4 py-2.5">{s.name}</td>
                    <td className="px-4 py-2.5 text-right num">{s.count}</td>
                    <td className="px-4 py-2.5 text-right num">{formatCurrency(s.revenue)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>

        {isOwner ? (
          <section className="panel">
            <div className="flex items-baseline justify-between border-b border-line px-4 py-3">
              <h2 className="text-sm font-medium">Equipe</h2>
              {data && Number(data.membershipMrr) > 0 && <p className="text-xs text-ink-muted">Assinaturas: {formatCurrency(data.membershipMrr)}/mês</p>}
            </div>
            {!data || loading ? (
              <div className="p-4"><Skeleton className="h-24 w-full" /></div>
            ) : data.professionals.length === 0 ? (
              <p className="px-4 py-8 text-center text-[13px] text-ink-muted">Sem atendimentos no período.</p>
            ) : (
              <table className="w-full text-[13px]">
                <thead>
                  <tr className="text-left text-xs text-ink-muted">
                    <th className="px-4 py-2 font-medium">Profissional</th>
                    <th className="px-4 py-2 text-right font-medium">Atend.</th>
                    <th className="px-4 py-2 text-right font-medium">Receita</th>
                    <th className="px-4 py-2 text-right font-medium">Comissão</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line border-t border-line">
                  {data.professionals.map((p) => (
                    <tr key={p.id}>
                      <td className="px-4 py-2.5">{p.name}</td>
                      <td className="px-4 py-2.5 text-right num">{p.appointments}</td>
                      <td className="px-4 py-2.5 text-right num">{formatCurrency(p.revenue)}</td>
                      <td className="px-4 py-2.5 text-right num">{formatCurrency(p.commission)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>
        ) : (
          <section className="panel p-5">
            <p className="text-xs text-ink-muted">Concluídos no período</p>
            <p className="mt-1 text-2xl font-semibold num">{data?.completed ?? 0}</p>
          </section>
        )}
      </div>

      <AppointmentDrawer
        appointment={selected}
        onClose={() => setSelected(null)}
        onChanged={(updated) => { setSelected(updated); load(); }}
        onEdit={(a) => { setSelected(null); setEditing(a); setFormOpen(true); }}
      />
      <ScheduleFormModal open={formOpen} onClose={() => setFormOpen(false)} initial={editing} onSaved={() => load()} />
    </div>
  );
}

function Stat({ label, value, hint, delta, loading, className = "", invertDelta }: {
  label: string; value: string; hint?: string; delta?: number | null; loading: boolean; className?: string; invertDelta?: boolean;
}) {
  const good = delta !== null && delta !== undefined && (invertDelta ? delta <= 0 : delta >= 0);
  return (
    <div className={`border-line px-5 py-4 ${className}`}>
      <p className="text-xs text-ink-muted">{label}</p>
      {loading ? (
        <Skeleton className="mt-2 h-7 w-24" />
      ) : (
        <div className="mt-1 flex items-baseline gap-2">
          <p className="text-[22px] font-semibold tracking-tight num">{value}</p>
          {delta !== undefined && delta !== null && (
            <span className={`text-xs font-medium num ${good ? "text-brand-600" : "text-red-600"}`}>
              {delta >= 0 ? "+" : "−"}{formatPercent(Math.abs(delta))}
            </span>
          )}
        </div>
      )}
      {hint && <p className="mt-0.5 truncate text-xs text-ink-muted">{hint}</p>}
    </div>
  );
}

function Setup({ data }: { data: DashboardData }) {
  const { business } = useAuth();
  const [team, setTeam] = useState<number | null>(null);
  const [hidden, setHidden] = useState(() => {
    try { return localStorage.getItem("nahora:setup-hidden") === "1"; } catch { return false; }
  });
  useEffect(() => { api.team.list().then((t) => setTeam(t.length)).catch(() => setTeam(1)); }, []);
  if (!business || hidden || team === null) return null;

  const steps = [
    { done: !!business.address || !!business.description, label: "Completar dados do negócio", to: "/app/configuracoes" },
    { done: team > 1, label: "Adicionar equipe", to: "/app/equipe" },
    { done: data.onlineBookings > 0, label: "Receber o primeiro agendamento online", to: "/app/configuracoes?aba=agendamento" },
  ];
  const done = steps.filter((s) => s.done).length;
  if (done === steps.length) return null;

  return (
    <section className="panel mb-5">
      <div className="flex items-center justify-between border-b border-line px-4 py-3">
        <h2 className="text-sm font-medium">Configuração inicial <span className="ml-1 font-normal text-ink-muted num">{done}/{steps.length}</span></h2>
        <button onClick={() => { setHidden(true); try { localStorage.setItem("nahora:setup-hidden", "1"); } catch { /* */ } }}
          className="text-xs text-ink-muted hover:text-ink">Dispensar</button>
      </div>
      <ul className="divide-y divide-line">
        {steps.map((s) => (
          <li key={s.label}>
            <Link to={s.to} className="flex items-center gap-3 px-4 py-2.5 text-[13px] hover:bg-surface">
              {s.done ? <Check size={15} className="text-brand-600" /> : <Circle size={15} className="text-line-strong" />}
              <span className={s.done ? "text-ink-muted line-through" : "text-ink"}>{s.label}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
