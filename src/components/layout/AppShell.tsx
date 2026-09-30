import { Suspense, useCallback, useEffect, useState } from "react";
import { Link, Navigate, NavLink, Outlet } from "react-router-dom";
import type { LucideIcon } from "lucide-react";
import { CalendarDays, Check, Copy, CreditCard, ExternalLink, LayoutGrid, LogOut, Menu, Settings, Tag, UserRound, Users, X } from "lucide-react";
import { api } from "../../lib/api";
import { useAuth } from "../../lib/auth";
import { currentImpersonation, restoreAdminSession } from "../../lib/impersonation";
import { ROLE_LABELS, segmentLabel } from "../../lib/labels";
import { Logo } from "../ui/Logo";
import { Avatar } from "../ui/Avatar";
import { PageSpinner } from "../ui/Spinner";
import { EmailVerifyBanner } from "./EmailVerifyBanner";

interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  end?: boolean;
  ownerOnly?: boolean;
}

const navItems: NavItem[] = [
  { to: "/app", label: "Painel", icon: LayoutGrid, end: true },
  { to: "/app/agenda", label: "Agenda", icon: CalendarDays },
  { to: "/app/clientes", label: "Clientes", icon: UserRound },
  { to: "/app/servicos", label: "Serviços", icon: Tag },
  { to: "/app/clube", label: "Assinaturas", icon: CreditCard, ownerOnly: true },
  { to: "/app/equipe", label: "Equipe", icon: Users, ownerOnly: true },
];

export function bookingUrl(slug: string) {
  return `${window.location.origin}/agendar/${slug}`;
}

export function AppShell() {
  const { user, business, isOwner, isSuperAdmin, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  if (isSuperAdmin) return <Navigate to="/admin" replace />;
  const items = navItems.filter((i) => !i.ownerOnly || isOwner);
  const close = () => setMobileOpen(false);

  const navLink = (item: NavItem) => (
    <NavLink
      key={item.to}
      to={item.to}
      end={item.end}
      onClick={close}
      className={({ isActive }) =>
        `flex h-8 items-center gap-2.5 rounded px-2 text-[13px] font-medium transition-colors ${
          isActive ? "bg-ink/[0.06] text-ink" : "text-ink-soft hover:bg-ink/[0.04] hover:text-ink"
        }`
      }
    >
      <item.icon size={16} strokeWidth={1.9} />
      {item.label}
    </NavLink>
  );

  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="flex h-14 items-center px-4">
        <Link to="/app" onClick={close}>
          <Logo />
        </Link>
      </div>

      {business && (
        <div className="mx-3 mb-4 flex items-center gap-2.5 rounded border border-line bg-surface-card px-2.5 py-2">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded text-xs font-semibold text-white" style={{ backgroundColor: business.brandColor }}>
            {business.name.charAt(0).toUpperCase()}
          </span>
          <div className="min-w-0">
            <p className="truncate text-[13px] font-medium text-ink">{business.name}</p>
            <p className="truncate text-2xs text-ink-muted">{segmentLabel(business.segment)}</p>
          </div>
        </div>
      )}

      <nav aria-label="Menu principal" className="flex-1 space-y-0.5 px-3">
        {items.map(navLink)}
        <div className="pt-4">
          <p className="px-2 pb-1 text-2xs font-medium uppercase tracking-wider text-ink-muted">Conta</p>
          {navLink({ to: "/app/configuracoes", label: "Configurações", icon: Settings })}
        </div>
      </nav>

      {business && <BookingLink slug={business.slug} />}

      <div className="flex items-center gap-2.5 border-t border-line px-4 py-3">
        <Avatar name={user?.name ?? "?"} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-[13px] font-medium text-ink">{user?.name}</p>
          <p className="text-2xs text-ink-muted">{user ? ROLE_LABELS[user.role] : ""}</p>
        </div>
        <button onClick={logout} className="focus-ring rounded p-1.5 text-ink-muted hover:bg-ink/5 hover:text-ink" aria-label="Sair" title="Sair">
          <LogOut size={15} />
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-surface lg:flex">
      <a href="#conteudo" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[60] focus:rounded focus:bg-ink focus:px-3 focus:py-2 focus:text-[13px] focus:text-white">
        Pular para o conteúdo
      </a>
      <aside className="sticky top-0 hidden h-screen w-60 shrink-0 border-r border-line bg-surface lg:block">{sidebar}</aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-ink/25" onClick={close} />
          <aside className="absolute inset-y-0 left-0 w-64 border-r border-line bg-surface">
            <button onClick={close} className="absolute right-3 top-4 rounded p-1.5 text-ink-muted" aria-label="Fechar menu">
              <X size={16} />
            </button>
            {sidebar}
          </aside>
        </div>
      )}

      <div className="min-w-0 flex-1 lg:bg-surface-card">
        <header className="sticky top-0 z-30 flex h-12 items-center justify-between border-b border-line bg-surface-card px-3 lg:hidden">
          <button onClick={() => setMobileOpen(true)} className="rounded p-2 text-ink" aria-label="Abrir menu">
            <Menu size={18} />
          </button>
          <Logo size={22} />
          <Avatar name={user?.name ?? "?"} size={26} />
        </header>

        <ImpersonationBanner />
        <EmailVerifyBanner />
        <TrialBanner />
        <BillingStatusBanner />

        <main id="conteudo" tabIndex={-1} className="mx-auto max-w-[1120px] outline-none px-4 pb-16 pt-6 sm:px-6 lg:px-10 lg:pt-8">
          <Suspense fallback={<PageSpinner />}>
            <Outlet />
          </Suspense>
        </main>
      </div>
    </div>
  );
}

function TrialBanner() {
  const { business, isOwner } = useAuth();
  if (!business || business.subscriptionStatus !== "TRIAL") return null;
  const expired = business.trialDaysLeft <= 0;
  return (
    <div className={`flex flex-wrap items-center justify-center gap-x-2 border-b px-4 py-2 text-center text-[13px] ${
      expired ? "border-red-200 bg-red-50 text-red-800" : "border-line bg-surface text-ink-soft"
    }`}>
      <span>
        {expired
          ? "Seu período de teste terminou. Escolha um plano para continuar recebendo agendamentos online."
          : `Período de teste: ${business.trialDaysLeft} dia${business.trialDaysLeft === 1 ? "" : "s"} restante${business.trialDaysLeft === 1 ? "" : "s"}.`}
      </span>
      {isOwner && (
        <Link to="/app/configuracoes?aba=plano" className="font-medium text-ink underline underline-offset-2">
          Escolher plano
        </Link>
      )}
    </div>
  );
}

function BillingStatusBanner() {
  const { business, isOwner } = useAuth();
  const status = business?.subscriptionStatus;
  if (status !== "PAST_DUE" && status !== "SUSPENDED") return null;
  const suspended = status === "SUSPENDED";
  return (
    <div role="status" className={`flex flex-wrap items-center justify-center gap-x-2 border-b px-4 py-2 text-center text-[13px] ${
      suspended ? "border-red-200 bg-red-50 text-red-800" : "border-amber-200 bg-amber-50 text-amber-900"
    }`}>
      <span>
        {suspended
          ? "O agendamento online está pausado por falta de pagamento. Seus dados continuam guardados."
          : "Existe uma mensalidade em aberto. Pague para não pausar o agendamento online."}
      </span>
      {isOwner && (
        <Link to="/app/configuracoes?aba=plano" className="font-medium underline underline-offset-2">
          {suspended ? "Regularizar agora" : "Pagar mensalidade"}
        </Link>
      )}
    </div>
  );
}

function ImpersonationBanner() {
  const info = currentImpersonation();
  const [remaining, setRemaining] = useState(() => (info ? new Date(info.expiresAt).getTime() - Date.now() : 0));
  const [ending, setEnding] = useState(false);

  const end = useCallback(async () => {
    setEnding(true);
    try {
      await api.impersonation.end();
    } catch {
      /* a sessão pode já ter expirado */
    }
    restoreAdminSession();
    window.location.assign("/admin/negocios");
  }, []);

  useEffect(() => {
    if (!info) return;
    const timer = setInterval(() => {
      const left = new Date(info.expiresAt).getTime() - Date.now();
      setRemaining(left);
      if (left <= 0) end();
    }, 1000);
    return () => clearInterval(timer);
  }, [info?.expiresAt, end]);

  if (!info) return null;
  const minutes = Math.max(0, Math.floor(remaining / 60000));
  const seconds = Math.max(0, Math.floor((remaining % 60000) / 1000));
  return (
    <div role="alert" className="sticky top-0 z-40 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 bg-ink px-4 py-2 text-center text-[13px] text-white">
      <span>
        Modo suporte: você está vendo <strong>{info.businessName}</strong> como {info.targetName}. Somente leitura ·{" "}
        <span className="num">{minutes}:{String(seconds).padStart(2, "0")}</span>
      </span>
      <button type="button" onClick={end} disabled={ending}
        className="rounded border border-white/30 px-2 py-0.5 text-xs font-medium hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white disabled:opacity-60">
        Sair do modo suporte
      </button>
    </div>
  );
}

function BookingLink({ slug }: { slug: string }) {
  const [copied, setCopied] = useState(false);
  const url = bookingUrl(slug);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      /* clipboard indisponível */
    }
  };
  return (
    <div className="mx-3 mb-3">
      <p className="px-2 pb-1 text-2xs font-medium uppercase tracking-wider text-ink-muted">Página de agendamento</p>
      <div className="flex items-center gap-1 rounded border border-line bg-surface-card py-1 pl-2.5 pr-1">
        <span className="min-w-0 flex-1 truncate text-xs text-ink-soft">/agendar/{slug}</span>
        <button onClick={copy} className="rounded p-1 text-ink-muted hover:bg-ink/5 hover:text-ink" title="Copiar link" aria-label="Copiar link">
          {copied ? <Check size={13} /> : <Copy size={13} />}
        </button>
        <a href={url} target="_blank" rel="noreferrer" className="rounded p-1 text-ink-muted hover:bg-ink/5 hover:text-ink" title="Abrir" aria-label="Abrir página">
          <ExternalLink size={13} />
        </a>
      </div>
    </div>
  );
}
