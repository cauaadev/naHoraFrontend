import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { api, ApiError } from "../lib/api";
import { useToast } from "../lib/toast";
import { formatCurrency } from "../lib/format";
import { newIdempotencyKey } from "../lib/idempotency";
import type { AdminInvoiceRow, DunningPolicy, PageResult, RefundView } from "../lib/types";
import { PageHeader } from "../components/ui/PageHeader";
import { Button } from "../components/ui/Button";
import { Input, Select, Textarea } from "../components/ui/Field";
import { Skeleton } from "../components/ui/Spinner";
import { Modal } from "../components/ui/Modal";
import { Pill } from "../components/ui/Badge";
import { SettingsSection } from "../components/ui/SettingsSection";

const STATUS_TONE: Record<string, "green" | "amber" | "red" | "gray"> = {
  RECEIVED: "green", CONFIRMED: "green", PENDING: "amber", OVERDUE: "red", REJECTED: "red", UNDERPAID: "red", REFUNDED: "gray", CANCELED: "gray",
};

export default function AdminBilling() {
  const { notify } = useToast();
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(0);
  const [data, setData] = useState<PageResult<AdminInvoiceRow> | null>(null);
  const [refunding, setRefunding] = useState<AdminInvoiceRow | null>(null);

  const load = () => api.admin.invoices({ status: status || undefined, page }).then(setData).catch(() => notify("error", "Não foi possível carregar as faturas"));

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, page]);

  return (
    <div>
      <PageHeader title="Cobrança" description="Faturas de todos os negócios, reembolsos e régua de inadimplência." />

      <DunningSection />

      <section aria-labelledby="invoices-title" className="mt-8">
        <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
          <h2 id="invoices-title" className="text-sm font-medium">Faturas</h2>
          <div className="w-52">
            <Select label="Situação" value={status} onChange={(e) => { setStatus(e.target.value); setPage(0); }}>
              <option value="">Todas</option>
              <option value="RECEIVED">Pagas</option>
              <option value="PENDING">Aguardando</option>
              <option value="REFUNDED">Reembolsadas</option>
              <option value="UNDERPAID">Pagas a menor</option>
              <option value="REJECTED">Recusadas</option>
            </Select>
          </div>
        </div>
        {!data ? <Skeleton className="h-64" /> : (
          <div className="panel overflow-x-auto">
            <table className="w-full min-w-[860px] text-[13px]">
              <caption className="sr-only">Faturas</caption>
              <thead>
                <tr className="border-b border-line text-left text-xs text-ink-muted">
                  <th scope="col" className="px-4 py-2.5 font-medium">Negócio</th>
                  <th scope="col" className="px-4 py-2.5 font-medium">Provedor</th>
                  <th scope="col" className="px-4 py-2.5 font-medium">Vencimento</th>
                  <th scope="col" className="px-4 py-2.5 text-right font-medium">Valor</th>
                  <th scope="col" className="px-4 py-2.5 text-right font-medium">Reembolsado</th>
                  <th scope="col" className="px-4 py-2.5 font-medium">Situação</th>
                  <th scope="col" className="px-4 py-2.5"><span className="sr-only">Ações</span></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {data.items.length === 0 && (
                  <tr><td colSpan={7} className="px-4 py-6 text-center text-ink-muted">Nenhuma fatura encontrada.</td></tr>
                )}
                {data.items.map((i) => {
                  const refundable = i.provider === "stripe" && i.paidAt && Number(i.refunded) < Number(i.value);
                  return (
                    <tr key={i.id}>
                      <td className="px-4 py-2.5">
                        <p className="font-medium">{i.businessName}</p>
                        <p className="font-mono text-2xs text-ink-muted">#{i.id} · {i.providerPaymentId}</p>
                      </td>
                      <td className="px-4 py-2.5 text-ink-soft">{i.provider}{i.billingType ? ` · ${i.billingType}` : ""}</td>
                      <td className="px-4 py-2.5 num text-ink-soft">{new Date(`${i.dueDate}T12:00:00`).toLocaleDateString("pt-BR")}</td>
                      <td className="px-4 py-2.5 text-right num">{formatCurrency(i.value)}</td>
                      <td className="px-4 py-2.5 text-right num text-ink-soft">{Number(i.refunded) > 0 ? formatCurrency(i.refunded) : "—"}</td>
                      <td className="px-4 py-2.5"><Pill tone={STATUS_TONE[i.status] ?? "gray"}>{i.status}</Pill></td>
                      <td className="px-4 py-2.5 text-right">
                        {refundable && <Button size="sm" variant="ghost" onClick={() => setRefunding(i)}>Reembolsar</Button>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        {data && data.total > data.size && (
          <div className="mt-3 flex items-center justify-end gap-2 text-[13px]">
            <Button size="sm" variant="secondary" disabled={page === 0} onClick={() => setPage((p) => p - 1)}>Anterior</Button>
            <span className="num text-ink-muted">{page + 1} de {Math.ceil(data.total / data.size)}</span>
            <Button size="sm" variant="secondary" disabled={(page + 1) * data.size >= data.total} onClick={() => setPage((p) => p + 1)}>Próxima</Button>
          </div>
        )}
      </section>

      <RefundModal invoice={refunding} onClose={() => setRefunding(null)} onDone={() => { setRefunding(null); load(); }} />
    </div>
  );
}

function DunningSection() {
  const { notify } = useToast();
  const [policy, setPolicy] = useState<DunningPolicy | null>(null);
  const [reminders, setReminders] = useState("");
  const [saving, setSaving] = useState(false);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    api.admin.dunning().then((p) => { setPolicy(p); setReminders(p.reminderDays.join(", ")); }).catch(() => notify("error", "Não foi possível carregar a régua"));
  }, [notify]);

  if (!policy) return <Skeleton className="h-48" />;

  async function save(e: FormEvent) {
    e.preventDefault();
    if (!policy) return;
    const days = reminders.split(",").map((d) => Number(d.trim())).filter((d) => Number.isInteger(d) && d > 0);
    setSaving(true);
    try {
      const saved = await api.admin.updateDunning({ ...policy, reminderDays: days });
      setPolicy(saved);
      setReminders(saved.reminderDays.join(", "));
      notify("success", "Régua salva");
    } catch (err) {
      notify("error", err instanceof ApiError ? err.message : "Não foi possível salvar");
    } finally {
      setSaving(false);
    }
  }

  async function runNow() {
    setRunning(true);
    try {
      const r = await api.admin.runDunning();
      notify("success", `${r.evaluated} avaliados · ${r.reminders} lembretes · ${r.suspended} suspensos · ${r.canceled} cancelados${r.failures ? ` · ${r.failures} falhas` : ""}`);
    } catch (err) {
      notify("error", err instanceof ApiError ? err.message : "Não foi possível executar");
    } finally {
      setRunning(false);
    }
  }

  return (
    <SettingsSection title="Régua de inadimplência" description="Roda todo dia às 9h30. Pagamento confirmado reativa a conta na hora. Cobranças no cartão têm novas tentativas automáticas do Stripe; Pix e boleto dependem dos lembretes."
      footer={<div className="flex gap-2"><Button variant="ghost" onClick={runNow} loading={running}>Executar agora</Button><Button onClick={save} loading={saving}>Salvar</Button></div>}>
      <form onSubmit={save} className="grid gap-4 sm:grid-cols-3">
        <Input label="Lembretes (dias após vencer)" hint="até 6" value={reminders} onChange={(e) => setReminders(e.target.value)} placeholder="1, 3, 5" />
        <Input label="Suspender após (dias)" hint="0 desliga" type="number" min={0} max={90} value={policy.suspendAfterDays}
          onChange={(e) => setPolicy({ ...policy, suspendAfterDays: Number(e.target.value) })} />
        <Input label="Cancelar após (dias)" hint="0 desliga" type="number" min={0} max={365} value={policy.cancelAfterDays}
          onChange={(e) => setPolicy({ ...policy, cancelAfterDays: Number(e.target.value) })} />
      </form>
      <p className="text-xs text-ink-muted">
        Suspenso = agendamento online pausado, dados preservados. Lembretes reenviam um Pix válido quando o negócio paga por Pix.
      </p>
    </SettingsSection>
  );
}

function RefundModal({ invoice, onClose, onDone }: { invoice: AdminInvoiceRow | null; onClose: () => void; onDone: () => void }) {
  const { notify } = useToast();
  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState("");
  const [revoke, setRevoke] = useState(false);
  const [busy, setBusy] = useState(false);
  const [history, setHistory] = useState<RefundView[]>([]);
  const keyRef = useRef(newIdempotencyKey());

  useEffect(() => {
    if (!invoice) return;
    keyRef.current = newIdempotencyKey();
    setAmount("");
    setReason("");
    setRevoke(false);
    api.admin.refunds(invoice.id).then(setHistory).catch(() => setHistory([]));
  }, [invoice]);

  if (!invoice) return <Modal open={false} onClose={onClose} title="">{null}</Modal>;
  const available = Number(invoice.value) - Number(invoice.refunded);
  const parsed = amount.trim() ? Number(amount.replace(",", ".")) : null;
  const amountError = parsed !== null && (!(parsed > 0) || parsed > available + 0.001) ? `Informe um valor entre R$ 0,01 e ${formatCurrency(available)}` : undefined;
  const full = parsed === null || Math.abs(parsed - available) < 0.001;
  const valid = !amountError && reason.trim().length >= 10;

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!invoice || !valid || busy) return;
    setBusy(true);
    try {
      const r = await api.admin.refund(invoice.id, { amount: parsed ?? undefined, reason: reason.trim(), revokeAccess: full && revoke }, keyRef.current);
      notify(r.status === "APPROVED" ? "success" : "error", r.status === "APPROVED" ? `Reembolso de ${formatCurrency(r.amount)} aprovado` : "O Stripe recusou o reembolso");
      onDone();
    } catch (err) {
      notify("error", err instanceof ApiError ? err.message : "Não foi possível reembolsar");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal open onClose={onClose} width="sm" title="Reembolsar fatura" description={`${invoice.businessName} · pago ${formatCurrency(invoice.value)} · disponível ${formatCurrency(available)}`}>
      <form onSubmit={submit} className="space-y-4">
        <Input label="Valor" hint="vazio = reembolso total" inputMode="decimal" prefix="R$" value={amount} onChange={(e) => setAmount(e.target.value)}
          placeholder={available.toFixed(2).replace(".", ",")} error={amountError} data-autofocus />
        <Textarea label="Motivo" hint="fica na auditoria" value={reason} onChange={(e) => setReason(e.target.value)} maxLength={300} required />
        <label className={`flex items-start gap-2.5 text-[13px] ${full ? "text-ink-soft" : "text-ink-muted"}`}>
          <input type="checkbox" className="mt-0.5 h-4 w-4 accent-ink" checked={revoke && full} disabled={!full} onChange={(e) => setRevoke(e.target.checked)} />
          <span>Cancelar a assinatura e o acesso do negócio (só no reembolso total)</span>
        </label>
        {history.length > 0 && (
          <div>
            <p className="mb-1 text-xs text-ink-muted">Reembolsos anteriores</p>
            <ul className="space-y-1 text-xs text-ink-soft">
              {history.map((h) => <li key={h.id} className="num">{new Date(h.createdAt).toLocaleString("pt-BR")} · {formatCurrency(h.amount)} · {h.status} · {h.reason}</li>)}
            </ul>
          </div>
        )}
        <div className="flex justify-end gap-2">
          <Button type="button" variant="ghost" onClick={onClose} disabled={busy}>Cancelar</Button>
          <Button type="submit" variant="danger" loading={busy} disabled={!valid}>Reembolsar {parsed ? formatCurrency(parsed) : formatCurrency(available)}</Button>
        </div>
      </form>
    </Modal>
  );
}
