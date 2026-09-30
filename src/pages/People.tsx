import { useEffect, useMemo, useState } from "react";
import { differenceInDays, parseISO } from "date-fns";
import { MessageCircle, Pencil, Plus, Search, Trash2, Users } from "lucide-react";
import { api, ApiError } from "../lib/api";
import { useAuth } from "../lib/auth";
import { useToast } from "../lib/toast";
import { formatCurrency, formatDate, formatDateTime, formatPhone, formatRelativeDay, plural } from "../lib/format";
import { winBackMessage, whatsappLink } from "../lib/messages";
import type { ClientDetail, ClientResponse } from "../lib/types";
import { PageHeader } from "../components/ui/PageHeader";
import { Button } from "../components/ui/Button";
import { Tabs } from "../components/ui/Tabs";
import { EmptyState } from "../components/ui/EmptyState";
import { Skeleton } from "../components/ui/Spinner";
import { Drawer } from "../components/ui/Drawer";
import { MembershipBadge, StatusBadge } from "../components/ui/Badge";
import { inputStyles } from "../components/ui/Field";
import { ConfirmDialog } from "../components/ui/ConfirmDialog";
import { ClientFormModal } from "../components/users/ClientFormModal";
import { ScheduleFormModal } from "../components/schedules/ScheduleFormModal";
import { bookingUrl } from "../components/layout/AppShell";

type Filter = "all" | "members" | "away" | "new";
const AWAY_DAYS = 45;

export default function People() {
  const { business, isOwner } = useAuth();
  const { notify } = useToast();
  const [clients, setClients] = useState<ClientResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<ClientResponse | null>(null);
  const [detail, setDetail] = useState<ClientDetail | null>(null);
  const [deleting, setDeleting] = useState<ClientResponse | null>(null);
  const [scheduleFor, setScheduleFor] = useState<number | null>(null);
  const scheduleDefaults = useMemo(() => (scheduleFor ? { clientId: scheduleFor } : undefined), [scheduleFor]);

  async function load() {
    try {
      setClients(await api.clients.search());
    } catch {
      notify("error", "Não foi possível carregar os clientes");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const isAway = (c: ClientResponse) => !c.nextVisit && !!c.lastVisit && differenceInDays(new Date(), parseISO(c.lastVisit)) > AWAY_DAYS;
  const isNew = (c: ClientResponse) => !!c.createdAt && differenceInDays(new Date(), parseISO(c.createdAt)) <= 30;

  const counts = useMemo(() => ({
    all: clients.length,
    members: clients.filter((c) => c.membershipStatus && c.membershipStatus !== "CANCELED").length,
    away: clients.filter(isAway).length,
    new: clients.filter(isNew).length,
  }), [clients]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return clients.filter((c) => {
      if (q && !c.name.toLowerCase().includes(q) && !c.telefone.includes(q.replace(/\D/g, "") || "§")) return false;
      if (filter === "members") return !!c.membershipStatus && c.membershipStatus !== "CANCELED";
      if (filter === "away") return isAway(c);
      if (filter === "new") return isNew(c);
      return true;
    });
  }, [clients, query, filter]);

  async function openDetail(c: ClientResponse) {
    try {
      setDetail(await api.clients.detail(c.id));
    } catch {
      notify("error", "Não foi possível abrir o cliente");
    }
  }

  const url = business ? bookingUrl(business.slug) : "";

  return (
    <div>
      <PageHeader
        title="Clientes"
        description={plural(clients.length, "cliente cadastrado", "clientes cadastrados")}
        actions={<Button onClick={() => { setEditing(null); setFormOpen(true); }}><Plus size={15} /> Novo cliente</Button>}
      />

      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <Tabs id="client-filter" label="Filtro de clientes" variant="underline" value={filter} onChange={setFilter} tabs={[
          { value: "all", label: "Todos", count: counts.all },
          { value: "members", label: "Assinantes", count: counts.members },
          { value: "away", label: `Sem voltar há ${AWAY_DAYS}+ dias`, count: counts.away },
          { value: "new", label: "Novos", count: counts.new },
        ]} />
        <div className="relative sm:mb-2 sm:w-64">
          <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted" />
          <input aria-label="Buscar clientes" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Buscar nome ou telefone" className={`${inputStyles} pl-8`} />
        </div>
      </div>

      {loading ? (
        <Skeleton className="h-64 w-full" />
      ) : filtered.length === 0 ? (
        <EmptyState icon={Users} title={clients.length === 0 ? "Nenhum cliente ainda" : "Nenhum resultado"}
          description={clients.length === 0 ? "Clientes que agendarem pela sua página aparecem aqui automaticamente." : "Ajuste o filtro ou a busca."}
          action={clients.length === 0 ? <Button variant="secondary" onClick={() => setFormOpen(true)}>Cadastrar cliente</Button> : undefined} />
      ) : (
        <div className="panel overflow-x-auto">
          <table className="w-full min-w-[640px] text-[13px]">
            <thead>
              <tr className="border-b border-line text-left text-xs text-ink-muted">
                <th className="px-4 py-2.5 font-medium">Nome</th>
                <th className="px-4 py-2.5 font-medium">Telefone</th>
                <th className="px-4 py-2.5 font-medium">Última visita</th>
                <th className="px-4 py-2.5 text-right font-medium">Visitas</th>
                <th className="px-4 py-2.5 text-right font-medium">Total gasto</th>
                <th className="px-4 py-2.5 font-medium">Assinatura</th>
                <th className="w-10" />
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {filtered.map((c) => (
                <tr key={c.id} onClick={() => openDetail(c)} className="cursor-pointer hover:bg-surface">
                  <td className="px-4 py-2.5 font-medium text-ink">{c.name}</td>
                  <td className="px-4 py-2.5 text-ink-soft num">{formatPhone(c.telefone)}</td>
                  <td className="px-4 py-2.5 text-ink-soft">{c.lastVisit ? formatDate(c.lastVisit, "dd/MM/yyyy") : "—"}</td>
                  <td className="px-4 py-2.5 text-right num">{c.visits}{c.noShows > 0 && <span className="ml-1 text-red-600">({c.noShows} falta{c.noShows > 1 ? "s" : ""})</span>}</td>
                  <td className="px-4 py-2.5 text-right num">{formatCurrency(c.totalSpent)}</td>
                  <td className="px-4 py-2.5">{c.membershipStatus && c.membershipStatus !== "CANCELED" ? <MembershipBadge status={c.membershipStatus} /> : <span className="text-ink-muted">—</span>}</td>
                  <td className="px-2 py-2.5">
                    <a href={whatsappLink(c.telefone, winBackMessage(c.name, business?.name ?? "", url))} target="_blank" rel="noreferrer"
                      onClick={(e) => e.stopPropagation()} className="inline-flex rounded p-1.5 text-ink-muted hover:bg-ink/5 hover:text-ink" title="Abrir no WhatsApp" aria-label="Abrir no WhatsApp">
                      <MessageCircle size={15} />
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Drawer
        open={!!detail}
        onClose={() => setDetail(null)}
        title={detail?.client.name}
        subtitle={detail ? formatPhone(detail.client.telefone) : undefined}
        footer={detail && (
          <div className="flex gap-2">
            <Button className="flex-1" onClick={() => setScheduleFor(detail.client.id)}>Agendar</Button>
            <Button variant="secondary" onClick={() => { setEditing(detail.client); setFormOpen(true); }}><Pencil size={13} /> Editar</Button>
            {isOwner && <Button variant="secondary" onClick={() => setDeleting(detail.client)} aria-label="Excluir"><Trash2 size={13} /></Button>}
          </div>
        )}
      >
        {detail && (
          <div className="space-y-6">
            <div className="grid grid-cols-3 divide-x divide-line rounded border border-line">
              {[
                { l: "Visitas", v: String(detail.client.visits) },
                { l: "Total gasto", v: formatCurrency(detail.client.totalSpent) },
                { l: "Faltas", v: String(detail.client.noShows) },
              ].map((x) => (
                <div key={x.l} className="px-3 py-2.5">
                  <p className="text-2xs text-ink-muted">{x.l}</p>
                  <p className="text-sm font-medium num">{x.v}</p>
                </div>
              ))}
            </div>
            <dl className="grid grid-cols-[110px_1fr] gap-y-2.5 text-[13px]">
              <dt className="text-ink-muted">Cliente desde</dt>
              <dd>{detail.client.createdAt ? formatDate(detail.client.createdAt, "dd/MM/yyyy") : "—"}</dd>
              <dt className="text-ink-muted">Próxima visita</dt>
              <dd>{detail.client.nextVisit ? formatRelativeDay(detail.client.nextVisit) : "—"}</dd>
              <dt className="text-ink-muted">Assinatura</dt>
              <dd>{detail.client.membershipPlanName && detail.client.membershipStatus ? <span className="flex items-center gap-2">{detail.client.membershipPlanName} <MembershipBadge status={detail.client.membershipStatus} /></span> : "—"}</dd>
              {detail.client.notes && (<><dt className="text-ink-muted">Anotações</dt><dd className="text-ink-soft">{detail.client.notes}</dd></>)}
            </dl>
            <div>
              <p className="mb-2 text-xs font-medium text-ink-muted">Histórico</p>
              {detail.history.length === 0 ? (
                <p className="text-[13px] text-ink-muted">Nenhum atendimento ainda.</p>
              ) : (
                <ul className="divide-y divide-line rounded border border-line">
                  {detail.history.map((h) => (
                    <li key={h.id} className="flex items-start justify-between gap-3 px-3 py-2.5">
                      <div className="min-w-0">
                        <p className="truncate text-[13px]">{h.services.map((x) => x.name).join(", ")}</p>
                        <p className="text-xs text-ink-muted">{formatDateTime(h.startAt)} · {h.professionalName}</p>
                      </div>
                      <div className="shrink-0 text-right">
                        <StatusBadge status={h.status} />
                        <p className="mt-1 text-xs text-ink-soft num">{h.coveredByMembership ? "Assinatura" : formatCurrency(h.totalPrice)}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <a href={whatsappLink(detail.client.telefone, winBackMessage(detail.client.name, business?.name ?? "", url))} target="_blank" rel="noreferrer"
              className="inline-flex items-center gap-2 text-[13px] text-ink-soft underline underline-offset-2 hover:text-ink">
              <MessageCircle size={14} /> Enviar mensagem no WhatsApp
            </a>
          </div>
        )}
      </Drawer>

      <ClientFormModal open={formOpen} onClose={() => setFormOpen(false)} initial={editing}
        onSaved={async (saved) => { await load(); if (detail && detail.client.id === saved.id) setDetail(await api.clients.detail(saved.id)); }} />

      <ScheduleFormModal open={scheduleFor !== null} onClose={() => setScheduleFor(null)} defaults={scheduleDefaults}
        onSaved={async () => { await load(); if (detail) setDetail(await api.clients.detail(detail.client.id)); }} />

      <ConfirmDialog
        open={!!deleting}
        onClose={() => setDeleting(null)}
        title="Excluir cliente?"
        description="Só é possível excluir clientes sem histórico de atendimentos."
        confirmLabel="Excluir"
        destructive
        onConfirm={async () => {
          if (!deleting) return;
          try {
            await api.clients.remove(deleting.id);
            notify("success", "Cliente excluído");
            setDetail(null);
            load();
          } catch (e) {
            notify("error", e instanceof ApiError ? e.message : "Não foi possível excluir");
          }
        }}
      />
    </div>
  );
}
