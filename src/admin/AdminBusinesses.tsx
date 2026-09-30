import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { api, ApiError } from "../lib/api";
import { useToast } from "../lib/toast";
import { PLAN_INFO, segmentLabel } from "../lib/labels";
import type { AdminBusinessRow, SubscriptionStatus } from "../lib/types";
import { PageHeader } from "../components/ui/PageHeader";
import { Button } from "../components/ui/Button";
import { inputStyles } from "../components/ui/Field";
import { Skeleton } from "../components/ui/Spinner";

const STATUS: { value: SubscriptionStatus; label: string }[] = [
  { value: "TRIAL", label: "Em teste" },
  { value: "ACTIVE", label: "Ativo" },
  { value: "PAST_DUE", label: "Pagamento pendente" },
  { value: "CANCELED", label: "Cancelado" },
];

export default function AdminBusinesses() {
  const { notify } = useToast();
  const [search, setSearch] = useState("");
  const [rows, setRows] = useState<AdminBusinessRow[] | null>(null);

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
          <table className="w-full min-w-[860px] text-[13px]">
            <thead>
              <tr className="border-b border-line text-left text-xs text-ink-muted">
                <th className="px-4 py-2.5 font-medium">Negócio</th>
                <th className="px-4 py-2.5 font-medium">Plano</th>
                <th className="px-4 py-2.5 text-right font-medium">Equipe</th>
                <th className="px-4 py-2.5 text-right font-medium">Clientes</th>
                <th className="px-4 py-2.5 font-medium">Criado em</th>
                <th className="px-4 py-2.5 font-medium">Situação</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {rows.map((b) => (
                <tr key={b.id} className="hover:bg-surface">
                  <td className="px-4 py-2.5">
                    <p className="font-medium">{b.name}</p>
                    <p className="text-xs text-ink-muted">{segmentLabel(b.segment)} · /agendar/{b.slug}</p>
                  </td>
                  <td className="px-4 py-2.5 text-ink-soft">{PLAN_INFO[b.plan].name}</td>
                  <td className="px-4 py-2.5 text-right num">{b.staff}</td>
                  <td className="px-4 py-2.5 text-right num">{b.clients}</td>
                  <td className="px-4 py-2.5 text-ink-soft num">{new Date(b.createdAt).toLocaleDateString("pt-BR")}</td>
                  <td className="px-4 py-2.5">
                    <select aria-label={`Status da assinatura de ${b.name}`} value={b.subscriptionStatus} onChange={(e) => changeStatus(b, e.target.value as SubscriptionStatus)} className={`${inputStyles} h-8 w-44`}>
                      {STATUS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
