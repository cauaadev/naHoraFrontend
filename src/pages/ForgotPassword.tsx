import { useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api, ApiError } from "../lib/api";
import { useToast } from "../lib/toast";
import { AuthLayout } from "../components/layout/AuthLayout";
import { Input } from "../components/ui/Field";
import { Button } from "../components/ui/Button";

export default function ForgotPassword() {
  const navigate = useNavigate();
  const { notify } = useToast();
  const [step, setStep] = useState<"email" | "code">("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function requestCode(e?: FormEvent) {
    e?.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await api.auth.forgotPassword(email.trim());
      setStep("code");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Não foi possível enviar o código");
    } finally {
      setLoading(false);
    }
  }

  async function reset(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (password.length < 8) return setError("A nova senha precisa ter pelo menos 8 caracteres");
    setLoading(true);
    try {
      await api.auth.resetPassword(email.trim(), code, password);
      notify("success", "Senha alterada. Entre com a nova senha.");
      navigate("/entrar", { replace: true });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Não foi possível alterar a senha");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout footer={<Link to="/entrar" className="underline underline-offset-2">Voltar para o login</Link>}>
      <h1 className="text-lg font-semibold">Recuperar senha</h1>
      {step === "email" ? (
        <>
          <p className="mt-1 text-[13px] text-ink-soft">Informe o e-mail da sua conta. Enviaremos um código para criar uma nova senha.</p>
          <form onSubmit={requestCode} className="mt-6 space-y-4">
            <Input label="E-mail" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoFocus />
            {error && <p className="rounded border border-red-200 bg-red-50 px-3 py-2 text-[13px] text-red-700">{error}</p>}
            <Button type="submit" size="lg" loading={loading} className="w-full">Enviar código</Button>
          </form>
        </>
      ) : (
        <>
          <p className="mt-1 text-[13px] text-ink-soft">
            Se existir uma conta com <span className="text-ink">{email}</span>, você vai receber um código em instantes. Confira também a caixa de spam.
          </p>
          <form onSubmit={reset} className="mt-6 space-y-4">
            <Input label="Código" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} className="num tracking-[0.3em]" autoFocus />
            <Input label="Nova senha" type="password" autoComplete="new-password" hint="mínimo 8 caracteres" value={password} onChange={(e) => setPassword(e.target.value)} />
            {error && <p className="rounded border border-red-200 bg-red-50 px-3 py-2 text-[13px] text-red-700">{error}</p>}
            <Button type="submit" size="lg" loading={loading} disabled={code.length !== 6} className="w-full">Salvar nova senha</Button>
            <button type="button" onClick={() => requestCode()} className="w-full text-[13px] text-ink-soft hover:text-ink">Reenviar código</button>
          </form>
        </>
      )}
    </AuthLayout>
  );
}
