import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../lib/auth";
import type { UserRole } from "../lib/types";

export function RoleRoute({ allow }: { allow: UserRole[] }) {
  const { user } = useAuth();
  if (!user || !allow.includes(user.role)) {
    return <Navigate to="/app" replace />;
  }
  return <Outlet />;
}
