import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { api, ApiError } from "../../lib/api";
import { useToast } from "../../lib/toast";
import { formatPhone, onlyDigits } from "../../lib/format";
import type { ClientResponse } from "../../lib/types";
import { Modal } from "../ui/Modal";
import { Input, Textarea } from "../ui/Field";
import { Button } from "../ui/Button";

interface Props {
  open: boolean;
  onClose: () => void;
  onSaved: (client: ClientResponse) => void;
  initial?: ClientResponse | null;
}

export function ClientFormModal({ open, onClose, onSaved, initial }: Props) {
  const { notify } = useToast();
  const [form, setForm] = useState({ name: "", telefone: "", notes: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setErrors({});
    setForm({ name: initial?.name ?? "", telefone: initial?.telefone ?? "", notes: initial?.notes ?? "" });
  }, [open, initial]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setErrors({});
    try {
      const body = { name: form.name.trim(), telefone: onlyDigits(form.telefone), notes: form.notes.trim() || undefined };
      const saved = initial ? await api.clients.update(initial.id, body) : await api.clients.create(body);
      notify("success", initial ? "Cliente atualizado" : "Cliente cadastrado");
      onSaved(saved);
      onClose();
    } catch (err) {
      if (err instanceof ApiError) setErrors(err.fieldErrors ?? { form: err.message });
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal open={open} onClose={onClose} title={initial ? "Editar cliente" : "Novo cliente"}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input label="Nome" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} error={errors.name} autoFocus />
        <Input label="WhatsApp" required inputMode="tel" placeholder="(11) 91234-5678" value={formatPhone(form.telefone)}
          onChange={(e) => setForm({ ...form, telefone: onlyDigits(e.target.value) })} error={errors.telefone} />
        <Textarea label="Anotações" placeholder="Preferências, alergias, observações..." value={form.notes}
          onChange={(e) => setForm({ ...form, notes: e.target.value })} error={errors.notes} />
        {errors.form && <p className="rounded border border-red-200 bg-red-50 px-3 py-2 text-[13px] text-red-700">{errors.form}</p>}
        <div className="flex justify-end gap-2">
          <Button type="button" variant="ghost" onClick={onClose}>Cancelar</Button>
          <Button type="submit" loading={saving}>Salvar</Button>
        </div>
      </form>
    </Modal>
  );
}
