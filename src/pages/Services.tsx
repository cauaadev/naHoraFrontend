import { useEffect, useState } from "react";
import { Plus, Tags } from "lucide-react";
import { api, ApiError } from "../lib/api";
import { useAuth } from "../lib/auth";
import { useToast } from "../lib/toast";
import { formatCurrency, formatDuration, plural } from "../lib/format";
import type { ServiceResponse } from "../lib/types";
import { PageHeader } from "../components/ui/PageHeader";
import { Button } from "../components/ui/Button";
import { EmptyState } from "../components/ui/EmptyState";
import { Skeleton } from "../components/ui/Spinner";
import { Pill } from "../components/ui/Badge";
import { ConfirmDialog } from "../components/ui/ConfirmDialog";
import { RowMenu } from "../components/ui/RowMenu";
import { ServiceFormModal } from "../components/services/ServiceFormModal";

export default function Services() {
  const { isOwner } = useAuth();
  const { notify } = useToast();
  const [services, setServices] = useState<ServiceResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<ServiceResponse | null>(null);
  const [deleting, setDeleting] = useState<ServiceResponse | null>(null);

  async function load() {
    try {
      setServices(await api.services.list());
    } catch {
      notify("error", "Não foi possível carregar os serviços");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div>
      <PageHeader
        title="Serviços"
        description={`${plural(services.filter((s) => s.active).length, "serviço ativo", "serviços ativos")} na página de agendamento`}
        actions={isOwner && <Button onClick={() => { setEditing(null); setFormOpen(true); }}><Plus size={15} /> Novo serviço</Button>}
      />

      {loading ? (
        <Skeleton className="h-56 w-full" />
      ) : services.length === 0 ? (
        <EmptyState icon={Tags} title="Nenhum serviço cadastrado" description="Cadastre os serviços para começar a receber agendamentos."
          action={isOwner && <Button variant="secondary" onClick={() => setFormOpen(true)}>Cadastrar serviço</Button>} />
      ) : (
        <div className="panel overflow-x-auto">
          <table className="w-full min-w-[560px] text-[13px]">
            <thead>
              <tr className="border-b border-line text-left text-xs text-ink-muted">
                <th className="px-4 py-2.5 font-medium">Serviço</th>
                <th className="px-4 py-2.5 font-medium">Duração</th>
                <th className="px-4 py-2.5 text-right font-medium">Preço</th>
                <th className="px-4 py-2.5 font-medium">Status</th>
                {isOwner && <th className="w-10" />}
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {services.map((s) => (
                <tr key={s.id} className="hover:bg-surface">
                  <td className="px-4 py-2.5">
                    <p className="font-medium text-ink">{s.name}</p>
                    {s.description && <p className="max-w-md truncate text-xs text-ink-muted">{s.description}</p>}
                  </td>
                  <td className="px-4 py-2.5 text-ink-soft num">{formatDuration(s.durationMinutes)}</td>
                  <td className="px-4 py-2.5 text-right num">{formatCurrency(s.price)}</td>
                  <td className="px-4 py-2.5">{s.active ? <Pill tone="green">Ativo</Pill> : <Pill>Oculto</Pill>}</td>
                  {isOwner && (
                    <td className="px-2 py-2.5">
                      <RowMenu items={[
                        { label: "Editar", onClick: () => { setEditing(s); setFormOpen(true); } },
                        { label: "Excluir", onClick: () => setDeleting(s), danger: true },
                      ]} />
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <ServiceFormModal open={formOpen} onClose={() => setFormOpen(false)} initial={editing} onSaved={load} />
      <ConfirmDialog
        open={!!deleting}
        onClose={() => setDeleting(null)}
        title="Excluir serviço"
        description="Se ele já foi usado em agendamentos, desative em vez de excluir para manter o histórico."
        confirmLabel="Excluir"
        destructive
        onConfirm={async () => {
          if (!deleting) return;
          try {
            await api.services.remove(deleting.id);
            notify("success", "Serviço excluído");
            load();
          } catch (e) {
            notify("error", e instanceof ApiError ? e.message : "Não foi possível excluir");
          }
        }}
      />
    </div>
  );
}

