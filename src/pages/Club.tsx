import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { Link } from "react-router-dom";
import { CreditCard, MessageCircle, Plus, Users } from "lucide-react";
import { api, ApiError } from "../lib/api";
import { useAuth } from "../lib/auth";
import { useToast } from "../lib/toast";
import { firstName, formatCurrency, formatDate, formatPhone, whatsappLink } from "../lib/format";
import { PAYMENT_LABELS } from "../lib/labels";
import type { ClientResponse, Membership, MembershipPlan, PaymentMethod, ServiceResponse } from "../lib/types";
import { PageHeader } from "../components/ui/PageHeader";
import { Button } from "../components/ui/Button";
import { Modal } from "../components/ui/Modal";
import { Input, Select, Textarea } from "../components/ui/Field";
import { MultiChoice } from "../components/ui/MultiChoice";
import { Combobox } from "../components/ui/Combobox";
import { Switch } from "../components/ui/Switch";
import { Tabs } from "../components/ui/Tabs";
import { RowMenu } from "../components/ui/RowMenu";
import { MembershipBadge, Pill } from "../components/ui/Badge";
import { EmptyState } from "../components/ui/EmptyState";
import { Skeleton } from "../components/ui/Spinner";
import { ConfirmDialog } from "../components/ui/ConfirmDialog";

type Filter = "all" | "ACTIVE" | "PAST_DUE" | "CANCELED";

export default function Club() {
  const { business } = useAuth();
  const { notify } = useToast();
  const [plans, setPlans] = useState<MembershipPlan[]>([]);
  const [members, setMembers] = useState<Membership[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<Filter>("all");
  const [planModal, setPlanModal] = useState<{ open: boolean; plan: MembershipPlan | null }>({ open: false, plan: null });
  const [subscribeOpen, setSubscribeOpen] = useState(false);
  const [paying, setPaying] = useState<Membership | null>(null);
  const [canceling, setCanceling] = useState<Membership | null>(null);
  const [removingPlan, setRemovingPlan] = useState<MembershipPlan | null>(null);

  const locked = business?.subscriptionStatus !== "TRIAL" && business?.plan === "ESSENCIAL";

  async function load() {
    try {
      const [p, m] = await Promise.all([api.memberships.plans(), api.memberships.list()]);
      setPlans(p);
      setMembers(m);
    } catch {
      notify("error", "Não foi possível carregar o clube");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const stats = useMemo(() => {
    const live = members.filter((m) => m.status !== "CANCELED");
    return {
      mrr: live.reduce((acc, m) => acc + Number(m.price), 0),
      active: members.filter((m) => m.status === "ACTIVE").length,
      late: members.filter((m) => m.status === "PAST_DUE").length,
      lateValue: members.filter((m) => m.status === "PAST_DUE").reduce((acc, m) => acc + Number(m.price), 0),
    };
  }, [members]);

  const visible = members.filter((m) => filter === "all" || m.status === filter);

  if (locked) {
    return (
      <div>
        <PageHeader title="Assinaturas" />
        <div className="panel max-w-xl p-6">
          <p className="text-sm font-medium">Disponível a partir do plano Profissional</p>
          <p className="mt-1 text-[13px] text-ink-soft">
            Venda planos mensais, como corte ilimitado ou pacotes com um número fixo de sessões, e acompanhe créditos, vencimentos e pagamentos.
          </p>
          <Link to="/app/configuracoes?aba=plano" className="mt-4 inline-flex h-9 items-center rounded bg-ink px-3.5 text-[13px] font-medium text-white hover:bg-ink/85">Ver planos</Link>
        </div>
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        title="Assinaturas"
        description="Planos mensais para seus clientes, com controle de créditos e pagamentos."
        actions={
          <>
            <Button variant="secondary" onClick={() => setPlanModal({ open: true, plan: null })}><Plus size={15} /> Novo plano</Button>
            <Button onClick={() => setSubscribeOpen(true)} disabled={plans.filter((p) => p.active).length === 0}>Adicionar assinante</Button>
          </>
        }
      />

      <div className="panel grid grid-cols-1 divide-y divide-line sm:grid-cols-3 sm:divide-x sm:divide-y-0">
        <div className="px-5 py-4">
          <p className="text-xs text-ink-muted">Receita recorrente mensal</p>
          <p className="mt-1 text-[22px] font-semibold tracking-tight num">{formatCurrency(stats.mrr)}</p>
        </div>
        <div className="px-5 py-4">
          <p className="text-xs text-ink-muted">Assinantes em dia</p>
          <p className="mt-1 text-[22px] font-semibold tracking-tight num">{stats.active}</p>
        </div>
        <div className="px-5 py-4">
          <p className="text-xs text-ink-muted">Pagamentos atrasados</p>
          <p className={`mt-1 text-[22px] font-semibold tracking-tight num ${stats.late > 0 ? "text-red-600" : ""}`}>{stats.late}</p>
          <p className="text-xs text-ink-muted num">{formatCurrency(stats.lateValue)} em aberto</p>
        </div>
      </div>

      <h2 className="mb-3 mt-8 text-sm font-medium">Planos</h2>
      {loading ? (
        <Skeleton className="h-32 w-full" />
      ) : plans.length === 0 ? (
        <EmptyState icon={CreditCard} title="Nenhum plano criado" description='Exemplo: "Corte ilimitado" por R$ 99/mês, ou "2 sessões por mês" por R$ 150.'
          action={<Button variant="secondary" onClick={() => setPlanModal({ open: true, plan: null })}>Criar plano</Button>} />
      ) : (
        <div className="panel overflow-x-auto">
          <table className="w-full min-w-[600px] text-[13px]">
            <thead>
              <tr className="border-b border-line text-left text-xs text-ink-muted">
                <th className="px-4 py-2.5 font-medium">Plano</th>
                <th className="px-4 py-2.5 font-medium">Uso</th>
                <th className="px-4 py-2.5 text-right font-medium">Preço/mês</th>
                <th className="px-4 py-2.5 text-right font-medium">Assinantes</th>
                <th className="px-4 py-2.5 font-medium">Status</th>
                <th className="w-10" />
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {plans.map((p) => (
                <tr key={p.id} className="hover:bg-surface">
                  <td className="px-4 py-2.5">
                    <p className="font-medium">{p.name}</p>
                    <p className="max-w-xs truncate text-xs text-ink-muted">{p.services.map((x) => x.name).join(", ")}</p>
                  </td>
                  <td className="px-4 py-2.5 text-ink-soft">{p.monthlyCredits ? `${p.monthlyCredits} por mês` : "Ilimitado"}</td>
                  <td className="px-4 py-2.5 text-right num">{formatCurrency(p.price)}</td>
                  <td className="px-4 py-2.5 text-right num">{p.activeMembers}</td>
                  <td className="px-4 py-2.5">{p.active ? <Pill tone="green">Ativo</Pill> : <Pill>Desativado</Pill>}</td>
                  <td className="px-2 py-2.5">
                    <RowMenu items={[
                      { label: "Editar", onClick: () => setPlanModal({ open: true, plan: p }) },
                      { label: "Excluir", onClick: () => setRemovingPlan(p), danger: true },
                    ]} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="mb-3 mt-8 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <h2 className="text-sm font-medium">Assinantes</h2>
        <Tabs id="members" label="Filtro de assinantes" value={filter} onChange={setFilter} tabs={[
          { value: "all", label: "Todos", count: members.length },
          { value: "ACTIVE", label: "Em dia", count: stats.active },
          { value: "PAST_DUE", label: "Atrasados", count: stats.late },
          { value: "CANCELED", label: "Cancelados" },
        ]} />
      </div>
      {!loading && visible.length === 0 ? (
        <EmptyState icon={Users} title="Nenhum assinante" description="Clientes que assinarem um plano aparecem aqui." />
      ) : (
        <div className="panel overflow-x-auto">
          <table className="w-full min-w-[720px] text-[13px]">
            <thead>
              <tr className="border-b border-line text-left text-xs text-ink-muted">
                <th className="px-4 py-2.5 font-medium">Cliente</th>
                <th className="px-4 py-2.5 font-medium">Plano</th>
                <th className="px-4 py-2.5 font-medium">Créditos</th>
                <th className="px-4 py-2.5 font-medium">Vencimento</th>
                <th className="px-4 py-2.5 font-medium">Situação</th>
                <th className="px-4 py-2.5" />
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {visible.map((m) => (
                <tr key={m.id} className="hover:bg-surface">
                  <td className="px-4 py-2.5">
                    <p className="font-medium">{m.clientName}</p>
                    <p className="text-xs text-ink-muted num">{formatPhone(m.clientTelefone)}</p>
                  </td>
                  <td className="px-4 py-2.5 text-ink-soft">{m.planName} <span className="text-ink-muted num">· {formatCurrency(m.price)}</span></td>
                  <td className="px-4 py-2.5 num">{m.monthlyCredits ? `${m.creditsUsed} de ${m.monthlyCredits}` : "Ilimitado"}</td>
                  <td className={`px-4 py-2.5 num ${m.status === "PAST_DUE" ? "text-red-600" : "text-ink-soft"}`}>{m.status === "CANCELED" ? "—" : formatDate(m.nextChargeDate, "dd/MM/yyyy")}</td>
                  <td className="px-4 py-2.5"><MembershipBadge status={m.status} /></td>
                  <td className="px-4 py-2.5">
                    {m.status !== "CANCELED" && (
                      <div className="flex items-center justify-end gap-1">
                        {m.status === "PAST_DUE" && (
                          <a href={whatsappLink(m.clientTelefone, `Oi, ${firstName(m.clientName)}! A mensalidade do plano ${m.planName} (${formatCurrency(m.price)}) venceu em ${formatDate(m.nextChargeDate, "dd/MM")}. Consegue me enviar o pagamento para continuar usando o plano?`)}
                            target="_blank" rel="noreferrer" className="rounded p-1.5 text-ink-muted hover:bg-ink/5 hover:text-ink" title="Cobrar pelo WhatsApp" aria-label="Cobrar pelo WhatsApp">
                            <MessageCircle size={15} />
                          </a>
                        )}
                        <Button size="sm" variant="secondary" onClick={() => setPaying(m)}>Registrar pagamento</Button>
                        <RowMenu items={[{ label: "Cancelar assinatura", onClick: () => setCanceling(m), danger: true }]} />
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <PlanModal state={planModal} onClose={() => setPlanModal({ open: false, plan: null })} onSaved={load} />
      <SubscribeModal open={subscribeOpen} plans={plans.filter((p) => p.active)} onClose={() => setSubscribeOpen(false)} onSaved={load} />
      <PaymentModal membership={paying} onClose={() => setPaying(null)} onSaved={load} />
      <ConfirmDialog open={!!canceling} onClose={() => setCanceling(null)} title="Cancelar assinatura?" confirmLabel="Cancelar assinatura" destructive
        description={`${canceling?.clientName} deixa de ter os benefícios do ${canceling?.planName}.`}
        onConfirm={async () => {
          if (!canceling) return;
          try { await api.memberships.cancel(canceling.id); notify("success", "Assinatura cancelada"); load(); }
          catch (e) { notify("error", e instanceof ApiError ? e.message : "Não foi possível cancelar"); }
        }} />
      <ConfirmDialog open={!!removingPlan} onClose={() => setRemovingPlan(null)} title="Excluir plano?" confirmLabel="Excluir" destructive
        description="Se o plano já tiver assinantes, ele será apenas desativado para novas assinaturas."
        onConfirm={async () => {
          if (!removingPlan) return;
          try { await api.memberships.removePlan(removingPlan.id); notify("success", "Plano removido"); load(); }
          catch (e) { notify("error", e instanceof ApiError ? e.message : "Não foi possível excluir"); }
        }} />
    </div>
  );
}

function PlanModal({ state, onClose, onSaved }: { state: { open: boolean; plan: MembershipPlan | null }; onClose: () => void; onSaved: () => void }) {
  const { notify } = useToast();
  const [services, setServices] = useState<ServiceResponse[]>([]);
  const [form, setForm] = useState({ name: "", description: "", price: "", unlimited: true, credits: "4", serviceIds: [] as number[], active: true });
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!state.open) return;
    setError(null);
    api.services.list().then(setServices).catch(() => undefined);
    const p = state.plan;
    setForm({
      name: p?.name ?? "",
      description: p?.description ?? "",
      price: p ? String(p.price).replace(".", ",") : "",
      unlimited: p ? p.monthlyCredits == null : true,
      credits: p?.monthlyCredits ? String(p.monthlyCredits) : "4",
      serviceIds: p?.services.map((s) => s.id) ?? [],
      active: p?.active ?? true,
    });
  }, [state]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const body = {
        name: form.name.trim(),
        description: form.description.trim() || undefined,
        price: Number(form.price.replace(/\./g, "").replace(",", ".")),
        monthlyCredits: form.unlimited ? null : Number(form.credits),
        serviceIds: form.serviceIds,
        active: form.active,
      };
      if (state.plan) await api.memberships.updatePlan(state.plan.id, body);
      else await api.memberships.createPlan(body);
      notify("success", state.plan ? "Plano atualizado" : "Plano criado");
      onSaved();
      onClose();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Não foi possível salvar");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal open={state.open} onClose={onClose} title={state.plan ? "Editar plano" : "Novo plano"} width="lg">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-[1fr_160px]">
          <Input label="Nome do plano" required placeholder="Ex.: Corte ilimitado" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} autoFocus />
          <Input label="Preço mensal" required prefix="R$" inputMode="decimal" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value.replace(/[^\d,]/g, "") })} />
        </div>
        <MultiChoice label="Serviços incluídos" required options={services.map((s) => ({ value: s.id, label: s.name, meta: formatCurrency(s.price) }))}
          values={form.serviceIds} onChange={(v) => setForm({ ...form, serviceIds: v })} />
        <div className="rounded border border-line p-3">
          <Switch checked={form.unlimited} onChange={(v) => setForm({ ...form, unlimited: v })} label="Uso ilimitado" description="Sem limite de atendimentos por mês." />
          {!form.unlimited && (
            <div className="mt-3 max-w-[180px]">
              <Input label="Usos por mês" type="number" min={1} value={form.credits} onChange={(e) => setForm({ ...form, credits: e.target.value })} />
            </div>
          )}
        </div>
        <Textarea label="Descrição" placeholder="Benefícios e regras do plano" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
        {state.plan && <Switch checked={form.active} onChange={(v) => setForm({ ...form, active: v })} label="Plano ativo" description="Desative para parar de vender sem afetar quem já assina." />}
        {error && <p className="rounded border border-red-200 bg-red-50 px-3 py-2 text-[13px] text-red-700">{error}</p>}
        <div className="flex justify-end gap-2">
          <Button type="button" variant="ghost" onClick={onClose}>Cancelar</Button>
          <Button type="submit" loading={saving}>Salvar plano</Button>
        </div>
      </form>
    </Modal>
  );
}

function SubscribeModal({ open, plans, onClose, onSaved }: { open: boolean; plans: MembershipPlan[]; onClose: () => void; onSaved: () => void }) {
  const { notify } = useToast();
  const [clients, setClients] = useState<ClientResponse[]>([]);
  const [clientId, setClientId] = useState<number | null>(null);
  const [planId, setPlanId] = useState<number | null>(null);
  const [paidNow, setPaidNow] = useState(true);
  const [method, setMethod] = useState<PaymentMethod>("PIX");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setClientId(null);
    setPlanId(plans[0]?.id ?? null);
    setPaidNow(true);
    api.clients.search().then(setClients).catch(() => undefined);
  }, [open, plans]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!clientId || !planId) return setError("Escolha o cliente e o plano");
    setSaving(true);
    try {
      await api.memberships.subscribe({ clientId, planId, paidNow, paymentMethod: paidNow ? method : undefined });
      notify("success", "Assinatura criada");
      onSaved();
      onClose();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Não foi possível assinar");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal open={open} onClose={onClose} title="Novo assinante">
      <form onSubmit={handleSubmit} className="space-y-4">
        <Combobox label="Cliente" required options={clients.filter((c) => !c.membershipStatus || c.membershipStatus === "CANCELED").map((c) => ({ value: c.id, label: c.name, meta: formatPhone(c.telefone) }))}
          value={clientId} onChange={setClientId} placeholder="Buscar cliente" emptyMessage="Nenhum cliente disponível." />
        <div className="grid gap-2">
          {plans.map((p) => (
            <button type="button" key={p.id} onClick={() => setPlanId(p.id)}
              className={`flex items-center justify-between rounded border px-3 py-2.5 text-left transition-colors ${planId === p.id ? "border-ink bg-surface" : "border-line-strong hover:bg-surface"}`}>
              <span>
                <span className="block text-[13px] font-medium">{p.name}</span>
                <span className="text-xs text-ink-muted">{p.monthlyCredits ? `${p.monthlyCredits} por mês` : "Ilimitado"}</span>
              </span>
              <span className="text-[13px] font-medium num">{formatCurrency(p.price)}</span>
            </button>
          ))}
        </div>
        <div className="rounded border border-line p-3">
          <Switch checked={paidNow} onChange={setPaidNow} label="Já recebi o primeiro mês" description="O próximo vencimento fica para daqui a 1 mês." />
          {paidNow && (
            <div className="mt-3">
              <Select value={method} onChange={(e) => setMethod(e.target.value as PaymentMethod)}>
                {(Object.keys(PAYMENT_LABELS) as PaymentMethod[]).map((k) => <option key={k} value={k}>{PAYMENT_LABELS[k]}</option>)}
              </Select>
            </div>
          )}
        </div>
        {error && <p className="rounded border border-red-200 bg-red-50 px-3 py-2 text-[13px] text-red-700">{error}</p>}
        <div className="flex justify-end gap-2">
          <Button type="button" variant="ghost" onClick={onClose}>Cancelar</Button>
          <Button type="submit" loading={saving}>Confirmar assinatura</Button>
        </div>
      </form>
    </Modal>
  );
}

function PaymentModal({ membership, onClose, onSaved }: { membership: Membership | null; onClose: () => void; onSaved: () => void }) {
  const { notify } = useToast();
  const [method, setMethod] = useState<PaymentMethod>("PIX");
  const [saving, setSaving] = useState(false);

  async function confirm() {
    if (!membership) return;
    setSaving(true);
    try {
      await api.memberships.pay(membership.id, method);
      notify("success", "Pagamento registrado e créditos renovados");
      onSaved();
      onClose();
    } catch (e) {
      notify("error", e instanceof ApiError ? e.message : "Não foi possível registrar");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal open={!!membership} onClose={onClose} title="Registrar pagamento" description={membership ? `${membership.clientName} · ${membership.planName}` : undefined} width="sm">
      {membership && (
        <div className="space-y-4">
          <div className="flex items-baseline justify-between rounded border border-line px-3 py-2.5">
            <span className="text-[13px] text-ink-soft">Valor</span>
            <span className="text-base font-semibold num">{formatCurrency(membership.price)}</span>
          </div>
          <p className="text-[13px] text-ink-soft">Os créditos do mês são renovados e o próximo vencimento avança um mês.</p>
          <div className="grid grid-cols-2 gap-2">
            {(Object.keys(PAYMENT_LABELS) as PaymentMethod[]).map((k) => (
              <button key={k} type="button" onClick={() => setMethod(k)}
                className={`rounded border py-2 text-[13px] font-medium transition-colors ${method === k ? "border-ink bg-surface text-ink" : "border-line-strong text-ink-soft hover:bg-surface"}`}>
                {PAYMENT_LABELS[k]}
              </button>
            ))}
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={onClose}>Cancelar</Button>
            <Button onClick={confirm} loading={saving}>Confirmar</Button>
          </div>
        </div>
      )}
    </Modal>
  );
}
