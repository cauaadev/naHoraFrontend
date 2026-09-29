import type { ReactNode } from "react";
import type { MembershipStatus, ScheduleStatus, UserRole } from "../../lib/types";
import { MEMBERSHIP_STATUS_LABELS, ROLE_LABELS, STATUS_LABELS } from "../../lib/labels";

type Tone = "gray" | "brand" | "green" | "amber" | "red" | "blue";

const dots: Record<Tone, string> = {
  gray: "bg-ink-muted",
  brand: "bg-brand-500",
  green: "bg-brand-500",
  amber: "bg-amber-500",
  red: "bg-red-500",
  blue: "bg-sky-500",
};

export function Pill({ tone = "gray", children, dot = true }: { tone?: Tone; children: ReactNode; dot?: boolean }) {
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded border border-line bg-surface-card px-1.5 py-0.5 text-xs font-medium text-ink-soft">
      {dot && <span className={`h-1.5 w-1.5 rounded-full ${dots[tone]}`} />}
      {children}
    </span>
  );
}

export const statusTone: Record<ScheduleStatus, Tone> = {
  PENDENTE: "amber",
  CONFIRMADO: "blue",
  CONCLUIDO: "green",
  CANCELADO: "gray",
  FALTOU: "red",
};

export function StatusBadge({ status }: { status: ScheduleStatus }) {
  return <Pill tone={statusTone[status]}>{STATUS_LABELS[status]}</Pill>;
}

export function RoleBadge({ role }: { role: UserRole }) {
  return <Pill tone={role === "OWNER" ? "brand" : "gray"} dot={false}>{ROLE_LABELS[role]}</Pill>;
}

export function MembershipBadge({ status }: { status: MembershipStatus }) {
  const tone: Tone = status === "ACTIVE" ? "green" : status === "PAST_DUE" ? "amber" : "gray";
  return <Pill tone={tone}>{MEMBERSHIP_STATUS_LABELS[status]}</Pill>;
}
