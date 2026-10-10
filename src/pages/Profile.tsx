import { useState } from "react";
import { api, ApiError } from "../lib/api";
import { useAuth } from "../lib/auth";
import { useToast } from "../lib/toast";
import { formatPhone, onlyDigits } from "../lib/format";
import { Input } from "../components/ui/Field";
import { Button } from "../components/ui/Button";
import { SettingsSection } from "../components/ui/SettingsSection";

export default function Profile() {
  const { user, setUser, logout } = useAuth();
  const { notify } = useToast();
  const [form, setForm] = useState({ name: user?.name ?? "", telefone: user?.telefone ?? "", email: user?.email ?? "", currentPassword: "" });
  const emailChanged = form.email.trim().toLowerCase() !== (user?.email ?? "").toLowerCase();
  const [pwd, setPwd] = useState({ current: "", next: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [savingPwd, setSavingPwd] = useState(false);

  async function saveProfile() {
    setSaving(true);
    setErrors({});
    try {
      const updated = await api.team.updateMe({
        name: form.name.trim(),
        telefone: onlyDigits(form.telefone),
        email: form.email.trim(),
        currentPassword: emailChanged ? form.currentPassword : undefined,
      });
      if (emailChanged) {
        // O e-mail é o login: o servidor encerrou as sessões e o novo endereço precisa ser confirmado
        notify("success", "E-mail alterado. Entre novamente com o novo e-mail para confirmá-lo.");
        logout();
        return;
      }
      setUser(updated);
      notify("success", "Dados atualizados");
    } catch (err) {
      if (err instanceof ApiError) setErrors(err.fieldErrors ?? { form: err.message });
    } finally {
      setSaving(false);
    }
  }

  async function savePassword() {
    if (pwd.next.length < 8) return notify("error", "A nova senha precisa ter pelo menos 8 caracteres");
    setSavingPwd(true);
    try {
      await api.team.changePassword(pwd.current, pwd.next);
      setPwd({ current: "", next: "" });
      notify("success", "Senha alterada");
    } catch (err) {
      notify("error", err instanceof ApiError ? err.message : "Não foi possível alterar a senha");
    } finally {
      setSavingPwd(false);
    }
  }

  return (
    <div>
      <SettingsSection layout="stacked" title="Seus dados" description="Usados para acessar o sistema." footer={<Button onClick={saveProfile} loading={saving} disabled={emailChanged && !form.currentPassword}>Salvar</Button>}>
        <Input label="Nome" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} error={errors.name} />
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="E-mail" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} error={errors.email} />
          <Input label="Telefone" inputMode="tel" value={formatPhone(form.telefone)} onChange={(e) => setForm({ ...form, telefone: onlyDigits(e.target.value) })} error={errors.telefone} />
        </div>
        {emailChanged && (
          <Input label="Senha atual" type="password" autoComplete="current-password" hint="Necessária para trocar o e-mail de acesso."
            value={form.currentPassword} onChange={(e) => setForm({ ...form, currentPassword: e.target.value })} error={errors.currentPassword} />
        )}
        {errors.form && <p className="text-[13px] text-red-600">{errors.form}</p>}
      </SettingsSection>
      <SettingsSection layout="stacked" title="Senha" description="Use pelo menos 8 caracteres." footer={<Button onClick={savePassword} loading={savingPwd} disabled={!pwd.current || !pwd.next}>Alterar senha</Button>}>
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="Senha atual" type="password" autoComplete="current-password" value={pwd.current} onChange={(e) => setPwd({ ...pwd, current: e.target.value })} />
          <Input label="Nova senha" type="password" autoComplete="new-password" value={pwd.next} onChange={(e) => setPwd({ ...pwd, next: e.target.value })} />
        </div>
      </SettingsSection>
    </div>
  );
}
