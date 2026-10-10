import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { api, getToken, registerUnauthorizedHandler, setToken } from "./api";
import { currentImpersonation, restoreAdminSession } from "./impersonation";
import type { AuthResponse, BusinessResponse, SignupRequest, UserResponse } from "./types";

interface AuthContextValue {
  user: UserResponse | null;
  business: BusinessResponse | null;
  status: "checking" | "authenticated" | "guest";
  isOwner: boolean;
  isSuperAdmin: boolean;
  login: (login: string, password: string) => Promise<{ mfaToken: string } | null>;
  verifyMfa: (mfaToken: string, code: string) => Promise<void>;
  signup: (body: SignupRequest) => Promise<void>;
  logout: () => void;
  refresh: () => Promise<void>;
  setBusiness: (business: BusinessResponse) => void;
  setUser: (user: UserResponse) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserResponse | null>(null);
  const [business, setBusiness] = useState<BusinessResponse | null>(null);
  const [status, setStatus] = useState<AuthContextValue["status"]>("checking");

  const clear = useCallback(() => {
    if (currentImpersonation() && restoreAdminSession()) {
      window.location.assign("/admin/negocios");
      return;
    }
    setToken(null);
    setUser(null);
    setBusiness(null);
    setStatus("guest");
  }, []);

  // Revoga o token no servidor antes de limpar; no modo suporte só volta para a sessão do admin
  const logout = useCallback(() => {
    if (!currentImpersonation() && getToken()) api.auth.logout().catch(() => undefined);
    clear();
  }, [clear]);

  const apply = useCallback((res: AuthResponse) => {
    if (res.token) setToken(res.token);
    setUser(res.user);
    setBusiness(res.business);
    setStatus("authenticated");
  }, []);

  const refresh = useCallback(async () => {
    const res = await api.auth.me();
    apply(res);
  }, [apply]);

  useEffect(() => {
    registerUnauthorizedHandler(clear);
    if (!getToken()) {
      setStatus("guest");
      return;
    }
    refresh().catch(clear);
  }, [clear, refresh]);

  const login = useCallback(async (loginValue: string, password: string) => {
    const res = await api.auth.login({ login: loginValue, password });
    if (res.mfaRequired && res.mfaToken) return { mfaToken: res.mfaToken };
    apply(res);
    return null;
  }, [apply]);

  const verifyMfa = useCallback(async (mfaToken: string, code: string) => {
    apply(await api.auth.verifyMfa(mfaToken, code));
  }, [apply]);

  const signup = useCallback(async (body: SignupRequest) => {
    apply(await api.auth.signup(body));
  }, [apply]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      business,
      status,
      isOwner: user?.role === "OWNER",
      isSuperAdmin: user?.role === "SUPER_ADMIN",
      login,
      verifyMfa,
      signup,
      logout,
      refresh,
      setBusiness,
      setUser,
    }),
    [user, business, status, login, verifyMfa, signup, logout, refresh]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth deve ser usado dentro de AuthProvider");
  return ctx;
}
