import { useEffect } from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { useAuth } from "../lib/auth";
import { platformEvents } from "../lib/api";
import ForcePasswordReset from "../pages/ForcePasswordReset";

export function FullScreenLoader() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-surface text-ink-muted">
      <Loader2 size={18} className="animate-spin" />
    </div>
  );
}

export function ProtectedRoute() {
  const { status, user, refresh } = useAuth();
  const location = useLocation();
  useEffect(() => {
    const onReset = () => { refresh().catch(() => undefined); };
    platformEvents.addEventListener("password-reset", onReset);
    return () => platformEvents.removeEventListener("password-reset", onReset);
  }, [refresh]);

  if (status === "checking") return <FullScreenLoader />;
  if (status === "guest") return <Navigate to="/entrar" replace state={{ from: location }} />;
  if (user?.mustResetPassword) return <ForcePasswordReset />;
  return <Outlet />;
}

export function GuestRoute() {
  const { status, isSuperAdmin } = useAuth();
  if (status === "checking") return <FullScreenLoader />;
  if (status === "authenticated") return <Navigate to={isSuperAdmin ? "/admin" : "/app"} replace />;
  return <Outlet />;
}
