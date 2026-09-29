import type { AuditAction } from "../lib/types";

export const AUDIT_LABELS: Record<AuditAction, string> = {
  USER_LOGIN: "Login",
  USER_LOGIN_FAILED: "Login com falha",
  USER_SIGNUP: "Cadastro de negócio",
  MFA_ENABLED: "2FA ativado",
  MFA_DISABLED: "2FA desativado",
  MFA_FAILED: "Código 2FA inválido",
  PASSWORD_CHANGED: "Senha alterada",
  DATA_CREATE: "Criação",
  DATA_UPDATE: "Alteração",
  DATA_DELETE: "Exclusão",
  STATUS_CHANGE: "Mudança de status",
  CONFIG_CHANGE: "Configuração",
  PLAN_CHANGE: "Troca de plano",
  PAYMENT_RECORDED: "Pagamento registrado",
  ONLINE_BOOKING: "Agendamento online",
  ADMIN_USER_BLOCKED: "Usuário bloqueado",
  ADMIN_USER_UNBLOCKED: "Usuário desbloqueado",
  ADMIN_ROLE_CHANGED: "Papel alterado",
  ADMIN_PASSWORD_RESET_FORCED: "Troca de senha forçada",
  ADMIN_BUSINESS_STATUS: "Status do negócio",
  ADMIN_SETTINGS_CHANGED: "Configurações da plataforma",
  ADMIN_EXPORT: "Exportação de auditoria",
  ACCESS_DENIED: "Acesso negado",
};

export const ALERT_LABELS: Record<string, string> = {
  FAILED_LOGIN_BURST: "Tentativas de login em sequência",
  ADMIN_ACCESS_DENIED: "Acesso indevido ao painel",
  SUSPICIOUS_ACTIVITY: "Atividade suspeita",
};

export function formatUptime(seconds: number) {
  const d = Math.floor(seconds / 86400);
  const h = Math.floor((seconds % 86400) / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  return d > 0 ? `${d}d ${h}h` : h > 0 ? `${h}h ${m}min` : `${m}min`;
}
