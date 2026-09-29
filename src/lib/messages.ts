import { format, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";
import type { ScheduleResponse } from "./types";
import { firstName, whatsappLink } from "./format";

function when(iso: string) {
  return format(parseISO(iso), "EEEE, dd/MM 'às' HH:mm", { locale: ptBR });
}

export function confirmMessage(s: ScheduleResponse, businessName: string) {
  return `Oi, ${firstName(s.clientName)}! Tudo bem? Seu horário em ${businessName} está marcado para ${when(s.startAt)} com ${firstName(
    s.professionalName
  )} (${s.services.map((x) => x.name).join(", ")}). Posso confirmar? Responda SIM 😊`;
}

export function reminderMessage(s: ScheduleResponse, businessName: string) {
  return `Oi, ${firstName(s.clientName)}! Passando pra lembrar do seu horário em ${businessName}: ${when(
    s.startAt
  )}. Te esperamos! Se precisar remarcar, é só responder aqui.`;
}

export function thanksMessage(s: ScheduleResponse, businessName: string, bookingUrl: string) {
  return `Obrigado pela visita, ${firstName(s.clientName)}! Foi um prazer te atender em ${businessName}. Quando quiser voltar, é só agendar por aqui: ${bookingUrl}`;
}

export function winBackMessage(name: string, businessName: string, bookingUrl: string) {
  return `Oi, ${firstName(name)}! Tudo bem? Faz um tempinho que você não aparece em ${businessName} e sentimos sua falta. Que tal agendar um horário? ${bookingUrl}`;
}

export { whatsappLink };
