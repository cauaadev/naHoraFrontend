import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { api, ApiError } from "../lib/api";
import { useAuth } from "../lib/auth";
import { useToast } from "../lib/toast";
import { PageHeader } from "../components/ui/PageHeader";
import { Button } from "../components/ui/Button";
import { Input } from "../components/ui/Field";
import { Pill } from "../components/ui/Badge";

export default function AdminSecurity({ required }: { required?: boolean }) {
  const { user, refresh } = useAuth();
  const { notify } = useToast();
  const [setup, setSetup] = useState<{ secret: string; otpauthUri: string } | null>(null);
  const [qr, setQr] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!setup) return;
    QRCode.toDataURL(setup.otpauthUri, { margin: 1, width: 200 }).then(setQr).catch(() => setQr(null));
  }, [setup]);

  async function start() {
    setLoading(true);
    try {
      setSetup(await api.auth.mfaSetup());
    } catch (e) {
      notify("error", e instanceof ApiError ? e.message : "Não foi possível iniciar a configuração");
    } finally {
      setLoading(false);
    }
  }

  async function enable() {
    setLoading(true);
    try {
      await api.auth.mfaEnable(code);
      notify("success", "Verificação em duas etapas ativada");
      setSetup(null);
      setCode("");
      await refresh();
    } catch (e) {
      notify("error", e instanceof ApiError ? e.message : "Código inválido");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <PageHeader title="Segurança" description={required ? "Para acessar o painel administrativo, ative a verificação em duas etapas." : "Proteção da sua conta de administrador."} />
      <div className="panel max-w-xl p-6">
        <div className="flex items-center justify-between">
          <p className="text-sm font-medium">Verificação em duas etapas (TOTP)</p>
          {user?.totpEnabled ? <Pill tone="green">Ativa</Pill> : <Pill tone="amber">Inativa</Pill>}
        </div>
        <p className="mt-1 text-[13px] text-ink-soft">
          Use um aplicativo autenticador, como Google Authenticator, Microsoft Authenticator ou 1Password, para gerar um código a cada login.
        </p>

        {user?.totpEnabled ? (
          <p className="mt-4 text-[13px] text-ink-soft">A verificação é obrigatória para o administrador da plataforma e não pode ser desativada.</p>
        ) : !setup ? (
          <Button className="mt-5" onClick={start} loading={loading}>Configurar agora</Button>
        ) : (
          <div className="mt-5 space-y-5">
            <ol className="list-decimal space-y-1 pl-5 text-[13px] text-ink-soft">
              <li>Abra o aplicativo autenticador e escaneie o QR Code.</li>
              <li>Se preferir, digite a chave manualmente.</li>
              <li>Informe o código de 6 dígitos gerado pelo aplicativo.</li>
            </ol>
            <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
              {qr ? <img src={qr} alt="QR Code para configurar o autenticador" className="h-[200px] w-[200px] rounded border border-line" /> : <div className="h-[200px] w-[200px] rounded border border-line bg-surface" />}
              <div className="min-w-0">
                <p className="text-xs text-ink-muted">Chave</p>
                <p className="break-all font-mono text-[13px]">{setup.secret}</p>
              </div>
            </div>
            <div className="flex items-end gap-2">
              <div className="w-40">
                <Input label="Código" inputMode="numeric" maxLength={6} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} className="num tracking-widest" />
              </div>
              <Button onClick={enable} loading={loading} disabled={code.length !== 6}>Ativar</Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
