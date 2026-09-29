import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { addMinutes, format, parseISO } from "date-fns";
import { UserPlus } from "lucide-react";
import { api, ApiError } from "../../lib/api";
import { useAuth } from "../../lib/auth";
import { useToast } from "../../lib/toast";
import { formatCurrency, formatDuration, formatPhone, onlyDigits } from "../../lib/format";
import type { ClientResponse, ScheduleResponse, ServiceResponse, UserResponse } from "../../lib/types";
import { Modal } from "../ui/Modal";
import { Button } from "../ui/Button";
import { Input, Select, Textarea } from "../ui/Field";
import { Combobox } from "../ui/Combobox";
import { MultiChoice } from "../ui/MultiChoice";
import { Switch } from "../ui/Switch";

export interface ScheduleDefaults {
  date?: string;
  time?: string;
  professionalId?: number;
  clientId?: number;
}

interface Props {
  open: boolean;
  onClose: () => void;
  onSaved: (appointment: ScheduleResponse) => void;
  initial?: ScheduleResponse | null;
  defaults?: ScheduleDefaults;
}

export function ScheduleFormModal({ open, onClose, onSaved, initial, defaults }: Props) {
  const { user, isOwner } = useAuth();
  const { notify } = useToast();
  const [clients, setClients] = useState<ClientResponse[]>([]);
  const [team, setTeam] = useState<UserResponse[]>([]);
  const [services, setServices] = useState<ServiceResponse[]>([]);
  const [clientId, setClientId] = useState<number | null>(null);
  const [professionalId, setProfessionalId] = useState<number | null>(null);
  const [serviceIds, setServiceIds] = useState<number[]>([]);
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [notes, setNotes] = useState("");
  const [useMembership, setUseMembership] = useState(false);
  const [quickClient, setQuickClient] = useState<{ name: string; telefone: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setQuickClient(null);
    Promise.all([api.clients.search(), api.team.list(), api.services.list()])
      .then(([c, t, s]) => {
        setClients(c);
        setTeam(t.filter((m) => m.bookable && m.active));
        setServices(s);
      })
      .catch(() => notify("error", "Não foi possível carregar os dados"));

    if (initial) {
      setClientId(initial.clientId);
      setProfessionalId(initial.professionalId);
      setServiceIds(initial.services.map((s) => s.id));
      setDate(format(parseISO(initial.startAt), "yyyy-MM-dd"));
      setTime(format(parseISO(initial.startAt), "HH:mm"));
      setNotes(initial.notes ?? "");
      setUseMembership(initial.coveredByMembership);
    } else {
      setClientId(defaults?.clientId ?? null);
      setProfessionalId(defaults?.professionalId ?? (!isOwner ? user?.id ?? null : null));
      setServiceIds([]);
      setDate(defaults?.date ?? format(new Date(), "yyyy-MM-dd"));
      setTime(defaults?.time ?? "");
      setNotes("");
      setUseMembership(false);
    }
  }, [open, initial, defaults, isOwner, user, notify]);

  useEffect(() => {
    if (!professionalId && team.length === 1) setProfessionalId(team[0].id);
  }, [team, professionalId]);

  const selectedServices = services.filter((s) => serviceIds.includes(s.id));
  const duration = selectedServices.reduce((acc, s) => acc + s.durationMinutes, 0);
  const total = selectedServices.reduce((acc, s) => acc + Number(s.price), 0);
  const client = clients.find((c) => c.id === clientId);
  const hasMembership = client?.membershipStatus === "ACTIVE";

  const endTime = useMemo(() => {
    if (!date || !time || !duration) return null;
    return format(addMinutes(parseISO(`${date}T${time}`), duration), "HH:mm");
  }, [date, time, duration]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (!clientId && !quickClient) return setError("Escolha um cliente");
    if (!professionalId) return setError("Escolha o profissional");
    if (serviceIds.length === 0) return setError("Escolha pelo menos um serviço");
    if (!date || !time) return setError("Informe data e horário");

    setSaving(true);
    try {
      let cid = clientId;
      if (!cid && quickClient) {
        const created = await api.clients.create({ name: quickClient.name.trim(), telefone: onlyDigits(quickClient.telefone) });
        cid = created.id;
      }
      const body = {
        clientId: cid!,
        professionalId,
        serviceIds,
        startAt: `${date}T${time}:00`,
        notes: notes.trim() || undefined,
        useMembership: hasMembership && useMembership,
      };
      const saved = initial ? await api.appointments.update(initial.id, body) : await api.appointments.create(body);
      notify("success", initial ? "Agendamento atualizado" : "Agendamento criado");
      onSaved(saved);
      onClose();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Não foi possível salvar");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal open={open} onClose={onClose} title={initial ? "Editar agendamento" : "Novo agendamento"} width="lg">
      <form onSubmit={handleSubmit} className="space-y-4">
        {quickClient ? (
          <div className="rounded border border-line bg-surface p-3">
            <div className="mb-2.5 flex items-center justify-between">
              <p className="text-[13px] font-medium text-ink">Novo cliente</p>
              <button type="button" className="text-xs text-ink-soft underline underline-offset-2" onClick={() => setQuickClient(null)}>
                Escolher existente
              </button>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <Input placeholder="Nome" value={quickClient.name} onChange={(e) => setQuickClient({ ...quickClient, name: e.target.value })} autoFocus />
              <Input placeholder="WhatsApp" inputMode="tel" value={formatPhone(quickClient.telefone)}
                onChange={(e) => setQuickClient({ ...quickClient, telefone: onlyDigits(e.target.value) })} />
            </div>
          </div>
        ) : (
          <Combobox
            label="Cliente"
            required
            placeholder="Buscar por nome ou telefone"
            options={clients.map((c) => ({ value: c.id, label: c.name, meta: formatPhone(c.telefone) }))}
            value={clientId}
            onChange={setClientId}
            emptyMessage="Nenhum cliente encontrado."
            footer={
              <button type="button" onClick={() => setQuickClient({ name: "", telefone: "" })}
                className="flex w-full items-center gap-2 rounded px-2.5 py-1.5 text-[13px] text-ink hover:bg-surface">
                <UserPlus size={14} /> Cadastrar novo cliente
              </button>
            }
          />
        )}

        {hasMembership && (
          <div className="rounded border border-line bg-surface p-3">
            <Switch
              checked={useMembership}
              onChange={setUseMembership}
              label={`Usar assinatura (${client?.membershipPlanName})`}
              description="O atendimento fica sem custo e consome um crédito do plano."
            />
          </div>
        )}

        <Select label="Profissional" required value={professionalId ?? ""} onChange={(e) => setProfessionalId(e.target.value ? Number(e.target.value) : null)}
          disabled={!isOwner && !initial}>
          <option value="">Escolha...</option>
          {team.map((m) => (
            <option key={m.id} value={m.id}>{m.name}</option>
          ))}
        </Select>

        <MultiChoice
          label="Serviços"
          required
          options={services.filter((s) => s.active || serviceIds.includes(s.id)).map((s) => ({
            value: s.id,
            label: s.name,
            meta: `${formatDuration(s.durationMinutes)} · ${formatCurrency(s.price)}`,
          }))}
          values={serviceIds}
          onChange={setServiceIds}
          emptyMessage="Cadastre serviços primeiro."
        />

        <div className="grid grid-cols-2 gap-3">
          <Input label="Data" type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
          <Input label="Horário" type="time" step={300} value={time} onChange={(e) => setTime(e.target.value)} required
            hint={endTime ? `até ${endTime}` : undefined} />
        </div>

        <Textarea label="Observações" placeholder="Algo importante sobre esse atendimento?" value={notes} onChange={(e) => setNotes(e.target.value)} />

        {selectedServices.length > 0 && (
          <div className="flex items-center justify-between border-t border-line pt-3 text-[13px]">
            <span className="text-ink-soft">Duração: {formatDuration(duration)}</span>
            <span className="font-medium text-ink num">{hasMembership && useMembership ? "Incluso na assinatura" : formatCurrency(total)}</span>
          </div>
        )}

        {error && <p className="rounded border border-red-200 bg-red-50 px-3 py-2 text-[13px] text-red-700">{error}</p>}

        <div className="flex justify-end gap-2 pt-1">
          <Button type="button" variant="ghost" onClick={onClose}>Cancelar</Button>
          <Button type="submit" loading={saving}>{initial ? "Salvar alterações" : "Agendar"}</Button>
        </div>
      </form>
    </Modal>
  );
}
