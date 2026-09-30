import { useCallback, useEffect, useState } from "react";
import { RefreshCw } from "lucide-react";
import { api, ApiError } from "../lib/api";
import { useToast } from "../lib/toast";
import type { AuditVerification, DiagnosticsSnapshot, ImpersonationSession, OutboxRow, PageResult, PaymentEventRow } from "../lib/types";
import { PageHeader } from "../components/ui/PageHeader";
import { Button } from "../components/ui/Button";
import { Skeleton } from "../components/ui/Spinner";
import { Tabs } from "../components/ui/Tabs";
import { Pill } from "../components/ui/Badge";

const COMPONENT_LABEL: Record<string, string> = { billing: "Cobrança", database: "Banco de dados", mercadopago: "Mercado Pago", asaas: "Asaas", email: "E-mail" };
const STATUS_TONE: Record<string, "green" | "amber" | "red" | "gray"> = {
  ok: "green", configured: "green", degraded: "amber", log_only: "amber", not_configured: "gray", down: "red", blocked: "red",
};
const STATUS_LABEL: Record<string, string> = {
  ok: "ok", configured: "configurado", degraded: "lento", log_only: "só no log", not_configured: "não configurado", down: "fora do ar", blocked: "bloqueado",
};

type EventFilter = "DEAD" | "FAILED" | "RECEIVED" | "PROCESSED" | "IGNORED";

export default function AdminOperations() {
  const { notify } = useToast();
  const [snapshot, setSnapshot] = useState<DiagnosticsSnapshot | null>(null);
  const [loading, setLoading] = useState(false);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      setSnapshot(await api.admin.diagnostics());
    } catch {
      notify("error", "Não foi possível carregar o diagnóstico");
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return (
    <div>
      <PageHeader title="Operações" description="Saúde das integrações, filas de processamento e ferramentas de suporte."
        actions={<Button variant="secondary" size="sm" onClick={refresh} loading={loading}><RefreshCw size={14} aria-hidden /> Atualizar</Button>} />

      {!snapshot ? <Skeleton className="h-28" /> : (
        <>
          <div className="grid gap-px overflow-hidden rounded-lg border border-line bg-line sm:grid-cols-2 lg:grid-cols-3">
            {snapshot.components.map((c) => (
              <div key={c.name} className="bg-surface-card p-4">
                <p className="text-xs text-ink-muted">{COMPONENT_LABEL[c.name] ?? c.name}</p>
                <div className="mt-1 flex items-center gap-2">
                  <Pill tone={STATUS_TONE[c.status] ?? "gray"}>{STATUS_LABEL[c.status] ?? c.status}</Pill>
                  {c.latencyMs !== null && <span className="num text-xs text-ink-muted">{c.latencyMs} ms</span>}
                </div>
                {c.detail && <p className={`mt-1.5 text-xs ${c.status === "blocked" ? "text-red-700" : "text-ink-muted"}`}>{c.detail}</p>}
              </div>
            ))}
          </div>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {snapshot.queues.map((q) => (
              <div key={q.name} className="panel p-4">
                <p className="text-[13px] font-medium">{q.name === "payment_events" ? "Webhooks de pagamento" : "E-mails (outbox)"}</p>
                <dl className="mt-2 grid grid-cols-4 gap-2 text-[13px]">
                  <Stat label="Pendentes" value={q.pending} />
                  <Stat label="Com falha" value={q.failed} warn={q.failed > 0} />
                  <Stat label="Esgotados" value={q.dead} warn={q.dead > 0} />
                  <Stat label="Mais antigo" value={q.oldestPendingMinutes === null ? "—" : `${q.oldestPendingMinutes} min`} warn={(q.oldestPendingMinutes ?? 0) > 15} />
                </dl>
              </div>
            ))}
          </div>
        </>
      )}

      <PaymentEvents onChanged={refresh} />
      <Outbox onChanged={refresh} />
      <Impersonations />
      <AuditIntegrity />
    </div>
  );
}

function Stat({ label, value, warn }: { label: string; value: number | string; warn?: boolean }) {
  return (
    <div>
      <dt className="text-xs text-ink-muted">{label}</dt>
      <dd className={`num font-medium ${warn ? "text-red-700" : ""}`}>{value}</dd>
    </div>
  );
}

function PaymentEvents({ onChanged }: { onChanged: () => void }) {
  const { notify } = useToast();
  const [filter, setFilter] = useState<EventFilter>("DEAD");
  const [data, setData] = useState<PageResult<PaymentEventRow> | null>(null);
  const [busy, setBusy] = useState<number | "all" | null>(null);

  const load = useCallback(() => api.admin.paymentEvents(filter).then(setData).catch(() => notify("error", "Não foi possível carregar os eventos")), [filter, notify]);
  useEffect(() => { setData(null); load(); }, [load]);

  async function replay(id: number | "all") {
    setBusy(id);
    try {
      if (id === "all") notify("success", `${(await api.admin.replayDead()).replayed} eventos reenviados para processamento`);
      else { await api.admin.replayEvent(id); notify("success", "Evento reenviado para processamento"); }
      await load();
      onChanged();
    } catch (e) {
      notify("error", e instanceof ApiError ? e.message : "Não foi possível reprocessar");
    } finally {
      setBusy(null);
    }
  }

  return (
    <section aria-labelledby="events-title" className="mt-8">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <h2 id="events-title" className="text-sm font-medium">Webhooks de pagamento</h2>
        <div className="flex items-center gap-2">
          <Tabs id="event-filter" label="Filtro de eventos" value={filter} onChange={setFilter}
            tabs={[{ value: "DEAD", label: "Esgotados" }, { value: "FAILED", label: "Com falha" }, { value: "RECEIVED", label: "Na fila" }, { value: "PROCESSED", label: "Processados" }, { value: "IGNORED", label: "Ignorados" }]} />
          {filter === "DEAD" && data && data.total > 0 && <Button size="sm" onClick={() => replay("all")} loading={busy === "all"}>Reprocessar todos</Button>}
        </div>
      </div>
      <EventTable data={data} busy={busy} onReplay={replay} />
    </section>
  );
}

function EventTable({ data, busy, onReplay }: { data: PageResult<PaymentEventRow> | null; busy: number | "all" | null; onReplay: (id: number) => void }) {
  if (!data) return <Skeleton className="h-32" />;
  if (data.items.length === 0) return <p className="panel px-4 py-6 text-center text-[13px] text-ink-muted">Nenhum evento neste filtro.</p>;
  return (
    <div className="panel overflow-x-auto">
      <table className="w-full min-w-[760px] text-[13px]">
        <caption className="sr-only">Eventos de pagamento</caption>
        <thead>
          <tr className="border-b border-line text-left text-xs text-ink-muted">
            <th scope="col" className="px-4 py-2 font-medium">Recebido</th>
            <th scope="col" className="px-4 py-2 font-medium">Provedor / tipo</th>
            <th scope="col" className="px-4 py-2 text-right font-medium">Tentativas</th>
            <th scope="col" className="px-4 py-2 font-medium">Último erro</th>
            <th scope="col" className="px-4 py-2"><span className="sr-only">Ação</span></th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {data.items.map((e) => (
            <tr key={e.id}>
              <td className="px-4 py-2 num text-ink-soft">{new Date(e.receivedAt).toLocaleString("pt-BR")}</td>
              <td className="px-4 py-2"><p>{e.provider} · {e.eventType}</p><p className="truncate font-mono text-2xs text-ink-muted">{e.eventId}</p></td>
              <td className="px-4 py-2 text-right num">{e.attempts}</td>
              <td className="max-w-[260px] truncate px-4 py-2 text-ink-soft" title={e.lastError ?? undefined}>{e.lastError ?? "—"}</td>
              <td className="px-4 py-2 text-right">
                {e.status !== "PROCESSED" && <Button size="sm" variant="ghost" onClick={() => onReplay(e.id)} loading={busy === e.id}>Reprocessar</Button>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Outbox({ onChanged }: { onChanged: () => void }) {
  const { notify } = useToast();
  const [data, setData] = useState<PageResult<OutboxRow> | null>(null);
  const load = useCallback(() => api.admin.outbox("FAILED").then(setData).catch(() => notify("error", "Não foi possível carregar os e-mails")), [notify]);
  useEffect(() => { load(); }, [load]);

  async function retry(id: number) {
    try {
      await api.admin.retryOutbox(id);
      notify("success", "E-mail voltou para a fila de envio");
      load();
      onChanged();
    } catch (e) {
      notify("error", e instanceof ApiError ? e.message : "Não foi possível reenviar");
    }
  }

  return (
    <section aria-labelledby="outbox-title" className="mt-8">
      <h2 id="outbox-title" className="mb-3 text-sm font-medium">E-mails que falharam</h2>
      {!data ? <Skeleton className="h-24" /> : data.items.length === 0 ? (
        <p className="panel px-4 py-6 text-center text-[13px] text-ink-muted">Nenhum e-mail com falha.</p>
      ) : (
        <ul className="panel divide-y divide-line text-[13px]">
          {data.items.map((o) => (
            <li key={o.id} className="flex items-center justify-between gap-3 px-4 py-2.5">
              <div className="min-w-0">
                <p className="truncate font-medium">{o.subject}</p>
                <p className="truncate text-xs text-ink-muted">{o.recipient} · {o.attempts} tentativas · {o.lastError ?? "sem detalhe"}</p>
              </div>
              <Button size="sm" variant="ghost" onClick={() => retry(o.id)}>Reenviar</Button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function Impersonations() {
  const { notify } = useToast();
  const [sessions, setSessions] = useState<ImpersonationSession[] | null>(null);
  const load = useCallback(() => api.admin.impersonations().then(setSessions).catch(() => setSessions([])), []);
  useEffect(() => { load(); }, [load]);

  async function revoke(id: string) {
    try {
      await api.admin.revokeImpersonation(id);
      notify("success", "Sessão de suporte encerrada");
      load();
    } catch (e) {
      notify("error", e instanceof ApiError ? e.message : "Não foi possível encerrar");
    }
  }

  return (
    <section aria-labelledby="imp-title" className="mt-8">
      <h2 id="imp-title" className="mb-3 text-sm font-medium">Sessões de suporte ativas</h2>
      {!sessions ? <Skeleton className="h-16" /> : sessions.length === 0 ? (
        <p className="panel px-4 py-6 text-center text-[13px] text-ink-muted">Nenhuma sessão ativa.</p>
      ) : (
        <ul className="panel divide-y divide-line text-[13px]">
          {sessions.map((s) => (
            <li key={s.id} className="flex items-center justify-between gap-3 px-4 py-2.5">
              <div className="min-w-0">
                <p className="truncate">Negócio #{s.businessId} · admin #{s.adminId}</p>
                <p className="truncate text-xs text-ink-muted">{s.reason} · expira {new Date(s.expiresAt).toLocaleTimeString("pt-BR")}</p>
              </div>
              <Button size="sm" variant="danger" onClick={() => revoke(s.id)}>Encerrar</Button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function AuditIntegrity() {
  const { notify } = useToast();
  const [result, setResult] = useState<AuditVerification | null>(null);
  const [busy, setBusy] = useState(false);

  async function verify() {
    setBusy(true);
    try {
      setResult(await api.admin.verifyAudit());
    } catch {
      notify("error", "Não foi possível verificar a auditoria");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section aria-labelledby="audit-title" className="mt-8">
      <div className="panel flex flex-wrap items-center justify-between gap-3 p-4">
        <div>
          <h2 id="audit-title" className="text-sm font-medium">Integridade da auditoria</h2>
          <p className="mt-0.5 text-[13px] text-ink-soft">Cada registro guarda o hash do anterior. Qualquer alteração ou remoção direta no banco quebra a cadeia.</p>
          {result && (
            <p role="status" className={`mt-2 text-[13px] ${result.intact ? "text-brand-700" : "text-red-700"}`}>
              {result.intact
                ? `Íntegra: ${result.checked} registros verificados.`
                : `Violação no registro #${result.firstBrokenId}: ${result.reason}. ${result.checked} registros íntegros antes dele.`}
            </p>
          )}
        </div>
        <Button variant="secondary" onClick={verify} loading={busy}>Verificar agora</Button>
      </div>
    </section>
  );
}
