import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { Download, Eye, RotateCcw, Trash2 } from "lucide-react";
import { api, ApiError } from "../lib/api";
import { useToast } from "../lib/toast";
import { beginImpersonation } from "../lib/impersonation";
import { PLAN_INFO, segmentLabel } from "../lib/labels";
import type { AdminBusinessDetail, AdminBusinessRow, FeatureFlagState, SubscriptionStatus } from "../lib/types";
import { PageHeader } from "../components/ui/PageHeader";
import { Button } from "../components/ui/Button";
import { Textarea, inputStyles } from "../components/ui/Field";
import { Skeleton } from "../components/ui/Spinner";
import { Drawer } from "../components/ui/Drawer";
import { Modal } from "../components/ui/Modal";
import { Pill } from "../components/ui/Badge";

const STATUS: { value: SubscriptionStatus; label: string }[] = [
  { value: "TRIAL", label: "Em teste" },
  { value: "ACTIVE", label: "Ativo" },
  { value: "PAST_DUE", label: "Pagamento pendente" },
  { value: "SUSPENDED", label: "Suspenso" },
  { value: "CANCELED", label: "Cancelado" },
];

type ReasonAction = "impersonate" | "deactivate";

export default function AdminBusinesses() {
  const { notify } = useToast();
  const [search, setSearch] = useState("");
  const [rows, setRows] = useState<AdminBusinessRow[] | null>(null);
  const [selected, setSelected] = useState<AdminBusinessRow | null>(null);

  const load = (term?: string) => api.admin.businesses(term).then(setRows).catch(() => notify("error", "Não foi possível carregar os negócios"));

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function changeStatus(b: AdminBusinessRow, status: SubscriptionStatus) {
    try {
      await api.admin.businessStatus(b.id, status);
      setRows((r) => r && r.map((x) => (x.id === b.id ? { ...x, subscriptionStatus: status } : x)));
      notify("success", "Situação atualizada");
    } catch (e) {
      notify("error", e instanceof ApiError ? e.message : "Não foi possível alterar");
    }
  }

  return (
    <div>
      <PageHeader title="Negócios" description={rows ? `${rows.length} negócios cadastrados` : undefined} />
      <form onSubmit={(e: FormEvent) => { e.preventDefault(); load(search.trim() || undefined); }} className="mb-4 flex max-w-md gap-2">
        <input aria-label="Buscar negócios" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Buscar por nome ou endereço" className={inputStyles} />
        <Button type="submit" variant="secondary">Buscar</Button>
      </form>
      {!rows ? (
        <Skeleton className="h-80 w-full" />
      ) : (
        <div className="panel overflow-x-auto">
          <table className="w-full min-w-[900px] text-[13px]">
            <thead>
              <tr className="border-b border-line text-left text-xs text-ink-muted">
                <th scope="col" className="px-4 py-2.5 font-medium">Negócio</th>
                <th scope="col" className="px-4 py-2.5 font-medium">Plano</th>
                <th scope="col" className="px-4 py-2.5 text-right font-medium">Equipe</th>
                <th scope="col" className="px-4 py-2.5 text-right font-medium">Clientes</th>
                <th scope="col" className="px-4 py-2.5 font-medium">Criado em</th>
                <th scope="col" className="px-4 py-2.5 font-medium">Situação</th>
                <th scope="col" className="px-4 py-2.5"><span className="sr-only">Detalhes</span></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {rows.map((b) => (
                <tr key={b.id} className={b.deletedAt ? "bg-surface text-ink-muted" : "hover:bg-surface"}>
                  <td className="px-4 py-2.5">
                    <p className="flex items-center gap-2 font-medium">
                      {b.name}
                      {b.deletedAt && <Pill tone="red">Desativado</Pill>}
                    </p>
                    <p className="text-xs text-ink-muted">{segmentLabel(b.segment)} · /agendar/{b.slug}</p>
                  </td>
                  <td className="px-4 py-2.5 text-ink-soft">{PLAN_INFO[b.plan].name}</td>
                  <td className="px-4 py-2.5 text-right num">{b.staff}</td>
                  <td className="px-4 py-2.5 text-right num">{b.clients}</td>
                  <td className="px-4 py-2.5 text-ink-soft num">{new Date(b.createdAt).toLocaleDateString("pt-BR")}</td>
                  <td className="px-4 py-2.5">
                    <select aria-label={`Status da assinatura de ${b.name}`} value={b.subscriptionStatus} disabled={!!b.deletedAt}
                      onChange={(e) => changeStatus(b, e.target.value as SubscriptionStatus)} className={`${inputStyles} h-8 w-44`}>
                      {STATUS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
                    </select>
                  </td>
                  <td className="px-4 py-2.5 text-right">
                    <Button size="sm" variant="ghost" onClick={() => setSelected(b)}>Detalhes</Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <BusinessDrawer business={selected} onClose={() => setSelected(null)} onChanged={() => load(search.trim() || undefined)} />
    </div>
  );
}

function BusinessDrawer({ business, onClose, onChanged }: { business: AdminBusinessRow | null; onClose: () => void; onChanged: () => void }) {
  const { notify } = useToast();
  const [detail, setDetail] = useState<AdminBusinessDetail | null>(null);
  const [action, setAction] = useState<ReasonAction | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  useEffect(() => {
    setDetail(null);
    if (business) api.admin.businessDetail(business.id).then(setDetail).catch(() => notify("error", "Não foi possível carregar os detalhes"));
  }, [business, notify]);

  if (!business) return <Drawer open={false} onClose={onClose} title="">{null}</Drawer>;

  async function setFlag(flag: FeatureFlagState, value: string) {
    if (!business) return;
    const enabled = value === "default" ? null : value === "on";
    setBusy(flag.key);
    try {
      const flags = await api.admin.setBusinessFlag(business.id, flag.key, enabled);
      setDetail((d) => d && { ...d, flags });
      notify("success", "Flag atualizada");
    } catch (e) {
      notify("error", e instanceof ApiError ? e.message : "Não foi possível alterar a flag");
    } finally {
      setBusy(null);
    }
  }

  async function exportData() {
    if (!business) return;
    setBusy("export");
    try {
      await api.admin.exportBusiness(business.id);
      notify("success", "Exportação gerada e registrada na auditoria");
    } catch (e) {
      notify("error", e instanceof ApiError ? e.message : "Não foi possível exportar");
    } finally {
      setBusy(null);
    }
  }

  async function restore() {
    if (!business) return;
    setBusy("restore");
    try {
      await api.admin.restoreBusiness(business.id);
      notify("success", "Negócio reativado");
      onChanged();
      onClose();
    } catch (e) {
      notify("error", e instanceof ApiError ? e.message : "Não foi possível reativar");
    } finally {
      setBusy(null);
    }
  }

  const usage = detail?.usage;

  return (
    <Drawer open onClose={onClose} title={business.name} subtitle={`/agendar/${business.slug}`}>
      <div className="space-y-6">
        <section aria-labelledby="usage-title">
          <h3 id="usage-title" className="mb-2 text-xs font-medium uppercase tracking-wide text-ink-muted">Consumo</h3>
          {!usage ? <Skeleton className="h-24" /> : (
            <dl className="grid grid-cols-2 gap-px overflow-hidden rounded border border-line bg-line text-[13px]">
              {[
                ["Requisições (30 dias)", usage.requestsLast30Days],
                ["Agendamentos no mês", usage.appointmentsThisMonth],
                ["Agendamentos no total", usage.appointmentsTotal],
                ["Clientes", usage.clients],
                ["Equipe", usage.staff],
                ["Registros no banco", `${usage.records} · ${formatBytes(usage.estimatedBytes)}`],
              ].map(([label, value]) => (
                <div key={label as string} className="bg-surface-card px-3 py-2">
                  <dt className="text-xs text-ink-muted">{label}</dt>
                  <dd className="num font-medium">{value}</dd>
                </div>
              ))}
            </dl>
          )}
        </section>

        <section aria-labelledby="flags-title">
          <h3 id="flags-title" className="mb-2 text-xs font-medium uppercase tracking-wide text-ink-muted">Recursos (feature flags)</h3>
          {!detail ? <Skeleton className="h-16" /> : (
            <ul className="divide-y divide-line rounded border border-line">
              {detail.flags.map((flag) => (
                <li key={flag.key} className="space-y-2 px-3 py-2.5">
                  <div>
                    <p className="text-[13px] font-medium">{flag.description}</p>
                    <p className="font-mono text-2xs text-ink-muted">{flag.key} · padrão global {flag.globalDefault ? "ligado" : "desligado"}</p>
                  </div>
                  <select aria-label={`Valor de ${flag.key}`} disabled={busy === flag.key || !!business.deletedAt}
                    value={flag.overridden ? (flag.enabled ? "on" : "off") : "default"} onChange={(e) => setFlag(flag, e.target.value)}
                    className={`${inputStyles} h-8`}>
                    <option value="default">Padrão ({flag.globalDefault ? "ligado" : "desligado"})</option>
                    <option value="on">Ligado</option>
                    <option value="off">Desligado</option>
                  </select>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section aria-labelledby="support-title">
          <h3 id="support-title" className="mb-2 text-xs font-medium uppercase tracking-wide text-ink-muted">Suporte e dados</h3>
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" size="sm" onClick={() => setAction("impersonate")} disabled={!!business.deletedAt}>
              <Eye size={14} aria-hidden /> Ver como lojista
            </Button>
            <Button variant="secondary" size="sm" onClick={exportData} loading={busy === "export"}>
              <Download size={14} aria-hidden /> Exportar dados (LGPD)
            </Button>
            {business.deletedAt ? (
              <Button variant="secondary" size="sm" onClick={restore} loading={busy === "restore"}>
                <RotateCcw size={14} aria-hidden /> Reativar negócio
              </Button>
            ) : (
              <Button variant="danger" size="sm" onClick={() => setAction("deactivate")}>
                <Trash2 size={14} aria-hidden /> Desativar negócio
              </Button>
            )}
          </div>
          {detail && detail.impersonations.length > 0 && (
            <div className="mt-3">
              <p className="mb-1 text-xs text-ink-muted">Acessos de suporte recentes</p>
              <ul className="space-y-1 text-xs">
                {detail.impersonations.slice(0, 5).map((s) => (
                  <li key={s.id} className="flex items-start justify-between gap-2">
                    <span className="min-w-0 text-ink-soft">{new Date(s.createdAt).toLocaleString("pt-BR")} · {s.reason}</span>
                    <Pill tone={s.active ? "amber" : "gray"} dot={false}>{s.active ? "ativa" : s.revokedAt ? "encerrada" : "expirada"}</Pill>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      </div>

      <ReasonModal
        action={action}
        business={business}
        onClose={() => setAction(null)}
        onDone={() => {
          setAction(null);
          onChanged();
          onClose();
        }}
      />
    </Drawer>
  );
}

function ReasonModal({ action, business, onClose, onDone }: { action: ReasonAction | null; business: AdminBusinessRow; onClose: () => void; onDone: () => void }) {
  const { notify } = useToast();
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => setReason(""), [action]);

  const valid = reason.trim().length >= 10 && reason.trim().length <= 300;

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!valid || busy || !action) return;
    setBusy(true);
    try {
      if (action === "impersonate") {
        beginImpersonation(await api.admin.impersonate(business.id, reason.trim()));
        return;
      }
      await api.admin.deactivateBusiness(business.id, reason.trim());
      notify("success", "Negócio desativado. O login e a página pública foram bloqueados.");
      onDone();
    } catch (err) {
      notify("error", err instanceof ApiError ? err.message : "Não foi possível concluir");
    } finally {
      setBusy(false);
    }
  }

  const impersonate = action === "impersonate";
  return (
    <Modal open={!!action} onClose={onClose} width="sm" title={impersonate ? "Ver como lojista" : "Desativar negócio"}
      description={impersonate
        ? "Acesso somente leitura por 15 minutos, registrado na auditoria com o motivo."
        : "O login da equipe e a página pública ficam bloqueados. Os dados são mantidos e você pode reativar depois."}>
      <form onSubmit={submit} className="space-y-4">
        <Textarea label="Motivo" hint={`${reason.trim().length}/300`} value={reason} onChange={(e) => setReason(e.target.value)} maxLength={300}
          placeholder={impersonate ? "Ex.: cliente relatou erro ao salvar horário" : "Ex.: pedido de encerramento do titular"} required data-autofocus />
        <div className="flex justify-end gap-2">
          <Button type="button" variant="ghost" onClick={onClose} disabled={busy}>Cancelar</Button>
          <Button type="submit" variant={impersonate ? "primary" : "danger"} loading={busy} disabled={!valid}>
            {impersonate ? "Entrar em modo suporte" : "Desativar"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}
