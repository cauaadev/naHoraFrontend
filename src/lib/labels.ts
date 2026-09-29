import type { LucideIcon } from "lucide-react";
import { Brush, Dumbbell, Flower2, Hand, PawPrint, PenTool, Scissors, Sparkles, Store } from "lucide-react";
import type { BusinessPlan, BusinessSegment, MembershipStatus, PaymentMethod, ScheduleStatus, UserRole } from "./types";

export const SEGMENTS: { value: BusinessSegment; label: string; icon: LucideIcon; example: string }[] = [
  { value: "BARBEARIA", label: "Barbearia", icon: Scissors, example: "Cortes, barba e acabamento" },
  { value: "SALAO", label: "Salão de beleza", icon: Brush, example: "Cabelo, escova e coloração" },
  { value: "ESTETICA", label: "Estética", icon: Flower2, example: "Limpeza de pele e massagem" },
  { value: "MANICURE", label: "Manicure e nail designer", icon: Hand, example: "Unhas, alongamento e spa" },
  { value: "SOBRANCELHA", label: "Sobrancelha e cílios", icon: Sparkles, example: "Design, henna e lash" },
  { value: "TATUAGEM", label: "Tatuagem e piercing", icon: PenTool, example: "Sessões e orçamentos" },
  { value: "PET", label: "Pet shop e banho e tosa", icon: PawPrint, example: "Banho, tosa e hidratação" },
  { value: "FITNESS", label: "Studio e personal", icon: Dumbbell, example: "Aulas, avaliações e pilates" },
  { value: "OUTRO", label: "Outro negócio", icon: Store, example: "Qualquer serviço com hora marcada" },
];

export function segmentLabel(segment: BusinessSegment): string {
  return SEGMENTS.find((s) => s.value === segment)?.label ?? "Negócio";
}

export const STATUS_LABELS: Record<ScheduleStatus, string> = {
  PENDENTE: "Pendente",
  CONFIRMADO: "Confirmado",
  CONCLUIDO: "Concluído",
  CANCELADO: "Cancelado",
  FALTOU: "Faltou",
};

export const ROLE_LABELS: Record<UserRole, string> = {
  SUPER_ADMIN: "Admin da plataforma",
  OWNER: "Dono(a)",
  PROFESSIONAL: "Profissional",
  CLIENT: "Cliente",
};

export const PLAN_INFO: Record<BusinessPlan, { name: string; description: string; highlight?: boolean; features: string[] }> = {
  ESSENCIAL: {
    name: "Essencial",
    description: "Para quem atende sozinho e quer parar de perder horário.",
    features: [
      "1 profissional na agenda",
      "Página de agendamento online 24h",
      "Lembretes e confirmação pelo WhatsApp",
      "Cadastro e histórico de clientes",
      "Painel de faturamento",
    ],
  },
  PROFISSIONAL: {
    name: "Profissional",
    description: "Para equipes que querem crescer com receita recorrente.",
    highlight: true,
    features: [
      "Até 5 profissionais",
      "Tudo do Essencial",
      "Clube de assinatura com controle de créditos",
      "Comissões automáticas por profissional",
      "Relatórios de serviços e equipe",
    ],
  },
  PREMIUM: {
    name: "Premium",
    description: "Para operações maiores que precisam de escala e suporte próximo.",
    features: [
      "Profissionais ilimitados",
      "Tudo do Profissional",
      "Suporte prioritário no WhatsApp",
      "Migração dos seus dados feita por nós",
      "Treinamento da equipe",
    ],
  },
};

export const MEMBERSHIP_STATUS_LABELS: Record<MembershipStatus, string> = {
  ACTIVE: "Em dia",
  PAST_DUE: "Atrasada",
  CANCELED: "Cancelada",
};

export const PAYMENT_LABELS: Record<PaymentMethod, string> = {
  PIX: "Pix",
  CARTAO: "Cartão",
  DINHEIRO: "Dinheiro",
  BOLETO: "Boleto",
};

export const WEEKDAYS = ["Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado", "Domingo"];
