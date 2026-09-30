import { useState } from "react";
import type { FormEvent } from "react";
import { api, ApiError } from "../../lib/api";
import { useAuth } from "../../lib/auth";
import { useToast } from "../../lib/toast";
import { inputStyles } from "../ui/Field";
import { Button } from "../ui/Button";

export function EmailVerifyBanner() {
  const { user, refresh } = useAuth();
  const { notify } = useToast();
  const [open, setOpen] = useState(false);
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);

  if (!user || user.emailVerified || !user.email || user.email.endsWith("@conta.local")) return null;

  async function verify(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      await api.auth.verifyEmail(code);
      await refresh();
      notify("success", "E-mail confirmado");
    } catch (err) {
      notify("error", err instanceof ApiError ? err.message : "Código inválido");
    } finally {
      setLoading(false);
    }
  }

  async function resend() {
    try {
      await api.auth.resendVerification();
      notify("success", "Enviamos um novo código");
      setOpen(true);
    } catch (err) {
      notify("error", err instanceof ApiError ? err.message : "Não foi possível reenviar");
    }
  }

  return (
    <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-2 border-b border-line bg-surface px-4 py-2 text-[13px] text-ink-soft">
      <span>Confirme seu e-mail <span className="text-ink">{user.email}</span> com o código que enviamos.</span>
      {open ? (
        <form onSubmit={verify} className="flex items-center gap-2">
          <input aria-label="Código de confirmação" autoComplete="one-time-code" value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} maxLength={6} inputMode="numeric" placeholder="000000"
            className={`${inputStyles} h-8 w-28 text-center num tracking-widest`} autoFocus />
          <Button size="sm" type="submit" loading={loading} disabled={code.length !== 6}>Confirmar</Button>
          <button type="button" onClick={resend} className="text-ink underline underline-offset-2">Reenviar</button>
        </form>
      ) : (
        <button onClick={() => setOpen(true)} className="font-medium text-ink underline underline-offset-2">Digitar código</button>
      )}
    </div>
  );
}
