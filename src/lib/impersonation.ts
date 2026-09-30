import { getToken, setToken } from "./api";
import type { ImpersonationStarted } from "./types";

const ADMIN_TOKEN_KEY = "nahora.admin-token";
const SESSION_KEY = "nahora.impersonation";

export interface ImpersonationInfo {
  sessionId: string;
  businessId: number;
  businessName: string;
  targetName: string;
  expiresAt: string;
}

function read(key: string): string | null {
  try {
    return sessionStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key: string, value: string | null) {
  try {
    if (value === null) sessionStorage.removeItem(key);
    else sessionStorage.setItem(key, value);
  } catch {
    /* armazenamento indisponível */
  }
}

export function currentImpersonation(): ImpersonationInfo | null {
  const raw = read(SESSION_KEY);
  if (!raw || !read(ADMIN_TOKEN_KEY)) return null;
  try {
    return JSON.parse(raw) as ImpersonationInfo;
  } catch {
    return null;
  }
}

export function beginImpersonation(started: ImpersonationStarted) {
  const adminToken = getToken();
  if (!adminToken) throw new Error("Sessão do admin não encontrada");
  write(ADMIN_TOKEN_KEY, adminToken);
  write(SESSION_KEY, JSON.stringify({
    sessionId: started.sessionId,
    businessId: started.businessId,
    businessName: started.businessName,
    targetName: started.targetName,
    expiresAt: started.expiresAt,
  } satisfies ImpersonationInfo));
  setToken(started.token);
  window.location.assign("/app");
}

export function restoreAdminSession(): boolean {
  const adminToken = read(ADMIN_TOKEN_KEY);
  if (!adminToken) return false;
  setToken(adminToken);
  write(ADMIN_TOKEN_KEY, null);
  write(SESSION_KEY, null);
  return true;
}
