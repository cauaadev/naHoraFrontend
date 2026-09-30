import { Suspense, useEffect, useState } from "react";
import { Link, Navigate, NavLink, Outlet } from "react-router-dom";
import type { LucideIcon } from "lucide-react";
import { Activity, Building2, FileClock, LogOut, Menu, MessageCircle, Receipt, Settings, ShieldAlert, ShieldCheck, Users, Wrench, X } from "lucide-react";
import { useAuth } from "../lib/auth";
import { api } from "../lib/api";
import { Logo } from "../components/ui/Logo";
import { Avatar } from "../components/ui/Avatar";
import { PageSpinner } from "../components/ui/Spinner";
import AdminSecurity from "./AdminSecurity";

const items: { to: string; label: string; icon: LucideIcon; end?: boolean }[] = [
  { to: "/admin", label: "Visão geral", icon: Activity, end: true },
  { to: "/admin/auditoria", label: "Auditoria", icon: FileClock },
  { to: "/admin/alertas", label: "Alertas", icon: ShieldAlert },
  { to: "/admin/usuarios", label: "Usuários", icon: Users },
  { to: "/admin/negocios", label: "Negócios", icon: Building2 },
  { to: "/admin/cobranca", label: "Cobrança", icon: Receipt },
  { to: "/admin/operacoes", label: "Operações", icon: Wrench },
  { to: "/admin/whatsapp", label: "WhatsApp", icon: MessageCircle },
  { to: "/admin/configuracoes", label: "Configurações", icon: Settings },
  { to: "/admin/seguranca", label: "Segurança", icon: ShieldCheck },
];

export function AdminShell() {
  const { user, isSuperAdmin, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const [alerts, setAlerts] = useState(0);

  useEffect(() => {
    if (!user?.totpEnabled) return;
    const load = () => api.admin.alerts(false).then((r) => setAlerts(r.total)).catch(() => undefined);
    load();
    const t = setInterval(load, 30_000);
    return () => clearInterval(t);
  }, [user?.totpEnabled]);

  if (!isSuperAdmin) return <Navigate to="/app" replace />;

  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="flex h-14 items-center gap-2 px-4">
        <Link to="/admin" onClick={() => setOpen(false)}><Logo /></Link>
        <span className="rounded border border-line bg-surface-card px-1.5 py-0.5 text-2xs font-medium text-ink-soft">Admin</span>
      </div>
      <nav aria-label="Menu do painel" className="flex-1 space-y-0.5 px-3">
        {items.map((item) => (
          <NavLink key={item.to} to={item.to} end={item.end} onClick={() => setOpen(false)}
            className={({ isActive }) => `flex h-8 items-center gap-2.5 rounded px-2 text-[13px] font-medium ${isActive ? "bg-ink/[0.06] text-ink" : "text-ink-soft hover:bg-ink/[0.04] hover:text-ink"}`}>
            <item.icon size={16} strokeWidth={1.9} />
            <span className="flex-1">{item.label}</span>
            {item.to === "/admin/alertas" && alerts > 0 && <span className="rounded bg-red-600 px-1.5 text-2xs font-medium text-white num">{alerts}</span>}
          </NavLink>
        ))}
      </nav>
      <div className="flex items-center gap-2.5 border-t border-line px-4 py-3">
        <Avatar name={user?.name ?? "?"} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-[13px] font-medium">{user?.name}</p>
          <p className="truncate text-2xs text-ink-muted">{user?.email}</p>
        </div>
        <button onClick={logout} className="rounded p-1.5 text-ink-muted hover:bg-ink/5 hover:text-ink" aria-label="Sair" title="Sair"><LogOut size={15} /></button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-surface lg:flex">
      <a href="#conteudo" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[60] focus:rounded focus:bg-ink focus:px-3 focus:py-2 focus:text-[13px] focus:text-white">
        Pular para o conteúdo
      </a>
      <aside className="sticky top-0 hidden h-screen w-60 shrink-0 border-r border-line lg:block">{sidebar}</aside>
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-ink/25" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-64 border-r border-line bg-surface">
            <button onClick={() => setOpen(false)} className="absolute right-3 top-4 rounded p-1.5 text-ink-muted" aria-label="Fechar"><X size={16} /></button>
            {sidebar}
          </aside>
        </div>
      )}
      <div className="min-w-0 flex-1 lg:bg-surface-card">
        <header className="sticky top-0 z-30 flex h-12 items-center justify-between border-b border-line bg-surface-card px-3 lg:hidden">
          <button onClick={() => setOpen(true)} className="rounded p-2" aria-label="Abrir menu"><Menu size={18} /></button>
          <Logo size={22} />
          <span className="w-8" />
        </header>
        <main id="conteudo" tabIndex={-1} className="mx-auto max-w-[1200px] outline-none px-4 pb-16 pt-6 sm:px-6 lg:px-10 lg:pt-8">
          {user?.totpEnabled ? (
            <Suspense fallback={<PageSpinner />}><Outlet /></Suspense>
          ) : (
            <AdminSecurity required />
          )}
        </main>
      </div>
    </div>
  );
}
