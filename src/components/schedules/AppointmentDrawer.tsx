import { useState } from "react";
import { differenceInMinutes, format, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";
import { MessageCircle, Pencil, Trash2 } from "lucide-react";
import { useAuth } from "../../lib/auth";
import { api, ApiError } from "../../lib/api";
import { useToast } from "../../lib/toast";
import { capitalizeFirst, formatCurrency, formatDuration, formatPhone, formatTime } from "../../lib/format";
import { confirmMessage, reminderMessage, thanksMessage, whatsappLink } from "../../lib/messages";
import type { ScheduleResponse, ScheduleStatus } from "../../lib/types";
import { Drawer } from "../ui/Drawer";
import { StatusBadge } from "../ui/Badge";
import { Button } from "../ui/Button";
import { ConfirmDialog } from "../ui/ConfirmDialog";
import { bookingUrl } from "../layout/AppShell";

interface Props {
  appointment: ScheduleResponse | null;
  onClose: () => void;
  onChanged: (updated: ScheduleResponse | null) => void;
  onEdit: (appointment: ScheduleResponse) => void;
}

export function AppointmentDrawer({ appointment, onClose, onChanged, onEdit }: Props) {
  const { business, user, isOwner } = useAuth();
  const { notify } = useToast();
  const [busy, setBusy] = useState<ScheduleStatus | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const a = appointment;
  const canEdit = !!a && (isOwner || a.professionalId === user?.id);
  const open = a?.status === "CONFIRMADO" || a?.status === "PENDENTE";

  async function setStatus(status: ScheduleStatus) {
    if (!a) return;
    setBusy(status);
    try {
      onChanged(await api.appointments.changeStatus(a.id, status));
      notify("success", "Atendimento atualizado");
    } catch (e) {
      notify("error", e instanceof ApiError ? e.message : "Não foi possível atualizar");
    } finally {
      setBusy(null);
    }
  }

  const bizName = business?.name ?? "";
  const url = business ? bookingUrl(business.slug) : "";

  return (
    <>
      <Drawer
        open={!!a}
        onClose={onClose}
        title={a?.clientName}
        subtitle={a ? formatPhone(a.clientTelefone) : undefined}
        footer={a && canEdit ? (
          open ? (
            <div className="flex gap-2">
              <Button className="flex-1" loading={busy === "CONCLUIDO"} onClick={() => setStatus("CONCLUIDO")}>Marcar como concluído</Button>
              <Button variant="secondary" loading={busy === "FALTOU"} onClick={() => setStatus("FALTOU")}>Faltou</Button>
              <Button variant="secondary" loading={busy === "CANCELADO"} onClick={() => setStatus("CANCELADO")}>Cancelar</Button>
            </div>
          ) : (
            <Button variant="secondary" className="w-full" loading={busy === "CONFIRMADO"} onClick={() => setStatus("CONFIRMADO")}>Reabrir atendimento</Button>
          )
        ) : undefined}
      >
        {a && (
          <div className="space-y-6">
            <dl className="grid grid-cols-[110px_1fr] gap-y-3 text-[13px]">
              <dt className="text-ink-muted">Status</dt>
              <dd><StatusBadge status={a.status} /></dd>
              <dt className="text-ink-muted">Data</dt>
              <dd>{capitalizeFirst(format(parseISO(a.startAt), "EEEE, dd 'de' MMMM", { locale: ptBR }))}</dd>
              <dt className="text-ink-muted">Horário</dt>
              <dd className="num">{formatTime(a.startAt)} – {formatTime(a.endAt)} <span className="text-ink-muted">({formatDuration(differenceInMinutes(parseISO(a.endAt), parseISO(a.startAt)))})</span></dd>
              <dt className="text-ink-muted">Profissional</dt>
              <dd>{a.professionalName}</dd>
              <dt className="text-ink-muted">Serviços</dt>
              <dd>{a.services.map((s) => s.name).join(", ")}</dd>
              <dt className="text-ink-muted">Valor</dt>
              <dd className="num">{a.coveredByMembership ? "Incluso na assinatura" : formatCurrency(a.totalPrice)}</dd>
              <dt className="text-ink-muted">Origem</dt>
              <dd>{a.source === "ONLINE" ? "Página de agendamento" : "Cadastrado pela equipe"}</dd>
              {a.notes && (<><dt className="text-ink-muted">Observações</dt><dd className="text-ink-soft">{a.notes}</dd></>)}
            </dl>

            <div>
              <p className="mb-2 text-xs font-medium text-ink-muted">Mensagens no WhatsApp</p>
              <div className="divide-y divide-line rounded border border-line">
                <WhatsRow href={whatsappLink(a.clientTelefone, confirmMessage(a, bizName))} label="Pedir confirmação" />
                <WhatsRow href={whatsappLink(a.clientTelefone, reminderMessage(a, bizName))} label="Enviar lembrete" />
                {a.status === "CONCLUIDO" && <WhatsRow href={whatsappLink(a.clientTelefone, thanksMessage(a, bizName, url))} label="Agradecer a visita" />}
              </div>
            </div>

            {canEdit && (
              <div className="flex gap-2">
                <Button variant="secondary" size="sm" onClick={() => onEdit(a)}><Pencil size={13} /> Editar</Button>
                {isOwner && <Button variant="ghost" size="sm" className="text-red-600 hover:bg-red-50 hover:text-red-700" onClick={() => setConfirmDelete(true)}><Trash2 size={13} /> Excluir</Button>}
              </div>
            )}
          </div>
        )}
      </Drawer>

      <ConfirmDialog
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        title="Excluir agendamento"
        description="Essa ação não pode ser desfeita. Se o cliente desmarcou, prefira cancelar para manter o histórico."
        confirmLabel="Excluir"
        destructive
        onConfirm={async () => {
          if (!a) return;
          try {
            await api.appointments.remove(a.id);
            notify("success", "Agendamento excluído");
            onChanged(null);
          } catch (e) {
            notify("error", e instanceof ApiError ? e.message : "Não foi possível excluir");
          }
        }}
      />
    </>
  );
}

function WhatsRow({ href, label }: { href: string; label: string }) {
  return (
    <a href={href} target="_blank" rel="noreferrer" className="flex items-center gap-2.5 px-3 py-2 text-[13px] text-ink hover:bg-surface">
      <MessageCircle size={14} className="text-ink-muted" />
      {label}
    </a>
  );
}
