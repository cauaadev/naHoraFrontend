import { useEffect, useState } from "react";
import { Check, Copy } from "lucide-react";
import { api, ApiError, API_BASE_URL } from "../lib/api";
import { useToast } from "../lib/toast";
import type { AdminSettings as Settings } from "../lib/types";
import { PageHeader } from "../components/ui/PageHeader";
import { Button } from "../components/ui/Button";
import { Input, Textarea, inputStyles } from "../components/ui/Field";
import { Switch } from "../components/ui/Switch";
import { Pill } from "../components/ui/Badge";
import { Skeleton } from "../components/ui/Spinner";
import { SettingsSection } from "../components/ui/SettingsSection";

type Group = "ai" | "whatsapp" | "asaas";

const INTEGRATIONS: { key: string; label: string; help: string; group: Group }[] = [
  { key: "asaas.api-key", label: "Chave de API do Asaas", help: "Em Integrações > Chave de API no painel do Asaas. Use a chave do sandbox para testes.", group: "asaas" },
  { key: "asaas.webhook-token", label: "Token do webhook", help: "Texto livre. Informe o mesmo valor no campo 'Token de autenticação' ao criar o webhook no Asaas.", group: "asaas" },
  { key: "groq.api-key", label: "Groq API key", help: "Provedor principal. Chave gratuita em console.groq.com.", group: "ai" },
  { key: "huggingface.token", label: "Hugging Face token", help: "Usado se o Groq falhar. Token gratuito em huggingface.co/settings/tokens.", group: "ai" },
  { key: "whatsapp.access-token", label: "Token de acesso", help: "Token permanente do usuário do sistema no Meta Business.", group: "whatsapp" },
  { key: "whatsapp.phone-number-id", label: "ID do número de telefone", help: "Em WhatsApp > Configuração da API, no painel da Meta.", group: "whatsapp" },
  { key: "whatsapp.app-secret", label: "Chave secreta do app", help: "Usada para validar a assinatura das mensagens recebidas.", group: "whatsapp" },
  { key: "whatsapp.verify-token", label: "Token de verificação", help: "Texto livre. Use o mesmo valor ao cadastrar o webhook na Meta.", group: "whatsapp" },
];

export default function AdminSettings() {
  const { notify } = useToast();
  const [settings, setSettings] = useState<Settings | null>(null);
  const [maintenance, setMaintenance] = useState({ enabled: false, message: "" });
  const [values, setValues] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [asaasEnvironment, setAsaasEnvironment] = useState<"sandbox" | "production">("sandbox");

  useEffect(() => {
    api.admin.settings().then((s) => {
      setSettings(s);
      setMaintenance({ enabled: s.maintenanceMode, message: s.maintenanceMessage });
      setAsaasEnvironment(s.asaasEnvironment);
    }).catch(() => notify("error", "Não foi possível carregar as configurações"));
  }, [notify]);

  if (!settings) return <Skeleton className="h-96 w-full" />;

  const apiOrigin = API_BASE_URL.startsWith("http") ? API_BASE_URL : window.location.origin + API_BASE_URL;
  const webhookUrl = `${apiOrigin}/v1/whatsapp/webhook`;
  const asaasWebhookUrl = `${apiOrigin}/v1/asaas/webhook`;

  async function save(section: string, body: Parameters<typeof api.admin.updateSettings>[0]) {
    setSaving(section);
    try {
      setSettings(await api.admin.updateSettings(body));
      setValues({});
      notify("success", "Configurações salvas");
    } catch (e) {
      notify("error", e instanceof ApiError ? e.message : "Não foi possível salvar");
    } finally {
      setSaving(null);
    }
  }

  function integrationFields(group: Group) {
    return INTEGRATIONS.filter((i) => i.group === group).map((i) => (
      <div key={i.key}>
        <Input
          label={i.label}
          type="password"
          autoComplete="off"
          placeholder={settings?.integrations[i.key] ?? "Não configurado"}
          value={values[i.key] ?? ""}
          onChange={(e) => setValues({ ...values, [i.key]: e.target.value })}
        />
        <p className="mt-1 text-xs text-ink-muted">{i.help}</p>
      </div>
    ));
  }

  function changedIn(group: Group) {
    return Object.fromEntries(Object.entries(values).filter(([k, v]) => v && INTEGRATIONS.find((i) => i.key === k)?.group === group));
  }

  return (
    <div>
      <PageHeader title="Configurações da plataforma" />

      <SettingsSection title="Modo de manutenção" description="Bloqueia o acesso ao sistema para todos os negócios. O painel administrativo continua disponível."
        footer={<Button loading={saving === "maintenance"} onClick={() => save("maintenance", { maintenanceMode: maintenance.enabled, maintenanceMessage: maintenance.message })}>Salvar</Button>}>
        <Switch checked={maintenance.enabled} onChange={(v) => setMaintenance({ ...maintenance, enabled: v })} label="Ativar manutenção"
          description={settings.maintenanceMode ? "A manutenção está ativa agora." : "O sistema está funcionando normalmente."} />
        <Textarea label="Mensagem exibida" value={maintenance.message} onChange={(e) => setMaintenance({ ...maintenance, message: e.target.value })} />
      </SettingsSection>

      <SettingsSection title="Inteligência artificial" description="Provedores usados nas respostas automáticas, em ordem de prioridade. Se um falhar, o próximo é usado."
        footer={<Button loading={saving === "ai"} disabled={Object.keys(changedIn("ai")).length === 0} onClick={() => save("ai", { integrations: changedIn("ai") })}>Salvar chaves</Button>}>
        <div className="flex flex-wrap items-center gap-1.5 text-[13px]">
          <span className="text-ink-muted">Ordem atual:</span>
          {settings.aiProviders.map((p, i) => <Pill key={p} dot={false}>{i + 1}. {p}</Pill>)}
        </div>
        {integrationFields("ai")}
        <p className="text-xs text-ink-muted">Sem chaves configuradas, o sistema usa o Pollinations, que é gratuito e sem cadastro, porém instável.</p>
      </SettingsSection>

      <SettingsSection title="Cobrança (Asaas)" description="Assinaturas dos negócios. Os pagamentos confirmados ativam o plano automaticamente pelo webhook."
        footer={<Button loading={saving === "asaas"} onClick={() => save("asaas", { integrations: changedIn("asaas"), asaasEnvironment })}>Salvar</Button>}>
        <div>
          <p className="mb-1.5 text-[13px] font-medium">Ambiente</p>
          <div className="flex gap-2">
            {(["sandbox", "production"] as const).map((env) => (
              <button key={env} type="button" onClick={() => setAsaasEnvironment(env)}
                className={`rounded border px-3 py-1.5 text-[13px] font-medium ${asaasEnvironment === env ? "border-ink bg-surface text-ink" : "border-line-strong text-ink-soft"}`}>
                {env === "sandbox" ? "Sandbox (testes)" : "Produção"}
              </button>
            ))}
          </div>
        </div>
        <div>
          <p className="mb-1.5 text-[13px] font-medium">URL do webhook</p>
          <input readOnly aria-label="URL do webhook do Asaas" value={asaasWebhookUrl} className={`${inputStyles} bg-surface font-mono text-xs`} />
          <p className="mt-1 text-xs text-ink-muted">Cadastre em Integrações &gt; Webhooks no Asaas, com os eventos de Cobranças e de Assinaturas.</p>
        </div>
        {integrationFields("asaas")}
      </SettingsSection>

      <SettingsSection title="WhatsApp Cloud API" description="Credenciais do número oficial do WhatsApp Business. Os valores ficam criptografados no banco."
        footer={<Button loading={saving === "whatsapp"} disabled={Object.keys(changedIn("whatsapp")).length === 0} onClick={() => save("whatsapp", { integrations: changedIn("whatsapp") })}>Salvar credenciais</Button>}>
        <div>
          <p className="mb-1.5 text-[13px] font-medium">URL do webhook</p>
          <div className="flex gap-2">
            <input readOnly aria-label="URL do webhook do WhatsApp" value={webhookUrl} className={`${inputStyles} bg-surface font-mono text-xs`} />
            <Button variant="secondary" onClick={async () => { try { await navigator.clipboard.writeText(webhookUrl); setCopied(true); setTimeout(() => setCopied(false), 1500); } catch { /* */ } }}>
              {copied ? <Check size={14} /> : <Copy size={14} />}
            </Button>
          </div>
          <p className="mt-1 text-xs text-ink-muted">A Meta exige HTTPS com certificado válido. Configure um domínio antes de cadastrar o webhook.</p>
        </div>
        {integrationFields("whatsapp")}
      </SettingsSection>
    </div>
  );
}
