import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { addDays, addWeeks, endOfWeek, format, isSameDay, isToday, parseISO, startOfWeek } from "date-fns";
import { ptBR } from "date-fns/locale";
import { CalendarDays, ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { api } from "../lib/api";
import { useAuth } from "../lib/auth";
import { useToast } from "../lib/toast";
import { capitalizeFirst, firstName, formatCurrency, formatTime, plural, toIsoDate } from "../lib/format";
import type { BusinessHours, ScheduleResponse, UserResponse } from "../lib/types";
import { PageHeader } from "../components/ui/PageHeader";
import { Button } from "../components/ui/Button";
import { Tabs } from "../components/ui/Tabs";
import { Avatar } from "../components/ui/Avatar";
import { StatusBadge } from "../components/ui/Badge";
import { EmptyState } from "../components/ui/EmptyState";
import { PageSpinner } from "../components/ui/Spinner";
import { AppointmentDrawer } from "../components/schedules/AppointmentDrawer";
import { ScheduleFormModal } from "../components/schedules/ScheduleFormModal";
import type { ScheduleDefaults } from "../components/schedules/ScheduleFormModal";

type View = "day" | "week";
const PX_PER_MIN = 1.3;

const statusColors: Record<string, string> = {
  PENDENTE: "bg-surface-card text-ink",
  CONFIRMADO: "bg-surface-card text-ink",
  CONCLUIDO: "bg-surface text-ink-soft",
  FALTOU: "bg-surface text-ink-muted",
  CANCELADO: "bg-surface text-ink-muted line-through",
};
const statusBar: Record<string, string> = {
  PENDENTE: "bg-amber-500",
  CONFIRMADO: "bg-sky-500",
  CONCLUIDO: "bg-brand-500",
  FALTOU: "bg-red-500",
  CANCELADO: "bg-line-strong",
};

export default function Schedules() {
  const { notify } = useToast();
  const { user, isOwner } = useAuth();
  const [view, setView] = useState<View>("day");
  const [date, setDate] = useState(new Date());
  const [team, setTeam] = useState<UserResponse[]>([]);
  const [hours, setHours] = useState<BusinessHours[]>([]);
  const [appointments, setAppointments] = useState<ScheduleResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<ScheduleResponse | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<ScheduleResponse | null>(null);
  const [defaults, setDefaults] = useState<ScheduleDefaults | undefined>();

  const range = useMemo(() => {
    if (view === "day") return { from: date, to: date };
    return { from: startOfWeek(date, { weekStartsOn: 1 }), to: endOfWeek(date, { weekStartsOn: 1 }) };
  }, [date, view]);

  const load = useCallback(async () => {
    try {
      setAppointments(await api.appointments.range(toIsoDate(range.from), toIsoDate(range.to)));
    } catch {
      notify("error", "Não foi possível carregar a agenda");
    }
  }, [range, notify]);

  useEffect(() => {
    Promise.all([api.team.list(), api.business.hours()])
      .then(([t, h]) => {
        setTeam(t.filter((m) => m.bookable && m.active));
        setHours(h);
      })
      .catch(() => notify("error", "Não foi possível carregar a equipe"));
  }, [notify]);

  useEffect(() => {
    setLoading(true);
    load().finally(() => setLoading(false));
  }, [load]);

  function shift(delta: number) {
    setDate((d) => (view === "day" ? addDays(d, delta) : addWeeks(d, delta)));
  }

  function openNew(d?: ScheduleDefaults) {
    setEditing(null);
    setDefaults(d ?? { date: toIsoDate(date) });
    setFormOpen(true);
  }

  const title =
    view === "day"
      ? capitalizeFirst(format(date, "EEEE, dd 'de' MMMM", { locale: ptBR }))
      : `${format(range.from, "dd MMM", { locale: ptBR })} – ${format(range.to, "dd MMM yyyy", { locale: ptBR })}`;

  const dayRevenue = appointments
    .filter((a) => a.status === "CONCLUIDO" || a.status === "CONFIRMADO" || a.status === "PENDENTE")
    .reduce((acc, a) => acc + Number(a.totalPrice), 0);

  return (
    <div>
      <PageHeader
        title="Agenda"
        description={`${plural(appointments.filter((a) => a.status !== "CANCELADO").length, "atendimento")} · ${formatCurrency(dayRevenue)} previstos`}
        actions={
          <>
            <Tabs id="agenda-view" label="Visualização da agenda" value={view} onChange={setView} tabs={[{ value: "day", label: "Dia" }, { value: "week", label: "Semana" }]} />
            <Button onClick={() => openNew()}><Plus size={15} /> Novo agendamento</Button>
          </>
        }
      />

      <div className="mb-4 flex items-center gap-2">
        <div className="flex items-center rounded border border-line-strong bg-surface-card shadow-xs">
          <button onClick={() => shift(-1)} className="px-2 py-1.5 text-ink-soft hover:text-ink" aria-label="Anterior"><ChevronLeft size={15} /></button>
          <button onClick={() => setDate(new Date())} className="border-x border-line px-2.5 py-1 text-[13px] font-medium text-ink">Hoje</button>
          <button onClick={() => shift(1)} className="px-2 py-1.5 text-ink-soft hover:text-ink" aria-label="Próximo"><ChevronRight size={15} /></button>
        </div>
        <h2 className="text-sm font-medium">{title}</h2>
        <input
          type="date"
          value={toIsoDate(date)}
          onChange={(e) => e.target.value && setDate(parseISO(e.target.value))}
          className="focus-ring ml-auto h-8 rounded border border-line-strong bg-surface-card px-2 text-[13px] text-ink-soft shadow-xs"
          aria-label="Escolher data"
        />
      </div>

      {loading && appointments.length === 0 ? (
        <PageSpinner label="Carregando agenda" />
      ) : team.length === 0 ? (
        <EmptyState icon={CalendarDays} title="Nenhum profissional na agenda" description="Adicione pelo menos um profissional que atende clientes em Equipe." />
      ) : view === "day" ? (
        <DayView
          date={date}
          team={isOwner ? team : team.filter((m) => m.id === user?.id).concat(team.filter((m) => m.id !== user?.id))}
          hours={hours}
          appointments={appointments}
          onSelect={setSelected}
          onEmptyClick={(time, professionalId) => openNew({ date: toIsoDate(date), time, professionalId })}
        />
      ) : (
        <WeekView from={range.from} appointments={appointments} onSelect={setSelected} onDayClick={(d) => { setDate(d); setView("day"); }} />
      )}

      <AppointmentDrawer
        appointment={selected}
        onClose={() => setSelected(null)}
        onChanged={(updated) => { setSelected(updated); load(); }}
        onEdit={(a) => { setSelected(null); setEditing(a); setDefaults(undefined); setFormOpen(true); }}
      />
      <ScheduleFormModal open={formOpen} onClose={() => setFormOpen(false)} initial={editing} defaults={defaults} onSaved={() => load()} />
    </div>
  );
}

function DayView({ date, team, hours, appointments, onSelect, onEmptyClick }: {
  date: Date;
  team: UserResponse[];
  hours: BusinessHours[];
  appointments: ScheduleResponse[];
  onSelect: (a: ScheduleResponse) => void;
  onEmptyClick: (time: string, professionalId: number) => void;
}) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const dow = ((date.getDay() + 6) % 7) + 1;
  const today = hours.find((h) => h.dayOfWeek === dow);

  const toMin = (t: string | null | undefined, fallback: number) => {
    if (!t) return fallback;
    const [h, m] = t.split(":").map(Number);
    return h * 60 + m;
  };
  const dayAppts = appointments.filter((a) => isSameDay(parseISO(a.startAt), date));
  const apptStart = dayAppts.map((a) => parseISO(a.startAt).getHours() * 60);
  const apptEnd = dayAppts.map((a) => parseISO(a.endAt).getHours() * 60 + 60);
  const start = Math.min(today && !today.closed ? toMin(today.openTime, 480) : 480, ...apptStart);
  const end = Math.max(today && !today.closed ? toMin(today.closeTime, 1200) : 1200, ...apptEnd);
  const startHour = Math.floor(start / 60);
  const endHour = Math.ceil(end / 60);
  const totalMin = (endHour - startHour) * 60;
  const height = totalMin * PX_PER_MIN;

  const [now, setNow] = useState(new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(t);
  }, []);
  const nowOffset = isToday(date) ? (now.getHours() * 60 + now.getMinutes() - startHour * 60) * PX_PER_MIN : null;

  useEffect(() => {
    if (scrollRef.current && nowOffset !== null && nowOffset > 0) {
      scrollRef.current.scrollTop = Math.max(0, nowOffset - 120);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [date]);

  function handleColumnClick(e: React.MouseEvent<HTMLDivElement>, professionalId: number) {
    const rect = e.currentTarget.getBoundingClientRect();
    const minutes = Math.floor((e.clientY - rect.top) / PX_PER_MIN / 15) * 15 + startHour * 60;
    const time = `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
    onEmptyClick(time, professionalId);
  }

  return (
    <div className="panel overflow-hidden">
      {today?.closed && (
        <div className="border-b border-line bg-surface px-4 py-2 text-[13px] text-ink-soft">
          Fechado neste dia. Você ainda pode encaixar atendimentos manualmente.
        </div>
      )}
      <div ref={scrollRef} className="max-h-[70vh] overflow-auto">
        <div className="flex min-w-fit">
          <div className="sticky left-0 z-20 w-14 shrink-0 border-r border-line bg-surface-card">
            <div className="sticky top-0 z-10 h-14 border-b border-line bg-surface-card" />
            <div className="relative" style={{ height }}>
              {Array.from({ length: endHour - startHour }, (_, i) => (
                <span key={i} className="absolute right-2 -translate-y-1/2 text-2xs text-ink-muted num" style={{ top: i * 60 * PX_PER_MIN }}>
                  {i === 0 ? "" : `${String(startHour + i).padStart(2, "0")}:00`}
                </span>
              ))}
            </div>
          </div>

          {team.map((member) => {
            const items = dayAppts.filter((a) => a.professionalId === member.id);
            return (
              <div key={member.id} className="min-w-[200px] flex-1 border-r border-line last:border-r-0">
                <div className="sticky top-0 z-10 flex h-14 items-center gap-2.5 border-b border-line bg-surface-card px-3">
                  <Avatar name={member.name} size={26} />
                  <div className="min-w-0">
                    <p className="truncate text-[13px] font-medium">{firstName(member.name)}</p>
                    <p className="text-2xs text-ink-muted">{plural(items.filter((a) => a.status !== "CANCELADO").length, "atendimento")}</p>
                  </div>
                </div>
                <div className="relative cursor-copy" style={{ height }} onClick={(e) => handleColumnClick(e, member.id)}>
                  {Array.from({ length: (endHour - startHour) * 2 }, (_, i) => (
                    <div key={i} className={`absolute inset-x-0 border-t ${i % 2 === 0 ? "border-line" : "border-dashed border-line/70"}`} style={{ top: i * 30 * PX_PER_MIN }} />
                  ))}
                  {nowOffset !== null && nowOffset >= 0 && nowOffset <= height && (
                    <div className="pointer-events-none absolute inset-x-0 z-10 flex items-center" style={{ top: nowOffset }}>
                      <span className="-ml-1 h-2 w-2 rounded-full bg-red-500" />
                      <span className="h-px flex-1 bg-red-500" />
                    </div>
                  )}
                  {items.map((a, i) => {
                    const s = parseISO(a.startAt);
                    const e = parseISO(a.endAt);
                    const top = (s.getHours() * 60 + s.getMinutes() - startHour * 60) * PX_PER_MIN;
                    const h = Math.max(28, ((e.getTime() - s.getTime()) / 60000) * PX_PER_MIN - 3);
                    return (
                      <button
                        key={a.id}
                        onClick={(ev) => { ev.stopPropagation(); onSelect(a); }}
                        className={`absolute inset-x-1 overflow-hidden rounded border border-line pl-2.5 pr-2 text-left shadow-xs transition-colors hover:border-line-strong ${statusColors[a.status]}`}
                        style={{ top: top + 1, height: h, zIndex: i + 1 }}
                      >
                        <span className={`absolute inset-y-0 left-0 w-[3px] ${statusBar[a.status]}`} />
                        <p className="truncate pt-1 text-xs font-medium">{a.clientName}</p>
                        {h > 40 && (
                          <p className="truncate text-2xs text-ink-muted num">
                            {formatTime(a.startAt)} · {a.services.map((x) => x.name).join(", ")}{a.source === "ONLINE" ? " · online" : ""}
                          </p>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function WeekView({ from, appointments, onSelect, onDayClick }: {
  from: Date;
  appointments: ScheduleResponse[];
  onSelect: (a: ScheduleResponse) => void;
  onDayClick: (d: Date) => void;
}) {
  const days = Array.from({ length: 7 }, (_, i) => addDays(from, i));
  return (
    <div className="panel grid divide-y divide-line md:grid-cols-7 md:divide-x md:divide-y-0">
      {days.map((d) => {
        const items = appointments.filter((a) => isSameDay(parseISO(a.startAt), d));
        return (
          <div key={d.toISOString()} className="flex min-h-[180px] flex-col p-2.5">
            <button onClick={() => onDayClick(d)} className="mb-2 flex items-baseline justify-between px-1 text-left">
              <span className="text-2xs font-medium uppercase text-ink-muted">{format(d, "EEE", { locale: ptBR })}</span>
              <span className={`flex h-6 min-w-6 items-center justify-center rounded px-1 text-[13px] font-medium num ${isToday(d) ? "bg-ink text-white" : ""}`}>{format(d, "dd")}</span>
            </button>
            <div className="space-y-1">
              {items.length === 0 && <p className="px-1 text-xs text-ink-muted">—</p>}
              {items.map((a) => (
                <button key={a.id} onClick={() => onSelect(a)} className="relative block w-full rounded border border-line bg-surface-card py-1 pl-2.5 pr-1.5 text-left hover:border-line-strong">
                  <span className={`absolute inset-y-0 left-0 w-[3px] rounded-l ${statusBar[a.status]}`} />
                  <p className="text-2xs text-ink-muted num">{formatTime(a.startAt)}</p>
                  <p className="truncate text-xs font-medium">{a.clientName}</p>
                  <div className="mt-1 md:hidden"><StatusBadge status={a.status} /></div>
                </button>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}
