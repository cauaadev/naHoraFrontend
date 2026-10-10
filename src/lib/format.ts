import { format, isToday, isTomorrow, isYesterday, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";

export function formatCurrency(value: number | null | undefined, compact = false): string {
  const n = Number(value ?? 0);
  if (compact && Math.abs(n) >= 10000) {
    return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", notation: "compact", maximumFractionDigits: 1 }).format(n);
  }
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(n);
}

export function formatPercent(value: number, digits = 0): string {
  return new Intl.NumberFormat("pt-BR", { style: "percent", maximumFractionDigits: digits }).format(value);
}

export function formatDateTime(iso: string): string {
  return format(parseISO(iso), "dd 'de' MMM 'às' HH:mm", { locale: ptBR });
}

export function formatDate(iso: string, pattern = "dd 'de' MMM"): string {
  return format(parseISO(iso), pattern, { locale: ptBR });
}

export function formatTime(iso: string): string {
  return format(parseISO(iso), "HH:mm");
}

export function formatRelativeDay(iso: string): string {
  const date = parseISO(iso);
  if (isToday(date)) return `Hoje, ${format(date, "HH:mm")}`;
  if (isTomorrow(date)) return `Amanhã, ${format(date, "HH:mm")}`;
  if (isYesterday(date)) return `Ontem, ${format(date, "HH:mm")}`;
  return format(date, "dd MMM, HH:mm", { locale: ptBR });
}

export function toIsoDate(date: Date): string {
  return format(date, "yyyy-MM-dd");
}

export function formatPhone(digits: string | null | undefined): string {
  const clean = (digits ?? "").replace(/\D/g, "").slice(0, 11);
  if (clean.length <= 2) return clean ? `(${clean}` : "";
  if (clean.length <= 6) return `(${clean.slice(0, 2)}) ${clean.slice(2)}`;
  if (clean.length <= 10) return `(${clean.slice(0, 2)}) ${clean.slice(2, 6)}-${clean.slice(6)}`;
  return `(${clean.slice(0, 2)}) ${clean.slice(2, 7)}-${clean.slice(7)}`;
}

export function onlyDigits(value: string): string {
  return value.replace(/\D/g, "");
}

export function formatDocument(value: string): string {
  const d = onlyDigits(value).slice(0, 14);
  if (d.length <= 11) {
    return d.replace(/(\d{3})(\d)/, "$1.$2").replace(/(\d{3})(\d)/, "$1.$2").replace(/(\d{3})(\d{1,2})$/, "$1-$2");
  }
  return d.replace(/^(\d{2})(\d)/, "$1.$2").replace(/^(\d{2})\.(\d{3})(\d)/, "$1.$2.$3").replace(/\.(\d{3})(\d)/, ".$1/$2").replace(/(\d{4})(\d)/, "$1-$2");
}

function checkDigits(digits: string, weights: number[]): number {
  const sum = weights.reduce((acc, w, i) => acc + Number(digits[i]) * w, 0);
  const rest = sum % 11;
  return rest < 2 ? 0 : 11 - rest;
}

export function isValidDocument(value: string): boolean {
  const d = onlyDigits(value);
  if (/^(\d)\1+$/.test(d)) return false;
  if (d.length === 11) {
    return checkDigits(d, [10, 9, 8, 7, 6, 5, 4, 3, 2]) === Number(d[9]) && checkDigits(d, [11, 10, 9, 8, 7, 6, 5, 4, 3, 2]) === Number(d[10]);
  }
  if (d.length === 14) {
    const w1 = [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
    return checkDigits(d, w1) === Number(d[12]) && checkDigits(d, [6, ...w1]) === Number(d[13]);
  }
  return false;
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/);
  const first = parts[0]?.[0] ?? "";
  const last = parts.length > 1 ? parts[parts.length - 1][0] : "";
  return (first + last).toUpperCase();
}

export function firstName(name: string | null | undefined): string {
  return (name ?? "").trim().split(/\s+/)[0] ?? "";
}

export function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m ? `${h}h${String(m).padStart(2, "0")}` : `${h}h`;
}

export function whatsappLink(phone: string | null | undefined, message: string): string {
  const digits = onlyDigits(phone ?? "");
  const full = digits.length <= 11 ? `55${digits}` : digits;
  return `https://wa.me/${full}?text=${encodeURIComponent(message)}`;
}

export function capitalizeFirst(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

export function plural(count: number, singular: string, pluralForm = `${singular}s`): string {
  return `${count} ${count === 1 ? singular : pluralForm}`;
}

// Links que vêm do servidor (fatura, checkout, portal) só são usados se forem https: bloqueia javascript: e afins
export function safeExternalUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  try {
    return new URL(url).protocol === "https:" ? url : null;
  } catch {
    return null;
  }
}
