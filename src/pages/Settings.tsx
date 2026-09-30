import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Check, Copy, CreditCard, Clock, ExternalLink, Globe, Store, UserRound } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { api, ApiError } from "../lib/api";
import { useAuth } from "../lib/auth";
import { useToast } from "../lib/toast";
import { useUnsavedForm } from "../lib/useUnsavedForm";
import { formatCurrency, formatDate, formatDocument, formatPhone, isValidDocument, onlyDigits } from "../lib/format";
import { PLAN_INFO, SEGMENTS, WEEKDAYS } from "../lib/labels";
import type { Billing, BillingConfig, BusinessHours, BusinessPlan, BusinessUpdateInput, Invoice, SubscriptionStatus } from "../lib/types";
import { PageHeader } from "../components/ui/PageHeader";
import { Tabs } from "../components/ui/Tabs";
import { Input, Select, Textarea, inputStyles } from "../components/ui/Field";
import { Button } from "../components/ui/Button";
import { Switch } from "../components/ui/Switch";
import { Skeleton } from "../components/ui/Spinner";
import { Modal } from "../components/ui/Modal";
import { ConfirmDialog } from "../components/ui/ConfirmDialog";
import { Pill } from "../components/ui/Badge";
import { SettingsSection } from "../components/ui/SettingsSection";
import { SaveBar } from "../components/settings/SaveBar";
import { MercadoPagoCheckout } from "../components/billing/MercadoPagoCheckout";
import { bookingUrl } from "../components/layout/AppShell";
import Profile from "./Profile";

type Tab = "negocio" | "horarios" | "agendamento" | "plano" | "conta";

interface NavItem {
  value: Tab;
  label: string;
  icon: LucideIcon;
  ownerOnly?: boolean;
}

const NAV: { group: string; items: NavItem[] }[] = [
  {
    group: "Negócio",
    items: [
      { value: "negocio", label: "Perfil do negócio", icon: Store, ownerOnly: true },
      { value: "horarios", label: "Horários", icon: Clock, ownerOnly: true },
      { value: "agendamento", label: "Agendamento online", icon: Globe, ownerOnly: true },
    ],
  },
  {
    group: "Conta",
    items: [
      { value: "plano", label: "Plano e cobrança", icon: CreditCard, ownerOnly: true },
      { value: "conta", label: "Minha conta", icon: UserRound },
    ],
  },
];

const COLORS = ["#111111", "#2E7A5A", "#1D4ED8", "#7C3AED", "#BE185D", "#B45309", "#0E7490", "#DC2626"];

export default function Settings() {
  const { isOwner } = useAuth();
  const [params, setParams] = useSearchParams();
  const [dirty, setDirty] = useState(false);
  const [pendingTab, setPendingTab] = useState<Tab | null>(null);

  const groups = useMemo(
    () => NAV.map((g) => ({ ...g, items: g.items.filter((i) => isOwner || !i.ownerOnly) })).filter((g) => g.items.length > 0),
    [isOwner]
  );
  const allowed = groups.flatMap((g) => g.items.map((i) => i.value));
  const requested = params.get("aba") as Tab | null;
  const tab: Tab = requested && allowed.includes(requested) ? requested : allowed[0];

  const go = (next: Tab) => {
    if (next === tab) return;
    if (dirty) return setPendingTab(next);
    setParams({ aba: next }, { replace: true });
  };

  return (
    <div>
      <PageHeader title="Configurações" />

      <div className="lg:grid lg:grid-cols-[184px_minmax(0,1fr)] lg:gap-10">
        <nav aria-label="Seções de configurações" className="hidden lg:block">
          <div className="sticky top-8 space-y-5">
            {groups.map((g) => (
              <div key={g.group}>
                <p className="mb-1.5 px-2 text-2xs font-medium uppercase tracking-wide text-ink-muted">{g.group}</p>
                <ul className="space-y-0.5">
                  {g.items.map((item) => {
                    const active = item.value === tab;
                    return (
                      <li key={item.value}>
                        <button
                          type="button"
                          onClick={() => go(item.value)}
                          aria-current={active ? "page" : undefined}
                          className={`focus-ring flex w-full items-center gap-2 rounded px-2 py-1.5 text-left text-[13px] transition-colors ${
                            active ? "bg-ink/[0.06] font-medium text-ink" : "text-ink-soft hover:bg-ink/[0.04] hover:text-ink"
                          }`}
                        >
                          <item.icon size={15} aria-hidden className={active ? "text-ink" : "text-ink-muted"} />
                          {item.label}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </div>
        </nav>

        <div className="mb-6 lg:hidden">
          <Tabs
            id="settings"
            label="Seções de configurações"
            variant="underline"
            value={tab}
            onChange={go}
            tabs={groups.flatMap((g) => g.items.map((i) => ({ value: i.value, label: i.label })))}
          />
        </div>

        <div className="min-w-0 max-w-[720px]">
          {tab === "negocio" && <BusinessTab onDirtyChange={setDirty} />}
          {tab === "horarios" && <HoursTab onDirtyChange={setDirty} />}
          {tab === "agendamento" && <BookingTab onDirtyChange={setDirty} />}
          {tab === "plano" && <PlanTab />}
          {tab === "conta" && <Profile />}
        </div>
      </div>

      <ConfirmDialog
        open={pendingTab !== null}
        onClose={() => setPendingTab(null)}
        onConfirm={() => {
          if (!pendingTab) return;
          setDirty(false);
          setParams({ aba: pendingTab }, { replace: true });
        }}
        title="Descartar alterações?"
        description="Você tem alterações não salvas nesta seção. Se sair agora, elas serão perdidas."
        confirmLabel="Descartar e sair"
        destructive
      />
    </div>
  );
}

interface DirtyProps {
  onDirtyChange: (dirty: boolean) => void;
}

function useReportDirty(dirty: boolean, onDirtyChange: (dirty: boolean) => void) {
  useEffect(() => {
    onDirtyChange(dirty);
    return () => onDirtyChange(false);
  }, [dirty, onDirtyChange]);
}

function useBusinessForm(onDirtyChange: (dirty: boolean) => void) {
  const { business, setBusiness } = useAuth();
  const { notify } = useToast();
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const source = useMemo<BusinessUpdateInput | null>(
    () =>
      business && {
        name: business.name,
        slug: business.slug,
        segment: business.segment,
        phone: business.phone ?? "",
        email: business.email ?? "",
        address: business.address ?? "",
        city: business.city ?? "",
        description: business.description ?? "",
        brandColor: business.brandColor.toUpperCase(),
        bookingEnabled: business.bookingEnabled,
        slotIntervalMinutes: business.slotIntervalMinutes,
        minAdvanceMinutes: business.minAdvanceMinutes,
      },
    [business]
  );
  const state = useUnsavedForm(source);
  useReportDirty(state.dirty, onDirtyChange);

  async function save() {
    if (!state.form) return;
    setSaving(true);
    setErrors({});
    try {
      setBusiness(await api.business.update({ ...state.form, phone: onlyDigits(state.form.phone) }));
      notify("success", "Alterações salvas");
    } catch (e) {
      if (e instanceof ApiError) {
        setErrors(e.fieldErrors ?? {});
        notify("error", e.message);
      }
    } finally {
      setSaving(false);
    }
  }

  const discard = () => {
    setErrors({});
    state.discard();
  };

  return { ...state, discard, save, saving, errors };
}

function BusinessTab({ onDirtyChange }: DirtyProps) {
  const { form, setForm, dirty, discard, save, saving, errors } = useBusinessForm(onDirtyChange);
  if (!form) return <Skeleton className="h-80" />;
  const set = (patch: Partial<BusinessUpdateInput>) => setForm({ ...form, ...patch });

  return (
    <div>
      <SettingsSection layout="stacked" title="Informações gerais" description="Aparecem na sua página de agendamento.">
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="Nome do negócio" value={form.name} onChange={(e) => set({ name: e.target.value })} error={errors.name} required />
          <Select label="Tipo de negócio" value={form.segment} onChange={(e) => set({ segment: e.target.value as BusinessUpdateInput["segment"] })}>
            {SEGMENTS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
          </Select>
        </div>
        <Textarea label="Descrição" hint="opcional" maxLength={280} value={form.description} onChange={(e) => set({ description: e.target.value })} />
      </SettingsSection>

      <SettingsSection layout="stacked" title="Contato e endereço" description="Seus clientes usam para chegar e falar com você.">
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="WhatsApp" inputMode="tel" autoComplete="tel" value={formatPhone(form.phone)} onChange={(e) => set({ phone: onlyDigits(e.target.value) })} error={errors.phone} />
          <Input label="E-mail" type="email" autoComplete="email" value={form.email} onChange={(e) => set({ email: e.target.value })} error={errors.email} />
          <Input label="Endereço" autoComplete="street-address" value={form.address} onChange={(e) => set({ address: e.target.value })} />
          <Input label="Cidade" autoComplete="address-level2" value={form.city} onChange={(e) => set({ city: e.target.value })} />
        </div>
      </SettingsSection>

      <SettingsSection layout="stacked" title="Cor da marca" description="Usada nos botões e destaques da sua página de agendamento.">
        <fieldset>
          <legend className="sr-only">Cor da marca</legend>
          <div className="flex flex-wrap items-center gap-2">
            {COLORS.map((c) => {
              const selected = form.brandColor === c;
              return (
                <button
                  key={c}
                  type="button"
                  onClick={() => set({ brandColor: c })}
                  aria-pressed={selected}
                  aria-label={`Cor ${c}`}
                  className={`focus-ring flex h-8 w-8 items-center justify-center rounded border transition-colors ${selected ? "border-ink" : "border-line hover:border-line-strong"}`}
                >
                  <span className="flex h-5 w-5 items-center justify-center rounded-sm" style={{ backgroundColor: c }}>
                    {selected && <Check size={12} className="text-white" aria-hidden />}
                  </span>
                </button>
              );
            })}
            <label className="ml-1 flex items-center gap-2 text-[13px] text-ink-soft">
              <input
                type="color"
                value={form.brandColor}
                onChange={(e) => set({ brandColor: e.target.value.toUpperCase() })}
                className="focus-ring h-8 w-8 cursor-pointer rounded border border-line bg-transparent p-0.5"
                aria-label="Escolher outra cor"
              />
              <span className="num">{form.brandColor}</span>
            </label>
          </div>
        </fieldset>
        <div className="flex items-center gap-3 rounded border border-line bg-surface px-3 py-2.5">
          <span className="text-xs text-ink-muted">Prévia</span>
          <span className="inline-flex h-8 items-center rounded px-3 text-[13px] font-medium text-white" style={{ backgroundColor: form.brandColor }}>
            Confirmar agendamento
          </span>
        </div>
      </SettingsSection>

      <SaveBar dirty={dirty} saving={saving} onSave={save} onDiscard={discard} disabled={!form.name.trim()} />
    </div>
  );
}

function toMinutes(time: string | null): number {
  if (!time) return 0;
  const [h, m] = time.slice(0, 5).split(":").map(Number);
  return h * 60 + m;
}

function HoursTab({ onDirtyChange }: DirtyProps) {
  const { notify } = useToast();
  const [loaded, setLoaded] = useState<BusinessHours[] | null>(null);
  const [saving, setSaving] = useState(false);
  const { form: hours, setForm: setHours, dirty, discard, commit } = useUnsavedForm(loaded);
  useReportDirty(dirty, onDirtyChange);

  useEffect(() => {
    api.business.hours().then(setLoaded).catch(() => notify("error", "Não foi possível carregar os horários"));
  }, [notify]);

  if (!hours) return <Skeleton className="h-80" />;

  const invalid = new Set(hours.filter((h) => !h.closed && toMinutes(h.closeTime) <= toMinutes(h.openTime)).map((h) => h.dayOfWeek));
  const update = (day: number, patch: Partial<BusinessHours>) => setHours(hours.map((h) => (h.dayOfWeek === day ? { ...h, ...patch } : h)));
  const monday = hours.find((h) => h.dayOfWeek === 1);

  const copyMondayToWeekdays = () => {
    if (!monday) return;
    setHours(hours.map((h) => (h.dayOfWeek >= 2 && h.dayOfWeek <= 5 ? { ...h, closed: monday.closed, openTime: monday.openTime, closeTime: monday.closeTime } : h)));
  };

  async function save() {
    if (!hours || invalid.size > 0) return;
    setSaving(true);
    try {
      const saved = await api.business.updateHours(
        hours.map((h) => ({ ...h, openTime: h.openTime ? h.openTime.slice(0, 5) : null, closeTime: h.closeTime ? h.closeTime.slice(0, 5) : null }))
      );
      commit(saved);
      notify("success", "Horários salvos");
    } catch (e) {
      notify("error", e instanceof ApiError ? e.message : "Não foi possível salvar");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <SettingsSection layout="stacked" title="Horário de funcionamento" description="Clientes só conseguem agendar online dentro desses horários.">
        <div className="flex justify-end">
          <Button variant="ghost" size="sm" onClick={copyMondayToWeekdays} disabled={!monday}>
            <Copy size={13} aria-hidden /> Copiar segunda para terça a sexta
          </Button>
        </div>
        <ul className="-mb-2 divide-y divide-line border-t border-line">
          {hours.map((h) => {
            const day = WEEKDAYS[h.dayOfWeek - 1];
            const error = invalid.has(h.dayOfWeek);
            return (
              <li key={h.dayOfWeek} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-2.5">
                <div className="flex w-36 items-center gap-3">
                  <Switch
                    aria-label={`Aberto ${day}`}
                    checked={!h.closed}
                    onChange={(open) => update(h.dayOfWeek, { closed: !open, openTime: h.openTime ?? "09:00", closeTime: h.closeTime ?? "18:00" })}
                  />
                  <span className="text-[13px] text-ink">{day}</span>
                </div>
                {h.closed ? (
                  <span className="text-[13px] text-ink-muted">Fechado</span>
                ) : (
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="time"
                      aria-label={`Abertura ${day}`}
                      value={h.openTime?.slice(0, 5) ?? ""}
                      onChange={(e) => update(h.dayOfWeek, { openTime: e.target.value })}
                      className={`${inputStyles} !w-28`}
                    />
                    <span className="text-[13px] text-ink-muted">às</span>
                    <input
                      type="time"
                      aria-label={`Fechamento ${day}`}
                      aria-invalid={error || undefined}
                      value={h.closeTime?.slice(0, 5) ?? ""}
                      onChange={(e) => update(h.dayOfWeek, { closeTime: e.target.value })}
                      className={`${inputStyles} !w-28 ${error ? "border-red-400" : ""}`}
                    />
                    {error && <span role="alert" className="basis-full text-xs text-red-700">O fechamento precisa ser depois da abertura.</span>}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </SettingsSection>

      <SaveBar dirty={dirty} saving={saving} onSave={save} onDiscard={discard} disabled={invalid.size > 0} />
    </div>
  );
}

function BookingTab({ onDirtyChange }: DirtyProps) {
  const { business } = useAuth();
  const { notify } = useToast();
  const { form, setForm, dirty, discard, save, saving, errors } = useBusinessForm(onDirtyChange);
  const [copied, setCopied] = useState(false);
  if (!form || !business) return <Skeleton className="h-80" />;
  const live = bookingUrl(business.slug);
  const set = (patch: Partial<BusinessUpdateInput>) => setForm({ ...form, ...patch });

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(live);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      notify("error", "Não foi possível copiar. Selecione o link e copie manualmente.");
    }
  };

  return (
    <div>
      <SettingsSection layout="stacked" title="Seu link" description="Coloque na bio do Instagram, no Google e envie pelo WhatsApp.">
        <div className="flex items-center gap-2">
          <input readOnly aria-label="Seu link de agendamento" value={live} onFocus={(e) => e.target.select()} className={`${inputStyles} bg-surface`} />
          <Button variant="secondary" onClick={copy} aria-live="polite">
            {copied ? <Check size={14} aria-hidden /> : <Copy size={14} aria-hidden />}
            {copied ? "Copiado" : "Copiar"}
          </Button>
          <a
            href={live}
            target="_blank"
            rel="noreferrer"
            className="focus-ring inline-flex h-9 shrink-0 items-center rounded border border-line-strong px-2.5 text-ink-soft shadow-xs transition-colors hover:bg-surface hover:text-ink"
            aria-label="Abrir página de agendamento em nova aba"
          >
            <ExternalLink size={14} aria-hidden />
          </a>
        </div>
        {dirty && form.slug !== business.slug && (
          <p className="text-xs text-ink-muted">O link muda para <span className="num text-ink">/agendar/{form.slug}</span> depois que você salvar. O link antigo deixa de funcionar.</p>
        )}
      </SettingsSection>

      <SettingsSection layout="stacked" title="Regras de agendamento" description="Controle quando e como os clientes podem marcar.">
        <Switch
          checked={form.bookingEnabled}
          onChange={(v) => set({ bookingEnabled: v })}
          label="Aceitar agendamentos online"
          description="Quando desligado, a página mostra apenas o seu contato."
        />
        <Input
          label="Endereço da página"
          prefix="/agendar/"
          value={form.slug}
          className="!pl-[76px]"
          onChange={(e) => set({ slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "") })}
          error={errors.slug}
          hint="letras, números e hífen"
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <Select label="Intervalo entre horários" value={form.slotIntervalMinutes} onChange={(e) => set({ slotIntervalMinutes: Number(e.target.value) })}>
            {[10, 15, 20, 30, 45, 60].map((m) => <option key={m} value={m}>A cada {m} minutos</option>)}
          </Select>
          <Select label="Antecedência mínima" value={form.minAdvanceMinutes} onChange={(e) => set({ minAdvanceMinutes: Number(e.target.value) })}>
            {([[0, "Sem antecedência"], [30, "30 minutos"], [60, "1 hora"], [120, "2 horas"], [240, "4 horas"], [720, "12 horas"], [1440, "1 dia"]] as const).map(([v, l]) => (
              <option key={v} value={v}>{l}</option>
            ))}
          </Select>
        </div>
      </SettingsSection>

      <SaveBar dirty={dirty} saving={saving} onSave={save} onDiscard={discard} disabled={form.slug.length < 3} />
    </div>
  );
}

const SUBSCRIPTION: Record<SubscriptionStatus, { label: string; tone: "green" | "amber" | "red" | "gray" | "blue" }> = {
  TRIAL: { label: "Em teste", tone: "blue" },
  ACTIVE: { label: "Ativa", tone: "green" },
  PAST_DUE: { label: "Pagamento pendente", tone: "amber" },
  SUSPENDED: { label: "Suspensa", tone: "red" },
  CANCELED: { label: "Cancelada", tone: "gray" },
};

function PlanTab() {
  const { business, refresh } = useAuth();
  const { notify } = useToast();
  const [billing, setBilling] = useState<Billing | null>(null);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [checkoutPlan, setCheckoutPlan] = useState<BusinessPlan | null>(null);
  const [document, setDocument] = useState("");
  const [documentTouched, setDocumentTouched] = useState(false);
  const [loading, setLoading] = useState<string | null>(null);
  const [config, setConfig] = useState<BillingConfig | null>(null);
  const [confirmCancel, setConfirmCancel] = useState(false);

  useEffect(() => {
    api.business.billing().then(setBilling).catch(() => notify("error", "Não foi possível carregar o plano"));
    api.business.invoices().then(setInvoices).catch(() => undefined);
    api.business.billingConfig().then(setConfig).catch(() => setConfig({ provider: "asaas", publicKey: null }));
  }, [notify]);

  const reload = async () => {
    const [b, i] = await Promise.all([api.business.billing(), api.business.invoices()]);
    setBilling(b);
    setInvoices(i);
    await refresh();
  };

  if (!billing || !business || !config) return <Skeleton className="h-80" />;
  const mercadoPagoKey = config.provider === "mercadopago" ? config.publicKey : null;
  const status = billing.subscriptionStatus;
  const trial = status === "TRIAL";
  const documentError = documentTouched && document && !isValidDocument(document) ? "Informe um CPF ou CNPJ válido" : undefined;

  async function choosePlan(plan: BusinessPlan) {
    setLoading(plan);
    try {
      setBilling(await api.business.changePlan(plan));
      await refresh();
      notify("success", `Plano ${PLAN_INFO[plan].name} selecionado`);
    } catch (e) {
      notify("error", e instanceof ApiError ? e.message : "Não foi possível alterar o plano");
    } finally {
      setLoading(null);
    }
  }

  async function checkout() {
    if (!checkoutPlan) return;
    setDocumentTouched(true);
    if (document && !isValidDocument(document)) return;
    setLoading("checkout");
    try {
      const result = await api.business.checkout(checkoutPlan, document || undefined);
      setCheckoutPlan(null);
      window.open(result.invoiceUrl, "_blank", "noopener");
      notify("success", "Abrimos a página de pagamento. O plano é ativado assim que o pagamento for confirmado.");
      setInvoices(await api.business.invoices());
    } catch (e) {
      notify("error", e instanceof ApiError ? e.message : "Não foi possível gerar a cobrança");
    } finally {
      setLoading(null);
    }
  }

  const openCheckout = (plan: BusinessPlan) => {
    setDocumentTouched(false);
    setCheckoutPlan(plan);
  };

  const statusDetail = trial
    ? billing.trialDaysLeft > 0
      ? `Teste gratuito até ${billing.trialEndsAt ? formatDate(billing.trialEndsAt, "dd/MM/yyyy") : ""}, faltam ${billing.trialDaysLeft} dias.`
      : "O período de teste terminou. Assine para continuar recebendo agendamentos online."
    : status === "ACTIVE"
      ? "A renovação é mensal e você pode cancelar quando quiser."
      : status === "PAST_DUE"
        ? "Existe uma mensalidade em aberto. Pague para evitar a suspensão dos agendamentos online."
        : status === "SUSPENDED"
          ? "O agendamento online está pausado por falta de pagamento. Pague para reativar na hora."
          : "Sua assinatura foi cancelada. Assine novamente para reativar.";

  const usage = billing.professionalsLimit ? Math.min(100, (billing.professionalsUsed / billing.professionalsLimit) * 100) : null;

  return (
    <div>
      <SettingsSection layout="stacked" title="Plano atual" description="O plano é ativado automaticamente quando o pagamento é confirmado.">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <p className="text-sm font-medium text-ink">{PLAN_INFO[billing.plan].name}</p>
              <Pill tone={SUBSCRIPTION[status].tone}>{SUBSCRIPTION[status].label}</Pill>
            </div>
            <p className="mt-1 text-[13px] text-ink-soft">{statusDetail}</p>
          </div>
          <p className="text-sm text-ink num">
            {formatCurrency(billing.monthlyPrice)}
            <span className="text-ink-muted">/mês</span>
          </p>
        </div>

        <div>
          <div className="flex items-baseline justify-between text-[13px]">
            <span className="text-ink-soft">Profissionais na agenda</span>
            <span className="text-ink num">
              {billing.professionalsUsed}
              {billing.professionalsLimit ? ` de ${billing.professionalsLimit}` : " · ilimitado"}
            </span>
          </div>
          {usage !== null && (
            <div
              className="mt-2 h-1.5 overflow-hidden rounded-full bg-surface-sunken"
              role="progressbar"
              aria-label="Profissionais usados"
              aria-valuenow={billing.professionalsUsed}
              aria-valuemin={0}
              aria-valuemax={billing.professionalsLimit ?? undefined}
            >
              <div className={`h-full ${usage >= 100 ? "bg-amber-500" : "bg-ink"}`} style={{ width: `${usage}%` }} />
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-4">
          {mercadoPagoKey && status === "ACTIVE" ? (
            <Button variant="ghost" size="sm" onClick={() => setConfirmCancel(true)}>Cancelar renovação</Button>
          ) : <span />}
          <Button onClick={() => openCheckout(billing.plan)}>
            {trial || status === "CANCELED" ? "Assinar agora" : status === "PAST_DUE" || status === "SUSPENDED" ? "Pagar mensalidade" : "Atualizar pagamento"}
          </Button>
        </div>
      </SettingsSection>

      <SettingsSection layout="stacked" title="Planos" description={trial ? "Durante o teste você pode trocar livremente." : "A troca é aplicada após a confirmação do pagamento."}>
        <ul className="-my-1 divide-y divide-line">
          {billing.plans.map((p) => {
            const info = PLAN_INFO[p.plan];
            const current = p.plan === billing.plan;
            const active = current && status === "ACTIVE";
            return (
              <li key={p.plan} className="flex flex-col gap-3 py-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="flex items-center gap-2 text-[13px] font-medium text-ink">
                    {info.name}
                    {current && <Pill tone="gray" dot={false}>Atual</Pill>}
                  </p>
                  <p className="mt-0.5 text-xs text-ink-muted">
                    <span className="num">{formatCurrency(p.monthlyPrice)}/mês</span>
                    {" · "}
                    {p.maxProfessionals ? `até ${p.maxProfessionals} profissional${p.maxProfessionals > 1 ? "is" : ""}` : "profissionais ilimitados"}
                    {p.membershipEnabled ? " · assinaturas para clientes" : ""}
                  </p>
                </div>
                {trial ? (
                  <Button size="sm" variant="secondary" disabled={current} loading={loading === p.plan} onClick={() => choosePlan(p.plan)}>
                    {current ? "Selecionado" : "Selecionar"}
                  </Button>
                ) : (
                  <Button size="sm" variant="secondary" disabled={active} onClick={() => openCheckout(p.plan)}>
                    {active ? "Plano atual" : "Assinar"}
                  </Button>
                )}
              </li>
            );
          })}
        </ul>
      </SettingsSection>

      <SettingsSection layout="stacked" title="Faturas" description="Histórico de cobranças do seu plano.">
        {invoices.length === 0 ? (
          <p className="text-[13px] text-ink-muted">Nenhuma fatura ainda.</p>
        ) : (
          <div className="-mx-5 -my-1 overflow-x-auto px-5">
            <table className="w-full min-w-[420px] text-[13px]">
              <caption className="sr-only">Faturas do plano</caption>
              <thead>
                <tr className="text-left text-xs text-ink-muted">
                  <th scope="col" className="py-2 font-medium">Vencimento</th>
                  <th scope="col" className="py-2 font-medium">Valor</th>
                  <th scope="col" className="py-2 font-medium">Situação</th>
                  <th scope="col" className="py-2"><span className="sr-only">Ação</span></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line border-t border-line">
                {invoices.map((i) => (
                  <tr key={i.id}>
                    <td className="py-2.5 num">{formatDate(i.dueDate, "dd/MM/yyyy")}</td>
                    <td className="py-2.5 num">{formatCurrency(i.value)}</td>
                    <td className="py-2.5"><InvoiceStatus status={i.status} /></td>
                    <td className="py-2.5 text-right">
                      {i.invoiceUrl && (
                        <a href={i.invoiceUrl} target="_blank" rel="noreferrer" className="focus-ring rounded text-ink underline underline-offset-2">
                          {i.paidAt ? "Comprovante" : "Pagar"}
                        </a>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </SettingsSection>

      {mercadoPagoKey && (
        <MercadoPagoCheckout
          plan={checkoutPlan}
          amount={billing.plans.find((p) => p.plan === checkoutPlan)?.monthlyPrice ?? billing.monthlyPrice}
          publicKey={mercadoPagoKey}
          onClose={() => setCheckoutPlan(null)}
          onPaid={() => reload().catch(() => undefined)}
        />
      )}

      <ConfirmDialog
        open={confirmCancel}
        onClose={() => setConfirmCancel(false)}
        onConfirm={async () => {
          try {
            await api.business.cancelSubscription();
            notify("success", "Pedido de cancelamento enviado. Você mantém o acesso até o fim do período pago.");
          } catch (e) {
            notify("error", e instanceof ApiError ? e.message : "Não foi possível cancelar");
          }
        }}
        title="Cancelar renovação?"
        description="A cobrança automática no cartão será interrompida. Você continua com acesso até o fim do período já pago."
        confirmLabel="Cancelar renovação"
        destructive
      />

      <Modal open={!mercadoPagoKey && !!checkoutPlan} onClose={() => setCheckoutPlan(null)} title="Assinar plano" width="sm">
        {checkoutPlan && (
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              checkout();
            }}
          >
            <div className="flex items-baseline justify-between rounded border border-line px-3 py-2.5">
              <span className="text-[13px] font-medium">{PLAN_INFO[checkoutPlan].name}</span>
              <span className="text-[13px] num">{formatCurrency(billing.plans.find((p) => p.plan === checkoutPlan)?.monthlyPrice)}/mês</span>
            </div>
            <Input
              label="CPF ou CNPJ"
              hint="obrigatório na primeira assinatura"
              inputMode="numeric"
              autoComplete="off"
              value={formatDocument(document)}
              onChange={(e) => setDocument(onlyDigits(e.target.value))}
              onBlur={() => setDocumentTouched(true)}
              error={documentError}
              data-autofocus
            />
            <p className="text-xs text-ink-muted">
              Você será levado para a página segura de pagamento do Asaas, com Pix, boleto ou cartão. A renovação é mensal e você pode cancelar quando quiser.
            </p>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="ghost" onClick={() => setCheckoutPlan(null)}>Cancelar</Button>
              <Button type="submit" loading={loading === "checkout"}>Ir para o pagamento</Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}

function InvoiceStatus({ status }: { status: string }) {
  const map: Record<string, { label: string; tone: "green" | "amber" | "red" | "gray" }> = {
    RECEIVED: { label: "Paga", tone: "green" },
    CONFIRMED: { label: "Paga", tone: "green" },
    RECEIVED_IN_CASH: { label: "Paga", tone: "green" },
    PENDING: { label: "Aguardando pagamento", tone: "amber" },
    OVERDUE: { label: "Vencida", tone: "red" },
    REFUNDED: { label: "Estornada", tone: "gray" },
  };
  const info = map[status] ?? { label: status, tone: "gray" as const };
  return <Pill tone={info.tone}>{info.label}</Pill>;
}
