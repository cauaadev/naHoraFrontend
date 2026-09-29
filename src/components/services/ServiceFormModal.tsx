import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { api, ApiError } from "../../lib/api";
import { useToast } from "../../lib/toast";
import { formatDuration } from "../../lib/format";
import type { ServiceResponse } from "../../lib/types";
import { Modal } from "../ui/Modal";
import { Input, Select, Textarea } from "../ui/Field";
import { Button } from "../ui/Button";
import { Switch } from "../ui/Switch";

interface Props {
  open: boolean;
  onClose: () => void;
  onSaved: () => void;
  initial?: ServiceResponse | null;
}

const DURATIONS = [10, 15, 20, 30, 40, 45, 50, 60, 75, 90, 105, 120, 150, 180, 240, 300];

export function ServiceFormModal({ open, onClose, onSaved, initial }: Props) {
  const { notify } = useToast();
  const [form, setForm] = useState({ name: "", price: "", durationMinutes: 30, description: "", active: true });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setErrors({});
    setForm({
      name: initial?.name ?? "",
      price: initial ? String(initial.price).replace(".", ",") : "",
      durationMinutes: initial?.durationMinutes ?? 30,
      description: initial?.description ?? "",
      active: initial?.active ?? true,
    });
  }, [open, initial]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const price = Number(form.price.replace(/\./g, "").replace(",", "."));
    if (Number.isNaN(price) || price < 0) return setErrors({ price: "Preço inválido" });
    setSaving(true);
    try {
      const body = { name: form.name.trim(), price, durationMinutes: form.durationMinutes, description: form.description.trim() || undefined, active: form.active };
      if (initial) await api.services.update(initial.id, body);
      else await api.services.create(body);
      notify("success", initial ? "Serviço atualizado" : "Serviço criado");
      onSaved();
      onClose();
    } catch (err) {
      if (err instanceof ApiError) setErrors(err.fieldErrors ?? { form: err.message });
    } finally {
      setSaving(false);
    }
  }

  const durations = DURATIONS.includes(form.durationMinutes) ? DURATIONS : [...DURATIONS, form.durationMinutes].sort((a, b) => a - b);

  return (
    <Modal open={open} onClose={onClose} title={initial ? "Editar serviço" : "Novo serviço"}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input label="Nome do serviço" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} error={errors.name} autoFocus />
        <div className="grid grid-cols-2 gap-3">
          <Input label="Preço" required prefix="R$" inputMode="decimal" placeholder="0,00" value={form.price}
            onChange={(e) => setForm({ ...form, price: e.target.value.replace(/[^\d,]/g, "") })} error={errors.price} />
          <Select label="Duração" value={form.durationMinutes} onChange={(e) => setForm({ ...form, durationMinutes: Number(e.target.value) })}>
            {durations.map((d) => <option key={d} value={d}>{formatDuration(d)}</option>)}
          </Select>
        </div>
        <Textarea label="Descrição" placeholder="Aparece na sua página de agendamento" value={form.description}
          onChange={(e) => setForm({ ...form, description: e.target.value })} error={errors.description} />
        <Switch checked={form.active} onChange={(v) => setForm({ ...form, active: v })} label="Disponível para agendamento online"
          description="Desative para esconder da página pública sem apagar o histórico." />
        {errors.form && <p className="rounded border border-red-200 bg-red-50 px-3 py-2 text-[13px] text-red-700">{errors.form}</p>}
        <div className="flex justify-end gap-2 pt-1">
          <Button type="button" variant="ghost" onClick={onClose}>Cancelar</Button>
          <Button type="submit" loading={saving}>Salvar</Button>
        </div>
      </form>
    </Modal>
  );
}
