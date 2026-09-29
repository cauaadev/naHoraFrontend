import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { useLocation } from "react-router-dom";
import { platformEvents } from "../../lib/api";
import { Logo } from "../ui/Logo";

export function MaintenanceGate({ children }: { children: ReactNode }) {
  const [message, setMessage] = useState<string | null>(null);
  const location = useLocation();

  useEffect(() => {
    const onMaintenance = (e: Event) => setMessage((e as CustomEvent<{ message: string }>).detail.message);
    platformEvents.addEventListener("maintenance", onMaintenance);
    return () => platformEvents.removeEventListener("maintenance", onMaintenance);
  }, []);

  if (!message || location.pathname.startsWith("/admin") || location.pathname === "/entrar") return <>{children}</>;

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-surface px-5 text-center">
      <Logo size={26} />
      <h1 className="mt-8 text-lg font-semibold">Em manutenção</h1>
      <p className="mt-2 max-w-sm text-[13px] text-ink-soft">{message}</p>
      <button onClick={() => window.location.reload()} className="mt-6 text-[13px] text-ink underline underline-offset-2">Tentar novamente</button>
    </div>
  );
}
