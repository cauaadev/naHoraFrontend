import { useEffect, useState } from "react";
import { ShieldCheck } from "lucide-react";
import { api } from "../lib/api";
import { useToast } from "../lib/toast";
import type { SecurityAlert } from "../lib/types";
import { PageHeader } from "../components/ui/PageHeader";
import { Tabs } from "../components/ui/Tabs";
import { Button } from "../components/ui/Button";
import { Pill } from "../components/ui/Badge";
import { EmptyState } from "../components/ui/EmptyState";
import { Skeleton } from "../components/ui/Spinner";
import { ALERT_LABELS } from "./labels";

export default function AdminAlerts() {
  const { notify } = useToast();
  const [tab, setTab] = useState<"open" | "resolved">("open");
  const [alerts, setAlerts] = useState<SecurityAlert[] | null>(null);

  const load = () => api.admin.alerts(tab === "resolved").then((r) => setAlerts(r.items)).catch(() => notify("error", "Não foi possível carregar os alertas"));

  useEffect(() => {
    setAlerts(null);
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab]);

  async function resolve(id: number) {
    await api.admin.resolveAlert(id);
    notify("success", "Alerta marcado como resolvido");
    load();
  }

  return (
    <div>
      <PageHeader title="Alertas de segurança" description="Tentativas de login em sequência, acessos indevidos ao painel e atividade suspeita por IP." />
      <div className="mb-4"><Tabs id="alerts" label="Situação dos alertas" variant="underline" value={tab} onChange={setTab} tabs={[{ value: "open", label: "Abertos" }, { value: "resolved", label: "Resolvidos" }]} /></div>
      {!alerts ? (
        <Skeleton className="h-48 w-full" />
      ) : alerts.length === 0 ? (
        <EmptyState icon={ShieldCheck} title={tab === "open" ? "Nenhum alerta aberto" : "Nenhum alerta resolvido"} />
      ) : (
        <div className="panel divide-y divide-line">
          {alerts.map((a) => (
            <div key={a.id} className="flex flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-center">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Pill tone={a.severity === "HIGH" ? "red" : a.severity === "MEDIUM" ? "amber" : "gray"}>
                    {a.severity === "HIGH" ? "Alta" : a.severity === "MEDIUM" ? "Média" : "Baixa"}
                  </Pill>
                  <span className="text-[13px] font-medium">{ALERT_LABELS[a.type] ?? a.type}</span>
                </div>
                <p className="mt-1 text-[13px] text-ink-soft">{a.detail}</p>
                <p className="mt-0.5 text-xs text-ink-muted">
                  {new Date(a.createdAt).toLocaleString("pt-BR")} · IP <span className="font-mono">{a.ipAddress}</span>{a.subject ? ` · ${a.subject}` : ""}
                </p>
              </div>
              {!a.resolved && <Button size="sm" variant="secondary" onClick={() => resolve(a.id)}>Marcar como resolvido</Button>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
