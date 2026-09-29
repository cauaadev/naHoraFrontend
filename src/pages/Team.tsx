import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Plus, Users } from "lucide-react";
import { api, ApiError } from "../lib/api";
import { useAuth } from "../lib/auth";
import { useToast } from "../lib/toast";
import { formatPhone } from "../lib/format";
import type { Billing, UserResponse } from "../lib/types";
import { PageHeader } from "../components/ui/PageHeader";
import { Button } from "../components/ui/Button";
import { Avatar } from "../components/ui/Avatar";
import { Pill, RoleBadge } from "../components/ui/Badge";
import { EmptyState } from "../components/ui/EmptyState";
import { Skeleton } from "../components/ui/Spinner";
import { ConfirmDialog } from "../components/ui/ConfirmDialog";
import { RowMenu } from "../components/ui/RowMenu";
import { StaffFormModal } from "../components/users/StaffFormModal";
import { UserEditModal } from "../components/users/UserEditModal";

export default function Team() {
  const { user } = useAuth();
  const { notify } = useToast();
  const [team, setTeam] = useState<UserResponse[]>([]);
  const [billing, setBilling] = useState<Billing | null>(null);
  const [loading, setLoading] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);
  const [editing, setEditing] = useState<UserResponse | null>(null);
  const [removing, setRemoving] = useState<UserResponse | null>(null);

  async function load() {
    try {
      const [t, b] = await Promise.all([api.team.list(), api.business.billing()]);
      setTeam(t);
      setBilling(b);
    } catch {
      notify("error", "Não foi possível carregar a equipe");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const limit = billing?.professionalsLimit;
  const used = billing?.professionalsUsed ?? 0;

  return (
    <div>
      <PageHeader
        title="Equipe"
        description={billing ? (limit ? `${used} de ${limit} profissionais do seu plano atendendo na agenda.` : `${used} profissionais atendendo na agenda.`) : undefined}
        actions={<Button onClick={() => setCreateOpen(true)}><Plus size={15} /> Adicionar pessoa</Button>}
      />

      {limit && used >= limit && billing?.subscriptionStatus !== "TRIAL" && (
        <div className="panel mb-4 flex items-center justify-between px-4 py-3 text-[13px]">
          <span className="text-ink-soft">Você atingiu o limite de profissionais do seu plano.</span>
          <Link to="/app/configuracoes?aba=plano" className="font-medium text-ink underline underline-offset-2">Ver planos</Link>
        </div>
      )}

      {loading ? (
        <Skeleton className="h-48 w-full" />
      ) : team.length === 0 ? (
        <EmptyState icon={Users} title="Nenhuma pessoa na equipe" />
      ) : (
        <div className="panel overflow-x-auto">
          <table className="w-full min-w-[680px] text-[13px]">
            <thead>
              <tr className="border-b border-line text-left text-xs text-ink-muted">
                <th className="px-4 py-2.5 font-medium">Nome</th>
                <th className="px-4 py-2.5 font-medium">Contato</th>
                <th className="px-4 py-2.5 font-medium">Permissão</th>
                <th className="px-4 py-2.5 font-medium">Agenda</th>
                <th className="px-4 py-2.5 text-right font-medium">Comissão</th>
                <th className="w-10" />
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {team.map((m) => (
                <tr key={m.id} className={`hover:bg-surface ${!m.active ? "text-ink-muted" : ""}`}>
                  <td className="px-4 py-2.5">
                    <div className="flex items-center gap-2.5">
                      <Avatar name={m.name} />
                      <span className="font-medium">{m.name}{m.id === user?.id && <span className="ml-1 font-normal text-ink-muted">(você)</span>}</span>
                    </div>
                  </td>
                  <td className="px-4 py-2.5 text-ink-soft">
                    <p>{m.email}</p>
                    <p className="text-xs text-ink-muted num">{formatPhone(m.telefone)}</p>
                  </td>
                  <td className="px-4 py-2.5"><RoleBadge role={m.role} /></td>
                  <td className="px-4 py-2.5">{!m.active ? <Pill tone="red">Inativo</Pill> : m.bookable ? <Pill tone="green">Atende</Pill> : <Pill>Não atende</Pill>}</td>
                  <td className="px-4 py-2.5 text-right num">{m.commissionPercent != null ? `${String(m.commissionPercent).replace(".", ",")}%` : "—"}</td>
                  <td className="px-2 py-2.5">
                    <RowMenu items={[
                      { label: "Editar", onClick: () => setEditing(m) },
                      ...(m.id !== user?.id ? [{ label: "Remover", onClick: () => setRemoving(m), danger: true }] : []),
                    ]} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <StaffFormModal open={createOpen} onClose={() => setCreateOpen(false)} onSaved={load} />
      <UserEditModal member={editing} onClose={() => setEditing(null)} onSaved={load} />
      <ConfirmDialog
        open={!!removing}
        onClose={() => setRemoving(null)}
        title={`Remover ${removing?.name ?? ""}`}
        description="Se a pessoa já tiver atendimentos, o acesso é desativado e o histórico mantido."
        confirmLabel="Remover"
        destructive
        onConfirm={async () => {
          if (!removing) return;
          try {
            await api.team.remove(removing.id);
            notify("success", "Pessoa removida da equipe");
            load();
          } catch (e) {
            notify("error", e instanceof ApiError ? e.message : "Não foi possível remover");
          }
        }}
      />
    </div>
  );
}
