import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Check, Copy, ExternalLink } from "lucide-react";
import { api, ApiError } from "../lib/api";
import { useAuth } from "../lib/auth";
import { useToast } from "../lib/toast";
import { formatCurrency, formatDate, formatPhone, onlyDigits } from "../lib/format";
import { PLAN_INFO, SEGMENTS, WEEKDAYS } from "../lib/labels";
import type { Billing, BusinessHours, BusinessPlan, BusinessUpdateInput, Invoice } from "../lib/types";
import { PageHeader } from "../components/ui/PageHeader";
import { Tabs } from "../components/ui/Tabs";
import { Input, Select, Textarea, inputStyles } from "../components/ui/Field";
import { Button } from "../components/ui/Button";
import { Switch } from "../components/ui/Switch";
import { Skeleton } from "../components/ui/Spinner";
import { Modal } from "../components/ui/Modal";
import { Pill } from "../components/ui/Badge";
import { SettingsSection } from "../components/ui/SettingsSection";
import { bookingUrl } from "../components/layout/AppShell";
import Profile from "./Profile";

type Tab = "negocio" | "horarios" | "agendamento" | "plano" | "conta";
const COLORS = ["#111111", "#2E7A5A", "#1D4ED8", "#7C3AED", "#BE185D", "#B45309", "#0E7490", "#DC2626"];

export default function Settings() {
  const { isOwner } = useAuth();
  const [params, setParams] = useSearchParams();
  const tab = (params.get("aba") as Tab) || (isOwner ? "negocio" : "conta");
  const setTab = (t: Tab) => setParams({ aba: t }, { replace: true });

  const tabs: { value: Tab; label: string }[] = isOwner
    ? [
        { value: "negocio", label: "Negócio" },
        { value: "horarios", label: "Horários" },
        { value: "agendamento", label: "Agendamento online" },
        { value: "plano", label: "Plano e cobrança" },
        { value: "conta", label: "Minha conta" },
      ]
    : [{ value: "conta", label: "Minha conta" }];

  return (
    <div>
      <PageHeader title="Configurações" />
      <div className="mb-2"><Tabs id="settings" variant="underline" value={tab} onChange={setTab} tabs={tabs} /></div>
      {tab === "negocio" && isOwner && <BusinessTab />}
      {tab === "horarios" && isOwner && <HoursTab />}
      {tab === "agendamento" && isOwner && <BookingTab />}
      {tab === "plano" && isOwner && <PlanTab />}
      {tab === "conta" && <Profile />}
    </div>
  );
}

function useBusinessForm() {
  const { business } = useAuth();
  const [form, setForm] = useState<BusinessUpdateInput | null>(null);
  useEffect(() => {
    if (!business) return;
    setForm({
      name: business.name,
      slug: business.slug,
      segment: business.segment,
      phone: business.phone ?? "",
      email: business.email ?? "",
      address: business.address ?? "",
      city: business.city ?? "",
      description: business.description ?? "",
      brandColor: business.brandColor,
      bookingEnabled: business.bookingEnabled,
      slotIntervalMinutes: business.slotIntervalMinutes,
      minAdvanceMinutes: business.minAdvanceMinutes,
    });
  }, [business]);
  return [form, setForm] as const;
}

function useSaveBusiness() {
  const { setBusiness } = useAuth();
  const { notify } = useToast();
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  async function save(form: BusinessUpdateInput) {
    setSaving(true);
    setErrors({});
    try {
      setBusiness(await api.business.update({ ...form, phone: onlyDigits(form.phone) }));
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
  return { save, saving, errors };
}

function BusinessTab() {
  const [form, setForm] = useBusinessForm();
  const { save, saving, errors } = useSaveBusiness();
  if (!form) return <Skeleton className="mt-6 h-80" />;
  const saveBtn = <Button onClick={() => save(form)} loading={saving}>Salvar</Button>;

  return (
    <div>
      <SettingsSection title="Informações gerais" description="Aparecem na sua página de agendamento." footer={saveBtn}>
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="Nome do negócio" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} error={errors.name} />
          <Select label="Tipo de negócio" value={form.segment} onChange={(e) => setForm({ ...form, segment: e.target.value as BusinessUpdateInput["segment"] })}>
            {SEGMENTS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
          </Select>
        </div>
        <Textarea label="Descrição" hint="opcional" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
      </SettingsSection>

      <SettingsSection title="Contato e endereço" description="Seus clientes usam para chegar e falar com você." footer={saveBtn}>
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="WhatsApp" inputMode="tel" value={formatPhone(form.phone)} onChange={(e) => setForm({ ...form, phone: onlyDigits(e.target.value) })} error={errors.phone} />
          <Input label="E-mail" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} error={errors.email} />
          <Input label="Endereço" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
          <Input label="Cidade" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
        </div>
      </SettingsSection>

      <SettingsSection title="Cor da marca" description="Usada nos botões e destaques da sua página de agendamento." footer={saveBtn}>
        <div className="flex flex-wrap items-center gap-2">
          {COLORS.map((c) => (
            <button key={c} type="button" onClick={() => setForm({ ...form, brandColor: c })}
              className={`relative flex h-8 w-8 items-center justify-center rounded border ${form.brandColor.toUpperCase() === c ? "border-ink ring-2 ring-ink/15" : "border-line"}`}
              aria-label={`Cor ${c}`}>
              <span className="h-5 w-5 rounded-sm" style={{ backgroundColor: c }} />
            </button>
          ))}
          <label className="ml-2 flex items-center gap-2 text-[13px] text-ink-soft">
            <input type="color" value={form.brandColor} onChange={(e) => setForm({ ...form, brandColor: e.target.value.toUpperCase() })} className="h-8 w-8 cursor-pointer rounded border border-line bg-transparent p-0.5" />
            <span className="num">{form.brandColor.toUpperCase()}</span>
          </label>
        </div>
      </SettingsSection>
    </div>
  );
}

function HoursTab() {
  const { notify } = useToast();
  const [hours, setHours] = useState<BusinessHours[] | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api.business.hours().then(setHours).catch(() => notify("error", "Não foi possível carregar os horários"));
  }, [notify]);

  if (!hours) return <Skeleton className="mt-6 h-80" />;

  const update = (day: number, patch: Partial<BusinessHours>) => setHours(hours.map((h) => (h.dayOfWeek === day ? { ...h, ...patch } : h)));

  async function save() {
    if (!hours) return;
    setSaving(true);
    try {
      setHours(await api.business.updateHours(hours.map((h) => ({
        ...h,
        openTime: h.openTime ? h.openTime.slice(0, 5) : null,
        closeTime: h.closeTime ? h.closeTime.slice(0, 5) : null,
      }))));
      notify("success", "Horários salvos");
    } catch (e) {
      notify("error", e instanceof ApiError ? e.message : "Não foi possível salvar");
    } finally {
      setSaving(false);
    }
  }

  return (
    <SettingsSection title="Horário de funcionamento" description="Clientes só conseguem agendar online dentro desses horários." footer={<Button onClick={save} loading={saving}>Salvar</Button>}>
      <div className="-my-2 divide-y divide-line">
        {hours.map((h) => (
          <div key={h.dayOfWeek} className="flex flex-wrap items-center gap-3 py-2.5">
            <div className="flex w-32 items-center gap-3">
              <Switch checked={!h.closed} onChange={(open) => update(h.dayOfWeek, { closed: !open, openTime: h.openTime ?? "09:00", closeTime: h.closeTime ?? "18:00" })} />
              <span className="text-[13px]">{WEEKDAYS[h.dayOfWeek - 1]}</span>
            </div>
            {h.closed ? (
              <span className="text-[13px] text-ink-muted">Fechado</span>
            ) : (
              <div className="flex items-center gap-2">
                <input type="time" value={h.openTime?.slice(0, 5) ?? ""} onChange={(e) => update(h.dayOfWeek, { openTime: e.target.value })} className={`${inputStyles} w-28`} />
                <span className="text-[13px] text-ink-muted">às</span>
                <input type="time" value={h.closeTime?.slice(0, 5) ?? ""} onChange={(e) => update(h.dayOfWeek, { closeTime: e.target.value })} className={`${inputStyles} w-28`} />
              </div>
            )}
          </div>
        ))}
      </div>
    </SettingsSection>
  );
}

function BookingTab() {
  const { business } = useAuth();
  const [form, setForm] = useBusinessForm();
  const { save, saving, errors } = useSaveBusiness();
  const [copied, setCopied] = useState(false);
  if (!form || !business) return <Skeleton className="mt-6 h-80" />;
  const live = bookingUrl(business.slug);

  const copy = async () => {
    try { await navigator.clipboard.writeText(live); setCopied(true); setTimeout(() => setCopied(false), 1600); } catch { /* */ }
  };

  return (
    <div>
      <SettingsSection title="Seu link" description="Coloque na bio do Instagram, no Google e envie pelo WhatsApp.">
        <div className="flex items-center gap-2">
          <input readOnly value={live} className={`${inputStyles} bg-surface`} />
          <Button variant="secondary" onClick={copy}>{copied ? <Check size={14} /> : <Copy size={14} />}{copied ? "Copiado" : "Copiar"}</Button>
          <a href={live} target="_blank" rel="noreferrer" className="inline-flex h-9 items-center rounded border border-line-strong px-2.5 text-ink-soft shadow-xs hover:bg-surface" aria-label="Abrir página">
            <ExternalLink size={14} />
          </a>
        </div>
      </SettingsSection>

      <SettingsSection title="Regras de agendamento" description="Controle quando e como os clientes podem marcar." footer={<Button onClick={() => save(form)} loading={saving}>Salvar</Button>}>
        <Switch checked={form.bookingEnabled} onChange={(v) => setForm({ ...form, bookingEnabled: v })} label="Aceitar agendamentos online"
          description="Quando desligado, a página mostra apenas o seu contato." />
        <Input label="Endereço da página" prefix="/agendar/" value={form.slug} className="!pl-[76px]"
          onChange={(e) => setForm({ ...form, slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "") })} error={errors.slug} />
        <div className="grid gap-4 sm:grid-cols-2">
          <Select label="Intervalo entre horários" value={form.slotIntervalMinutes} onChange={(e) => setForm({ ...form, slotIntervalMinutes: Number(e.target.value) })}>
            {[10, 15, 20, 30, 45, 60].map((m) => <option key={m} value={m}>A cada {m} minutos</option>)}
          </Select>
          <Select label="Antecedência mínima" value={form.minAdvanceMinutes} onChange={(e) => setForm({ ...form, minAdvanceMinutes: Number(e.target.value) })}>
            {([[0, "Sem antecedência"], [30, "30 minutos"], [60, "1 hora"], [120, "2 horas"], [240, "4 horas"], [720, "12 horas"], [1440, "1 dia"]] as const).map(([v, l]) => (
              <option key={v} value={v}>{l}</option>
            ))}
          </Select>
        </div>
      </SettingsSection>
    </div>
  );
}

function PlanTab() {
  const { business, refresh } = useAuth();
  const { notify } = useToast();
  const [billing, setBilling] = useState<Billing | null>(null);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [checkoutPlan, setCheckoutPlan] = useState<BusinessPlan | null>(null);
  const [document, setDocument] = useState("");
  const [loading, setLoading] = useState<string | null>(null);

  useEffect(() => {
    api.business.billing().then(setBilling).catch(() => notify("error", "Não foi possível carregar o plano"));
    api.business.invoices().then(setInvoices).catch(() => undefined);
  }, [notify]);

  if (!billing || !business) return <Skeleton className="mt-6 h-80" />;
  const trial = billing.subscriptionStatus === "TRIAL";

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
    setLoading("checkout");
    try {
      const result = await api.business.checkout(checkoutPlan, onlyDigits(document) || undefined);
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

  const statusText = trial
    ? billing.trialDaysLeft > 0
      ? `Teste gratuito até ${billing.trialEndsAt ? formatDate(billing.trialEndsAt, "dd/MM/yyyy") : ""} (${billing.trialDaysLeft} dias).`
      : "O período de teste terminou. Assine para continuar recebendo agendamentos online."
    : billing.subscriptionStatus === "ACTIVE" ? "Assinatura ativa."
      : billing.subscriptionStatus === "PAST_DUE" ? "Existe uma mensalidade em aberto."
        : "Assinatura cancelada.";

  return (
    <div>
      <SettingsSection title="Plano atual" description="O plano é ativado automaticamente quando o pagamento é confirmado."
        footer={<Button onClick={() => setCheckoutPlan(billing.plan)}>{trial || billing.subscriptionStatus === "CANCELED" ? "Assinar agora" : "Pagar ou atualizar"}</Button>}>
        <div className="flex items-baseline justify-between">
          <p className="text-sm font-medium">{PLAN_INFO[billing.plan].name}</p>
          <p className="text-sm num">{formatCurrency(billing.monthlyPrice)}<span className="text-ink-muted">/mês</span></p>
        </div>
        <p className={`text-[13px] ${billing.subscriptionStatus === "PAST_DUE" ? "text-red-600" : "text-ink-soft"}`}>{statusText}</p>
        <p className="text-[13px] text-ink-soft">
          Profissionais na agenda: <span className="text-ink num">{billing.professionalsUsed}{billing.professionalsLimit ? ` de ${billing.professionalsLimit}` : ""}</span>
        </p>
      </SettingsSection>

      <SettingsSection title="Mudar de plano" description={trial ? "Durante o teste você pode trocar livremente." : "A troca é aplicada após a confirmação do pagamento."}>
        <div className="-my-1 divide-y divide-line">
          {billing.plans.map((p) => {
            const info = PLAN_INFO[p.plan];
            const current = p.plan === billing.plan;
            return (
              <div key={p.plan} className="flex flex-col gap-3 py-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-[13px] font-medium">{info.name} <span className="ml-1 font-normal text-ink-muted num">{formatCurrency(p.monthlyPrice)}/mês</span></p>
                  <p className="text-xs text-ink-muted">
                    {p.maxProfessionals ? `Até ${p.maxProfessionals} profissional${p.maxProfessionals > 1 ? "is" : ""}` : "Profissionais ilimitados"}
                    {p.membershipEnabled ? " · assinaturas para clientes" : ""}
                  </p>
                </div>
                {trial ? (
                  <Button size="sm" variant="secondary" disabled={current} loading={loading === p.plan} onClick={() => choosePlan(p.plan)}>
                    {current ? "Selecionado" : "Selecionar"}
                  </Button>
                ) : (
                  <Button size="sm" variant="secondary" disabled={current && billing.subscriptionStatus === "ACTIVE"} onClick={() => setCheckoutPlan(p.plan)}>
                    {current && billing.subscriptionStatus === "ACTIVE" ? "Plano atual" : "Assinar"}
                  </Button>
                )}
              </div>
            );
          })}
        </div>
      </SettingsSection>

      <SettingsSection title="Faturas" description="Histórico de cobranças do seu plano.">
        {invoices.length === 0 ? (
          <p className="text-[13px] text-ink-muted">Nenhuma fatura ainda.</p>
        ) : (
          <table className="-my-1 w-full text-[13px]">
            <thead>
              <tr className="text-left text-xs text-ink-muted">
                <th className="py-2 font-medium">Vencimento</th>
                <th className="py-2 font-medium">Valor</th>
                <th className="py-2 font-medium">Situação</th>
                <th />
              </tr>
            </thead>
            <tbody className="divide-y divide-line border-t border-line">
              {invoices.map((i) => (
                <tr key={i.id}>
                  <td className="py-2 num">{formatDate(i.dueDate, "dd/MM/yyyy")}</td>
                  <td className="py-2 num">{formatCurrency(i.value)}</td>
                  <td className="py-2"><InvoiceStatus status={i.status} /></td>
                  <td className="py-2 text-right">
                    {i.invoiceUrl && <a href={i.invoiceUrl} target="_blank" rel="noreferrer" className="text-ink underline underline-offset-2">{i.paidAt ? "Comprovante" : "Pagar"}</a>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </SettingsSection>

      <Modal open={!!checkoutPlan} onClose={() => setCheckoutPlan(null)} title="Assinar plano" width="sm">
        {checkoutPlan && (
          <div className="space-y-4">
            <div className="flex items-baseline justify-between rounded border border-line px-3 py-2.5">
              <span className="text-[13px] font-medium">{PLAN_INFO[checkoutPlan].name}</span>
              <span className="text-[13px] num">{formatCurrency(billing.plans.find((p) => p.plan === checkoutPlan)?.monthlyPrice)}/mês</span>
            </div>
            <Input label="CPF ou CNPJ" hint="usado na cobrança" inputMode="numeric" value={document} onChange={(e) => setDocument(e.target.value)} placeholder="Somente números" />
            <p className="text-xs text-ink-muted">Você será levado para a página segura de pagamento do Asaas, com Pix, boleto ou cartão. A renovação é mensal e você pode cancelar quando quiser.</p>
            <div className="flex justify-end gap-2">
              <Button variant="ghost" onClick={() => setCheckoutPlan(null)}>Cancelar</Button>
              <Button onClick={checkout} loading={loading === "checkout"}>Ir para o pagamento</Button>
            </div>
          </div>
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
