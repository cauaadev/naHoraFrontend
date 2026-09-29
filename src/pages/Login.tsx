import { useState } from "react";
import type { FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../lib/auth";
import { ApiError } from "../lib/api";
import { AuthLayout } from "../components/layout/AuthLayout";
import { Input } from "../components/ui/Field";
import { Button } from "../components/ui/Button";

export default function Login() {
  const { login, verifyMfa } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ login: "", password: "" });
  const [mfaToken, setMfaToken] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const from = (location.state as { from?: { pathname: string } } | null)?.from?.pathname;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      if (mfaToken) {
        await verifyMfa(mfaToken, code);
        if (from) navigate(from, { replace: true });
        return;
      }
      const challenge = await login(form.login.trim(), form.password);
      if (challenge) {
        setMfaToken(challenge.mfaToken);
        return;
      }
      if (from) navigate(from, { replace: true });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Não foi possível entrar. Tente novamente.");
      if (mfaToken && err instanceof ApiError && err.message.includes("expirada")) setMfaToken(null);
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout footer={!mfaToken && <>Ainda não tem conta? <Link to="/criar-conta" className="font-medium text-ink underline underline-offset-2">Criar conta grátis</Link></>}>
      {mfaToken ? (
        <>
          <h1 className="text-lg font-semibold">Verificação em duas etapas</h1>
          <p className="mt-1 text-[13px] text-ink-soft">Digite o código de 6 dígitos do seu aplicativo autenticador.</p>
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <Input label="Código" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} className="text-center text-lg tracking-[0.4em] num" autoFocus />
            {error && <p className="rounded border border-red-200 bg-red-50 px-3 py-2 text-[13px] text-red-700">{error}</p>}
            <Button type="submit" size="lg" loading={loading} disabled={code.length !== 6} className="w-full">Verificar</Button>
            <button type="button" onClick={() => { setMfaToken(null); setCode(""); setError(null); }} className="w-full text-[13px] text-ink-soft hover:text-ink">
              Voltar
            </button>
          </form>
        </>
      ) : (
        <>
          <h1 className="text-lg font-semibold">Entrar</h1>
          <p className="mt-1 text-[13px] text-ink-soft">Acesse a agenda do seu negócio.</p>
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <Input label="E-mail ou telefone" autoComplete="username" value={form.login} onChange={(e) => setForm({ ...form, login: e.target.value })} required autoFocus />
            <Input label="Senha" type="password" autoComplete="current-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required />
            <div className="-mt-2 text-right">
              <Link to="/recuperar-senha" className="text-xs text-ink-soft hover:text-ink">Esqueci minha senha</Link>
            </div>
            {error && <p className="rounded border border-red-200 bg-red-50 px-3 py-2 text-[13px] text-red-700">{error}</p>}
            <Button type="submit" size="lg" loading={loading} className="w-full">Entrar</Button>
          </form>
        </>
      )}
    </AuthLayout>
  );
}
