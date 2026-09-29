import { useEffect, useMemo, useState } from "react";
import type { CSSProperties, FormEvent } from "react";
import { Link, useParams } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { addDays, format, isToday, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";
import { ArrowLeft, CalendarPlus, Check, Clock, MapPin, MessageCircle, Users } from "lucide-react";
import { api, ApiError } from "../lib/api";
import { BRAND } from "../lib/brand";
import { capitalizeFirst, formatCurrency, formatDuration, formatPhone, onlyDigits, toIsoDate, whatsappLink } from "../lib/format";
import { segmentLabel, WEEKDAYS } from "../lib/labels";
import type { Availability, PublicBookingResponse, PublicBusiness } from "../lib/types";
import { Avatar } from "../components/ui/Avatar";
import { Skeleton } from "../components/ui/Spinner";
import { inputStyles } from "../components/ui/Field";

type Step = 0 | 1 | 2 | 3;
const STEP_TITLES = ["Escolha os serviços", "Com quem?", "Escolha o horário", "Seus dados"];
const CONTACT_KEY = "nahora:contact";

function readContact() {
  try {
    const raw = localStorage.getItem(CONTACT_KEY);
    return raw ? (JSON.parse(raw) as { name: string; telefone: string }) : { name: "", telefone: "" };
  } catch {
    return { name: "", telefone: "" };
  }
}

export default function PublicBooking() {
  const { slug = "" } = useParams();
  const [business, setBusiness] = useState<PublicBusiness | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [step, setStep] = useState<Step>(0);
  const [serviceIds, setServiceIds] = useState<number[]>([]);
  const [professionalId, setProfessionalId] = useState<number | null>(null);
  const [date, setDate] = useState<string | null>(null);
  const [time, setTime] = useState<string | null>(null);
  const [availability, setAvailability] = useState<Availability | null>(null);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [contact, setContact] = useState(readContact);
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [booking, setBooking] = useState<PublicBookingResponse | null>(null);

  useEffect(() => {
    api.public.business(slug)
      .then((b) => {
        setBusiness(b);
        document.title = `Agendar · ${b.name}`;
        if (b.professionals.length === 1) setProfessionalId(b.professionals[0].id);
      })
      .catch(() => setNotFound(true));
  }, [slug]);

  const brand = business?.brandColor ?? "#6D5DF6";
  const style = { "--brand": brand } as CSSProperties;
  const selected = business?.services.filter((s) => serviceIds.includes(s.id)) ?? [];
  const total = selected.reduce((acc, s) => acc + Number(s.price), 0);
  const duration = selected.reduce((acc, s) => acc + s.durationMinutes, 0);

  const days = useMemo(() => {
    if (!business) return [];
    return Array.from({ length: 21 }, (_, i) => addDays(new Date(), i)).map((d) => {
      const dow = ((d.getDay() + 6) % 7) + 1;
      const h = business.hours.find((x) => x.dayOfWeek === dow);
      return { date: d, closed: !h || h.closed };
    });
  }, [business]);

  useEffect(() => {
    if (step !== 2 || !date || serviceIds.length === 0) return;
    setLoadingSlots(true);
    setTime(null);
    api.public.availability(slug, date, serviceIds, professionalId)
      .then(setAvailability)
      .catch(() => setAvailability({ date, durationMinutes: duration, slots: [] }))
      .finally(() => setLoadingSlots(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, date, serviceIds, professionalId, slug]);

  useEffect(() => {
    if (step === 2 && !date && business) {
      const now = new Date();
      const first = days.find((d) => {
        if (d.closed) return false;
        if (!isToday(d.date)) return true;
        const h = business.hours.find((x) => x.dayOfWeek === ((d.date.getDay() + 6) % 7) + 1);
        const [ch, cm] = (h?.closeTime ?? "00:00").split(":").map(Number);
        return now.getHours() * 60 + now.getMinutes() + duration + 30 <= ch * 60 + cm;
      });
      if (first) setDate(toIsoDate(first.date));
    }
  }, [step, date, days, business, duration]);

  function go(next: Step) {
    setError(null);
    setStep(next);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function nextFromServices() {
    if (!business) return;
    go(business.professionals.length > 1 ? 1 : 2);
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!date || !time) return;
    const phone = onlyDigits(contact.telefone);
    if (contact.name.trim().length < 2) return setError("Informe seu nome");
    if (phone.length < 10) return setError("Informe seu WhatsApp com DDD");
    setSubmitting(true);
    setError(null);
    try {
      const res = await api.public.book(slug, {
        name: contact.name.trim(),
        telefone: phone,
        serviceIds,
        professionalId,
        startAt: `${date}T${time}:00`,
        notes: notes.trim() || undefined,
      });
      try { localStorage.setItem(CONTACT_KEY, JSON.stringify({ name: contact.name.trim(), telefone: phone })); } catch { /* */ }
      setBooking(res);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Não foi possível agendar. Tente novamente.");
      if (err instanceof ApiError && err.status === 409) {
        go(2);
      }
    } finally {
      setSubmitting(false);
    }
  }

  if (notFound) return <NotFound />;
  if (!business) {
    return (
      <div className="mx-auto max-w-xl space-y-3 px-5 py-10">
        <Skeleton className="h-8 w-1/2" />
        <Skeleton className="h-4 w-1/3" />
        <Skeleton className="mt-6 h-40 w-full" />
      </div>
    );
  }

  if (booking) return <Success booking={booking} business={business} style={style} />;

  const canContinue = step === 0 ? serviceIds.length > 0 : step === 1 ? true : step === 2 ? !!time : true;
  const grouped = groupSlots(availability?.slots.map((s) => s.time) ?? []);
  const multiPro = business.professionals.length > 1;
  const steps = multiPro ? ["Serviços", "Profissional", "Horário", "Seus dados"] : ["Serviços", "Horário", "Seus dados"];
  const stepIndex = multiPro ? step : step === 0 ? 0 : step - 1;

  return (
    <div className="min-h-screen bg-surface-card pb-28" style={style}>
      <header className="border-b border-line">
        <div className="mx-auto max-w-xl px-5 py-6">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-base font-semibold text-white" style={{ backgroundColor: brand }}>
              {business.name.charAt(0).toUpperCase()}
            </span>
            <div className="min-w-0">
              <h1 className="truncate text-lg font-semibold tracking-tight">{business.name}</h1>
              <p className="truncate text-[13px] text-ink-muted">{[segmentLabel(business.segment), business.city].filter(Boolean).join(" · ")}</p>
            </div>
          </div>
          {business.description && <p className="mt-3 text-[13px] leading-relaxed text-ink-soft">{business.description}</p>}
          <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-ink-soft">
            {business.address && <span className="inline-flex items-center gap-1.5"><MapPin size={13} className="text-ink-muted" /> {business.address}</span>}
            {business.phone && (
              <a href={whatsappLink(business.phone, `Olá! Vim pela página de agendamento.`)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 hover:text-ink">
                <MessageCircle size={13} className="text-ink-muted" /> {formatPhone(business.phone)}
              </a>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-xl px-5 py-6">
        {!business.bookingEnabled ? (
          <div className="panel p-5">
            <p className="text-sm font-medium">Agendamento online indisponível</p>
            <p className="mt-1 text-[13px] text-ink-soft">Entre em contato para marcar seu horário.</p>
            {business.phone && (
              <a href={whatsappLink(business.phone, "Olá! Gostaria de agendar um horário.")} target="_blank" rel="noreferrer"
                className="mt-4 inline-flex h-9 items-center gap-2 rounded px-3.5 text-[13px] font-medium text-white" style={{ backgroundColor: brand }}>
                <MessageCircle size={14} /> Falar no WhatsApp
              </a>
            )}
          </div>
        ) : (
          <>
            <ol className="mb-6 flex items-center gap-2 text-xs">
              {steps.map((label, i) => (
                <li key={label} className="flex items-center gap-2">
                  <span className={`flex h-5 w-5 items-center justify-center rounded-full text-2xs font-medium num ${i < stepIndex ? "text-white" : i === stepIndex ? "border border-ink text-ink" : "border border-line-strong text-ink-muted"}`}
                    style={i < stepIndex ? { backgroundColor: brand } : undefined}>
                    {i < stepIndex ? <Check size={11} strokeWidth={3} /> : i + 1}
                  </span>
                  <span className={i === stepIndex ? "font-medium text-ink" : "text-ink-muted"}>{label}</span>
                  {i < steps.length - 1 && <span className="h-px w-4 bg-line-strong" />}
                </li>
              ))}
            </ol>

            <div className="mb-4 flex items-center gap-2">
              {step > 0 && (
                <button onClick={() => go((step === 2 && !multiPro ? 0 : step - 1) as Step)} className="rounded p-1 text-ink-muted hover:bg-ink/5 hover:text-ink" aria-label="Voltar">
                  <ArrowLeft size={16} />
                </button>
              )}
              <h2 className="text-base font-semibold">{STEP_TITLES[step]}</h2>
            </div>

            <AnimatePresence mode="wait" initial={false}>
              <motion.div key={step} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.12 }}>
                {step === 0 && (
                  <div className="divide-y divide-line rounded-lg border border-line">
                    {business.services.length === 0 && <p className="px-4 py-6 text-center text-[13px] text-ink-muted">Nenhum serviço disponível.</p>}
                    {business.services.map((s) => {
                      const active = serviceIds.includes(s.id);
                      return (
                        <label key={s.id} className="flex cursor-pointer items-start gap-3 px-4 py-3.5 hover:bg-surface">
                          <input type="checkbox" checked={active} style={{ accentColor: brand }} className="mt-0.5 h-4 w-4"
                            onChange={() => setServiceIds(active ? serviceIds.filter((x) => x !== s.id) : [...serviceIds, s.id])} />
                          <span className="min-w-0 flex-1">
                            <span className="block text-sm font-medium">{s.name}</span>
                            {s.description && <span className="mt-0.5 block text-[13px] text-ink-soft">{s.description}</span>}
                            <span className="mt-1 inline-flex items-center gap-1 text-xs text-ink-muted"><Clock size={12} /> {formatDuration(s.durationMinutes)}</span>
                          </span>
                          <span className="text-sm font-medium num">{Number(s.price) === 0 ? "Grátis" : formatCurrency(s.price)}</span>
                        </label>
                      );
                    })}
                  </div>
                )}

                {step === 1 && (
                  <div className="divide-y divide-line rounded-lg border border-line">
                    <ProChoice active={professionalId === null} brand={brand} onClick={() => { setProfessionalId(null); go(2); }}
                      icon={<span className="flex h-8 w-8 items-center justify-center rounded-full border border-line bg-surface-sunken text-ink-muted"><Users size={15} /></span>}
                      title="Sem preferência" subtitle="Mostra todos os horários disponíveis" />
                    {business.professionals.map((p) => (
                      <ProChoice key={p.id} active={professionalId === p.id} brand={brand} onClick={() => { setProfessionalId(p.id); go(2); }}
                        icon={<Avatar name={p.name} size={32} />} title={p.name} />
                    ))}
                  </div>
                )}

                {step === 2 && (
                  <div>
                    <div className="-mx-5 flex gap-1.5 overflow-x-auto px-5 pb-1 [scrollbar-width:none]">
                      {days.map(({ date: d, closed }) => {
                        const iso = toIsoDate(d);
                        const active = date === iso;
                        return (
                          <button key={iso} type="button" disabled={closed} onClick={() => setDate(iso)}
                            className={`flex w-14 shrink-0 flex-col items-center rounded-lg border py-2 transition-colors disabled:opacity-40 ${active ? "text-white" : "border-line hover:bg-surface"}`}
                            style={active ? { backgroundColor: brand, borderColor: brand } : undefined}>
                            <span className="text-2xs uppercase opacity-80">{isToday(d) ? "Hoje" : format(d, "EEE", { locale: ptBR }).replace(".", "")}</span>
                            <span className="text-base font-semibold num">{format(d, "dd")}</span>
                            <span className="text-2xs opacity-80">{format(d, "MMM", { locale: ptBR }).replace(".", "")}</span>
                          </button>
                        );
                      })}
                    </div>

                    <div className="mt-5">
                      {loadingSlots ? (
                        <div className="grid grid-cols-4 gap-1.5">{Array.from({ length: 8 }, (_, i) => <Skeleton key={i} className="h-9" />)}</div>
                      ) : !availability || availability.slots.length === 0 ? (
                        <p className="rounded-lg border border-line px-4 py-6 text-center text-[13px] text-ink-muted">Sem horários disponíveis nesta data.</p>
                      ) : (
                        <div className="space-y-4">
                          {grouped.map((g) => (
                            <div key={g.label}>
                              <p className="mb-2 text-xs text-ink-muted">{g.label}</p>
                              <div className="grid grid-cols-4 gap-1.5">
                                {g.times.map((t) => {
                                  const active = time === t;
                                  return (
                                    <button key={t} type="button" onClick={() => setTime(t)}
                                      className={`h-9 rounded border text-[13px] font-medium num transition-colors ${active ? "text-white" : "border-line-strong hover:bg-surface"}`}
                                      style={active ? { backgroundColor: brand, borderColor: brand } : undefined}>
                                      {t}
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {step === 3 && (
                  <form id="booking-form" onSubmit={submit} className="space-y-4">
                    <dl className="grid grid-cols-[100px_1fr] gap-y-2 rounded-lg border border-line px-4 py-3 text-[13px]">
                      <dt className="text-ink-muted">Data</dt>
                      <dd>{date && capitalizeFirst(format(parseISO(date), "EEEE, dd 'de' MMMM", { locale: ptBR }))}, {time}</dd>
                      <dt className="text-ink-muted">Serviços</dt>
                      <dd>{selected.map((s) => s.name).join(", ")}</dd>
                      {professionalId && (<><dt className="text-ink-muted">Profissional</dt><dd>{business.professionals.find((p) => p.id === professionalId)?.name}</dd></>)}
                    </dl>
                    <label className="block">
                      <span className="mb-1.5 block text-[13px] font-medium">Nome</span>
                      <input value={contact.name} onChange={(e) => setContact({ ...contact, name: e.target.value })} autoComplete="name" required className={inputStyles} />
                    </label>
                    <label className="block">
                      <span className="mb-1.5 block text-[13px] font-medium">WhatsApp</span>
                      <input value={formatPhone(contact.telefone)} onChange={(e) => setContact({ ...contact, telefone: onlyDigits(e.target.value) })}
                        inputMode="tel" autoComplete="tel" placeholder="(11) 91234-5678" required className={inputStyles} />
                    </label>
                    <label className="block">
                      <span className="mb-1.5 block text-[13px] font-medium">Observação <span className="font-normal text-ink-muted">(opcional)</span></span>
                      <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} className={`${inputStyles} h-auto resize-none py-2`} />
                    </label>
                  </form>
                )}
              </motion.div>
            </AnimatePresence>

            {error && <p className="mt-4 rounded border border-red-200 bg-red-50 px-3 py-2 text-[13px] text-red-700">{error}</p>}
          </>
        )}

        <HoursCard business={business} />

        <p className="mt-10 text-center text-xs text-ink-muted">
          Agendamento online por <Link to="/" className="font-medium text-ink-soft hover:text-ink">{BRAND.name}</Link>
          {" · "}<Link to="/privacidade" className="hover:text-ink">Privacidade</Link>
        </p>
      </main>

      {business.bookingEnabled && serviceIds.length > 0 && step !== 1 && (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface-card">
          <div className="mx-auto flex max-w-xl items-center gap-4 px-5 py-3" style={{ paddingBottom: "max(12px, env(safe-area-inset-bottom))" }}>
            <div className="min-w-0 flex-1">
              <p className="text-xs text-ink-muted">{selected.length} serviço{selected.length > 1 ? "s" : ""} · {formatDuration(duration)}</p>
              <p className="text-sm font-semibold num">{formatCurrency(total)}</p>
            </div>
            {step === 3 ? (
              <button type="submit" form="booking-form" disabled={submitting}
                className="inline-flex h-10 items-center rounded px-5 text-[13px] font-medium text-white disabled:opacity-60" style={{ backgroundColor: brand }}>
                {submitting ? "Agendando..." : "Confirmar agendamento"}
              </button>
            ) : (
              <button type="button" disabled={!canContinue} onClick={() => (step === 0 ? nextFromServices() : go(3))}
                className="inline-flex h-10 items-center rounded px-5 text-[13px] font-medium text-white disabled:opacity-40" style={{ backgroundColor: brand }}>
                Continuar
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function groupSlots(times: string[]) {
  const groups = [
    { label: "Manhã", times: times.filter((t) => Number(t.slice(0, 2)) < 12) },
    { label: "Tarde", times: times.filter((t) => Number(t.slice(0, 2)) >= 12 && Number(t.slice(0, 2)) < 18) },
    { label: "Noite", times: times.filter((t) => Number(t.slice(0, 2)) >= 18) },
  ];
  return groups.filter((g) => g.times.length > 0);
}

function ProChoice({ active, brand, onClick, icon, title, subtitle }: {
  active: boolean; brand: string; onClick: () => void; icon: React.ReactNode; title: string; subtitle?: string;
}) {
  return (
    <button type="button" onClick={onClick} className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-surface">
      {icon}
      <span className="flex-1">
        <span className="block text-sm font-medium">{title}</span>
        {subtitle && <span className="block text-[13px] text-ink-muted">{subtitle}</span>}
      </span>
      {active && <Check size={15} style={{ color: brand }} />}
    </button>
  );
}

function HoursCard({ business }: { business: PublicBusiness }) {
  return (
    <details className="group mt-8 border-t border-line pt-4">
      <summary className="flex cursor-pointer list-none items-center gap-2 text-[13px] text-ink-soft hover:text-ink">
        <Clock size={14} className="text-ink-muted" /> Horário de funcionamento
      </summary>
      <ul className="mt-3 space-y-1 text-[13px]">
        {business.hours.map((h) => (
          <li key={h.dayOfWeek} className="flex justify-between">
            <span className="text-ink-soft">{WEEKDAYS[h.dayOfWeek - 1]}</span>
            <span className="num">{h.closed ? "Fechado" : `${h.openTime?.slice(0, 5)} – ${h.closeTime?.slice(0, 5)}`}</span>
          </li>
        ))}
      </ul>
    </details>
  );
}

function Success({ booking, business, style }: { booking: PublicBookingResponse; business: PublicBusiness; style: CSSProperties }) {
  const brand = business.brandColor;
  const start = parseISO(booking.startAt);
  const end = parseISO(booking.endAt);
  const gcal = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(`${booking.services.join(", ")} · ${booking.businessName}`)}&dates=${format(start, "yyyyMMdd'T'HHmmss")}/${format(end, "yyyyMMdd'T'HHmmss")}&details=${encodeURIComponent(`Com ${booking.professionalName}`)}&location=${encodeURIComponent([business.address, business.city].filter(Boolean).join(", "))}`;

  return (
    <div className="min-h-screen bg-surface-card px-5 py-14" style={style}>
      <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }} className="mx-auto max-w-md">
        <span className="flex h-10 w-10 items-center justify-center rounded-full text-white" style={{ backgroundColor: brand }}>
          <Check size={20} strokeWidth={2.5} />
        </span>
        <h1 className="mt-5 text-xl font-semibold tracking-tight">Agendamento confirmado</h1>
        <p className="mt-1 text-[13px] text-ink-soft">{booking.businessName} já recebeu o seu horário.</p>

        <dl className="mt-6 grid grid-cols-[110px_1fr] gap-y-2.5 rounded-lg border border-line px-4 py-4 text-[13px]">
          <dt className="text-ink-muted">Data</dt>
          <dd>{capitalizeFirst(format(start, "EEEE, dd 'de' MMMM", { locale: ptBR }))}</dd>
          <dt className="text-ink-muted">Horário</dt>
          <dd className="num">{format(start, "HH:mm")} – {format(end, "HH:mm")}</dd>
          <dt className="text-ink-muted">Profissional</dt>
          <dd>{booking.professionalName}</dd>
          <dt className="text-ink-muted">Serviços</dt>
          <dd>{booking.services.join(", ")}</dd>
          <dt className="text-ink-muted">Valor</dt>
          <dd className="num">{formatCurrency(booking.totalPrice)}</dd>
          {business.address && (<><dt className="text-ink-muted">Endereço</dt><dd>{[business.address, business.city].filter(Boolean).join(", ")}</dd></>)}
        </dl>

        <div className="mt-4 flex flex-col gap-2 sm:flex-row">
          <a href={gcal} target="_blank" rel="noreferrer" className="inline-flex h-9 flex-1 items-center justify-center gap-2 rounded border border-line-strong text-[13px] font-medium shadow-xs hover:bg-surface">
            <CalendarPlus size={14} /> Adicionar à agenda
          </a>
          {booking.businessPhone && (
            <a href={whatsappLink(booking.businessPhone, `Olá! Acabei de agendar ${booking.services.join(", ")} para ${format(start, "dd/MM 'às' HH:mm")}.`)}
              target="_blank" rel="noreferrer" className="inline-flex h-9 flex-1 items-center justify-center gap-2 rounded border border-line-strong text-[13px] font-medium shadow-xs hover:bg-surface">
              <MessageCircle size={14} /> Falar no WhatsApp
            </a>
          )}
        </div>
        <button onClick={() => window.location.reload()} className="mt-6 text-[13px] text-ink-soft underline underline-offset-2 hover:text-ink">Fazer outro agendamento</button>
      </motion.div>
    </div>
  );
}

function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-surface-card px-5 text-center">
      <p className="text-sm font-medium">Página não encontrada</p>
      <p className="mt-1 max-w-sm text-[13px] text-ink-soft">Confira se o link está correto ou fale diretamente com o estabelecimento.</p>
      <Link to="/" className="mt-5 text-[13px] text-ink-soft underline underline-offset-2 hover:text-ink">{BRAND.name}</Link>
    </div>
  );
}
