import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { api, ApiError } from "../../lib/api";
import { useToast } from "../../lib/toast";
import { formatPhone, onlyDigits } from "../../lib/format";
import type { StaffInput, UserResponse } from "../../lib/types";
import { Modal } from "../ui/Modal";
import { Input, Select } from "../ui/Field";
import { Button } from "../ui/Button";
import { Switch } from "../ui/Switch";

interface Props {
  member: UserResponse | null;
  onClose: () => void;
  onSaved: () => void;
}

export function UserEditModal({ member, onClose, onSaved }: Props) {
  const { notify } = useToast();
  const [form, setForm] = useState<StaffInput | null>(null);
  const [commission, setCommission] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!member) return;
    setErrors({});
    setForm({
      name: member.name,
      telefone: member.telefone,
      email: member.email ?? "",
      role: member.role === "OWNER" ? "OWNER" : "PROFESSIONAL",
      bookable: member.bookable,
      active: member.active,
      commissionPercent: member.commissionPercent,
    });
    setCommission(member.commissionPercent != null ? String(member.commissionPercent).replace(".", ",") : "");
  }, [member]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!member || !form) return;
    setSaving(true);
    setErrors({});
    try {
      await api.team.update(member.id, {
        ...form,
        telefone: onlyDigits(form.telefone),
        commissionPercent: commission ? Number(commission.replace(",", ".")) : null,
      });
      notify("success", "Dados atualizados");
      onSaved();
      onClose();
    } catch (err) {
      if (err instanceof ApiError) setErrors(err.fieldErrors ?? { form: err.message });
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal open={!!member} onClose={onClose} title="Editar membro da equipe">
      {form && (
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input label="Nome" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} error={errors.name} />
          <div className="grid gap-3 sm:grid-cols-2">
            <Input label="E-mail" type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} error={errors.email} />
            <Input label="WhatsApp" required inputMode="tel" value={formatPhone(form.telefone)} onChange={(e) => setForm({ ...form, telefone: onlyDigits(e.target.value) })} error={errors.telefone} />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Select label="Permissão" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as StaffInput["role"] })}>
              <option value="PROFESSIONAL">Profissional</option>
              <option value="OWNER">Dono(a) / gerente</option>
            </Select>
            <Input label="Comissão" inputMode="decimal" hint="%" value={commission} onChange={(e) => setCommission(e.target.value.replace(/[^\d,]/g, ""))} error={errors.commissionPercent} />
          </div>
          <Switch checked={form.bookable} onChange={(v) => setForm({ ...form, bookable: v })} label="Atende clientes" description="Aparece na agenda e no agendamento online." />
          <Switch checked={form.active ?? true} onChange={(v) => setForm({ ...form, active: v })} label="Acesso ativo" description="Desative para bloquear o login sem apagar o histórico." />
          {errors.form && <p className="rounded border border-red-200 bg-red-50 px-3 py-2 text-[13px] text-red-700">{errors.form}</p>}
          <div className="flex justify-end gap-2 pt-1">
            <Button type="button" variant="ghost" onClick={onClose}>Cancelar</Button>
            <Button type="submit" loading={saving}>Salvar</Button>
          </div>
        </form>
      )}
    </Modal>
  );
}
