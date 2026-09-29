import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { api, ApiError } from "../../lib/api";
import { useToast } from "../../lib/toast";
import { formatPhone, onlyDigits } from "../../lib/format";
import type { StaffInput } from "../../lib/types";
import { Modal } from "../ui/Modal";
import { Input, Select } from "../ui/Field";
import { Button } from "../ui/Button";
import { Switch } from "../ui/Switch";

interface Props {
  open: boolean;
  onClose: () => void;
  onSaved: () => void;
}

export function StaffFormModal({ open, onClose, onSaved }: Props) {
  const { notify } = useToast();
  const [form, setForm] = useState<StaffInput>(empty());
  const [commission, setCommission] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setForm(empty());
    setCommission("");
    setErrors({});
  }, [open]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setErrors({});
    try {
      await api.team.create({ ...form, telefone: onlyDigits(form.telefone), commissionPercent: commission ? Number(commission.replace(",", ".")) : null });
      notify("success", `${form.name} foi adicionado(a) à equipe`);
      onSaved();
      onClose();
    } catch (err) {
      if (err instanceof ApiError) setErrors(err.fieldErrors ?? { form: err.message });
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal open={open} onClose={onClose} title="Adicionar à equipe" description="A pessoa vai entrar com o e-mail e a senha que você definir.">
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input label="Nome" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} error={errors.name} autoFocus />
        <div className="grid gap-3 sm:grid-cols-2">
          <Input label="E-mail" type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} error={errors.email} />
          <Input label="WhatsApp" required inputMode="tel" value={formatPhone(form.telefone)} onChange={(e) => setForm({ ...form, telefone: onlyDigits(e.target.value) })} error={errors.telefone} />
        </div>
        <Input label="Senha de acesso" type="password" required hint="mín. 8 caracteres" value={form.password ?? ""}
          onChange={(e) => setForm({ ...form, password: e.target.value })} error={errors.password} />
        <div className="grid gap-3 sm:grid-cols-2">
          <Select label="Permissão" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as StaffInput["role"] })}>
            <option value="PROFESSIONAL">Profissional</option>
            <option value="OWNER">Dono(a) / gerente</option>
          </Select>
          <Input label="Comissão" inputMode="decimal" placeholder="Ex.: 40" hint="%" value={commission}
            onChange={(e) => setCommission(e.target.value.replace(/[^\d,]/g, ""))} error={errors.commissionPercent} />
        </div>
        <Switch checked={form.bookable} onChange={(v) => setForm({ ...form, bookable: v })} label="Atende clientes"
          description="Aparece na agenda e na página de agendamento online." />
        {errors.form && <p className="rounded border border-red-200 bg-red-50 px-3 py-2 text-[13px] text-red-700">{errors.form}</p>}
        {errors.validStaffRole && <p className="text-[13px] text-red-600">{errors.validStaffRole}</p>}
        <div className="flex justify-end gap-2 pt-1">
          <Button type="button" variant="ghost" onClick={onClose}>Cancelar</Button>
          <Button type="submit" loading={saving}>Adicionar</Button>
        </div>
      </form>
    </Modal>
  );
}

function empty(): StaffInput {
  return { name: "", telefone: "", email: "", password: "", role: "PROFESSIONAL", bookable: true, commissionPercent: null };
}

