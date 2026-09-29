import { useState } from "react";
import type { FormEvent } from "react";
import { api, ApiError } from "../lib/api";
import { useAuth } from "../lib/auth";
import { AuthLayout } from "../components/layout/AuthLayout";
import { Input } from "../components/ui/Field";
import { Button } from "../components/ui/Button";

export default function ForcePasswordReset() {
  const { refresh, logout } = useAuth();
  const [form, setForm] = useState({ current: "", next: "", confirm: "" });
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (form.next.length < 8) return setError("A nova senha precisa ter pelo menos 8 caracteres");
    if (form.next !== form.confirm) return setError("As senhas não conferem");
    setLoading(true);
    try {
      await api.team.changePassword(form.current, form.next);
      await refresh();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Não foi possível alterar a senha");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout footer={<button onClick={logout} className="underline underline-offset-2">Sair</button>}>
      <h1 className="text-lg font-semibold">Defina uma nova senha</h1>
      <p className="mt-1 text-[13px] text-ink-soft">Por segurança, você precisa trocar sua senha antes de continuar.</p>
      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <Input label="Senha atual" type="password" autoComplete="current-password" value={form.current} onChange={(e) => setForm({ ...form, current: e.target.value })} required />
        <Input label="Nova senha" type="password" autoComplete="new-password" hint="mínimo 8 caracteres" value={form.next} onChange={(e) => setForm({ ...form, next: e.target.value })} required />
        <Input label="Confirmar nova senha" type="password" autoComplete="new-password" value={form.confirm} onChange={(e) => setForm({ ...form, confirm: e.target.value })} required />
        {error && <p className="rounded border border-red-200 bg-red-50 px-3 py-2 text-[13px] text-red-700">{error}</p>}
        <Button type="submit" size="lg" loading={loading} className="w-full">Salvar nova senha</Button>
      </form>
    </AuthLayout>
  );
}
