import type {
  AdminBusinessRow,
  AdminOverview,
  AdminSettings,
  AdminUserRow,
  AuditEntry,
  ConversationMode,
  PageResult,
  SecurityAlert,
  SubscriptionStatus,
  UserRole,
  WhatsappConversation,
  WhatsappMessage,
  WhatsappMetrics,
  WhatsappStatus,
  AuthResponse,
  Invoice,
  AdminBusinessDetail,
  UsageRow,
  ImpersonationStarted,
  ImpersonationSession,
  FeatureFlagCatalogEntry,
  FeatureFlagState,
  AdminInvoiceRow,
  RefundView,
  DunningPolicy,
  DunningRunResult,
  DiagnosticsSnapshot,
  PaymentEventRow,
  OutboxRow,
  AuditVerification,
  AdminInsights,
  InvoicePaymentStatus,
  CheckoutResult,
  BillingMethod,
  SubscriptionView,
  BillingConfig,
  Availability,
  Billing,
  BusinessHours,
  BusinessPlan,
  BusinessResponse,
  BusinessUpdateInput,
  ClientDetail,
  ClientInput,
  ClientResponse,
  Dashboard,
  LoginRequest,
  Membership,
  MembershipInput,
  MembershipPlan,
  MembershipPlanInput,
  PaymentMethod,
  ProfileInput,
  PublicBookingInput,
  PublicBookingResponse,
  PublicBusiness,
  ScheduleInput,
  ScheduleResponse,
  ScheduleStatus,
  ServiceInput,
  ServiceResponse,
  SignupRequest,
  StaffInput,
  UserResponse,
} from "./types";

const BASE_URL = import.meta.env.VITE_API_URL ?? (import.meta.env.DEV ? "http://localhost:8080" : "/api");
const TOKEN_KEY = "nahora:token";

export class ApiError extends Error {
  status: number;
  fieldErrors?: Record<string, string>;

  constructor(status: number, message: string, fieldErrors?: Record<string, string>) {
    super(message);
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

export function getToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setToken(token: string | null) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    /* storage indisponível */
  }
}

export const API_BASE_URL = BASE_URL;

export const platformEvents = new EventTarget();

let onUnauthorized: (() => void) | null = null;
export function registerUnauthorizedHandler(handler: () => void) {
  onUnauthorized = handler;
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers = new Headers(init.headers);
  headers.set("Accept", "application/json");
  if (init.body && !(init.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }
  if (token) headers.set("Authorization", `Bearer ${token}`);

  let res: Response;
  try {
    res = await fetch(`${BASE_URL}${path}`, { ...init, headers });
  } catch {
    throw new ApiError(0, "Sem conexão com o servidor. Verifique sua internet.");
  }

  if (res.status === 204) return undefined as T;

  const raw = await res.text();
  const contentType = res.headers.get("content-type") ?? "";
  const parsed = raw && contentType.includes("application/json") ? JSON.parse(raw) : raw;

  if (!res.ok) {
    if (res.status === 401 && token && onUnauthorized) onUnauthorized();
    if (parsed && typeof parsed === "object") {
      const flags = parsed as { maintenance?: boolean; passwordResetRequired?: boolean };
      if (res.status === 503 && flags.maintenance) platformEvents.dispatchEvent(new CustomEvent("maintenance", { detail: parsed }));
      if (res.status === 403 && flags.passwordResetRequired) platformEvents.dispatchEvent(new Event("password-reset"));
    }
    if (parsed && typeof parsed === "object" && "message" in parsed) {
      const body = parsed as { message: string; fields?: Record<string, string> | null };
      throw new ApiError(res.status, body.message, body.fields ?? undefined);
    }
    throw new ApiError(res.status, typeof parsed === "string" && parsed ? parsed : "Não foi possível concluir a ação.");
  }

  return parsed as T;
}

const json = (method: string, body?: unknown): RequestInit => ({
  method,
  body: body === undefined ? undefined : JSON.stringify(body),
});

function qs(params: Record<string, string | number | undefined | null | (string | number)[]>) {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === null || v === "") return;
    if (Array.isArray(v)) v.forEach((item) => search.append(k, String(item)));
    else search.set(k, String(v));
  });
  const s = search.toString();
  return s ? `?${s}` : "";
}

export const api = {
  auth: {
    login: (body: LoginRequest) => request<AuthResponse>("/auth/login", json("POST", body)),
    signup: (body: SignupRequest) => request<AuthResponse>("/auth/signup", json("POST", body)),
    me: () => request<AuthResponse>("/auth/me"),
    logout: () => request<void>("/auth/logout", { method: "POST" }),
    verifyMfa: (mfaToken: string, code: string) => request<AuthResponse>("/auth/login/2fa", json("POST", { mfaToken, code })),
    mfaSetup: () => request<{ secret: string; otpauthUri: string }>("/auth/2fa/setup", { method: "POST" }),
    mfaEnable: (code: string) => request<void>("/auth/2fa/enable", json("POST", { code })),
    mfaDisable: (code: string) => request<void>("/auth/2fa/disable", json("POST", { code })),
    resendVerification: () => request<void>("/auth/email/verification", { method: "POST" }),
    verifyEmail: (code: string) => request<void>("/auth/email/verify", json("POST", { code })),
    forgotPassword: (email: string) => request<void>("/auth/password/forgot", json("POST", { email })),
    resetPassword: (email: string, code: string, newPassword: string) =>
      request<void>("/auth/password/reset", json("POST", { email, code, newPassword })),
  },
  platform: {
    status: () => request<{ maintenance: boolean; message: string }>("/platform/status"),
  },
  admin: {
    overview: () => request<AdminOverview>("/admin/overview"),
    insights: () => request<AdminInsights>("/admin/insights"),
    audit: (params: Record<string, string | number | undefined>) => request<PageResult<AuditEntry>>(`/admin/audit${qs(params)}`),
    downloadAudit: async (params: Record<string, string | number | undefined>) => {
      const res = await fetch(`${BASE_URL}/admin/audit/export${qs(params)}`, { headers: { Authorization: `Bearer ${getToken() ?? ""}` } });
      if (!res.ok) throw new ApiError(res.status, "Não foi possível exportar");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `auditoria.${params.format === "json" ? "json" : "csv"}`;
      link.click();
      URL.revokeObjectURL(url);
    },
    alerts: (resolved: boolean) => request<PageResult<SecurityAlert>>(`/admin/alerts${qs({ resolved: String(resolved) })}`),
    resolveAlert: (id: number) => request<void>(`/admin/alerts/${id}/resolve`, { method: "POST" }),
    users: (search?: string, page = 0) => request<PageResult<AdminUserRow>>(`/admin/users${qs({ search, page })}`),
    blockUser: (id: number) => request<AdminUserRow>(`/admin/users/${id}/block`, { method: "POST" }),
    unblockUser: (id: number) => request<AdminUserRow>(`/admin/users/${id}/unblock`, { method: "POST" }),
    changeRole: (id: number, role: UserRole) => request<AdminUserRow>(`/admin/users/${id}/role`, json("PUT", { role })),
    forceReset: (id: number) => request<AdminUserRow>(`/admin/users/${id}/force-password-reset`, { method: "POST" }),
    businesses: (search?: string) => request<AdminBusinessRow[]>(`/admin/businesses${qs({ search })}`),
    businessStatus: (id: number, status: SubscriptionStatus) => request<void>(`/admin/businesses/${id}/status`, json("PUT", { status })),
    settings: () => request<AdminSettings>("/admin/settings"),
    updateSettings: (body: { maintenanceMode?: boolean; maintenanceMessage?: string; integrations?: Record<string, string> }) =>
      request<AdminSettings>("/admin/settings", json("PUT", body)),
    whatsappStatus: () => request<WhatsappStatus>("/admin/whatsapp/status"),
    conversations: () => request<WhatsappConversation[]>("/admin/whatsapp/conversations"),
    messages: (id: number) => request<WhatsappMessage[]>(`/admin/whatsapp/conversations/${id}/messages`),
    sendMessage: (id: number, text: string) => request<WhatsappMessage>(`/admin/whatsapp/conversations/${id}/messages`, json("POST", { text })),
    setMode: (id: number, mode: ConversationMode) => request<WhatsappConversation>(`/admin/whatsapp/conversations/${id}/mode`, json("PUT", { mode })),
    markRead: (id: number) => request<void>(`/admin/whatsapp/conversations/${id}/read`, { method: "POST" }),
    whatsappMetrics: (days: number) => request<WhatsappMetrics>(`/admin/whatsapp/metrics${qs({ days })}`),
    businessDetail: (id: number) => request<AdminBusinessDetail>(`/admin/businesses/${id}`),
    usage: (days = 30) => request<UsageRow[]>(`/admin/usage${qs({ days })}`),
    exportBusiness: async (id: number) => {
      const res = await fetch(`${BASE_URL}/admin/businesses/${id}/export`, { headers: { Authorization: `Bearer ${getToken() ?? ""}` } });
      if (!res.ok) throw new ApiError(res.status, "Não foi possível exportar os dados");
      const url = URL.createObjectURL(await res.blob());
      const link = document.createElement("a");
      link.href = url;
      link.download = `negocio-${id}-lgpd.json`;
      link.click();
      URL.revokeObjectURL(url);
    },
    deactivateBusiness: (id: number, reason: string) => request<void>(`/admin/businesses/${id}/deactivate`, json("POST", { reason })),
    restoreBusiness: (id: number) => request<void>(`/admin/businesses/${id}/restore`, { method: "POST" }),
    impersonate: (id: number, reason: string) => request<ImpersonationStarted>(`/admin/businesses/${id}/impersonate`, json("POST", { reason })),
    impersonations: () => request<ImpersonationSession[]>("/admin/impersonations"),
    revokeImpersonation: (sessionId: string) => request<void>(`/admin/impersonations/${sessionId}/revoke`, { method: "POST" }),
    featureFlags: () => request<FeatureFlagCatalogEntry[]>("/admin/feature-flags"),
    setFlagDefault: (key: string, enabled: boolean) => request<void>(`/admin/feature-flags/${encodeURIComponent(key)}/default`, json("PUT", { enabled })),
    setBusinessFlag: (id: number, key: string, enabled: boolean | null) =>
      request<FeatureFlagState[]>(`/admin/businesses/${id}/feature-flags/${encodeURIComponent(key)}`, json("PUT", { enabled })),
    invoices: (params: { businessId?: number; status?: string; page?: number }) => request<PageResult<AdminInvoiceRow>>(`/admin/billing/invoices${qs(params)}`),
    refunds: (invoiceId: number) => request<RefundView[]>(`/admin/billing/invoices/${invoiceId}/refunds`),
    refund: (invoiceId: number, body: { amount?: number; reason: string; revokeAccess: boolean }, idempotencyKey: string) =>
      request<RefundView>(`/admin/billing/invoices/${invoiceId}/refunds`, { ...json("POST", body), headers: { "Idempotency-Key": idempotencyKey } }),
    dunning: () => request<DunningPolicy>("/admin/billing/dunning"),
    updateDunning: (policy: DunningPolicy) => request<DunningPolicy>("/admin/billing/dunning", json("PUT", policy)),
    runDunning: () => request<DunningRunResult>("/admin/billing/dunning/run", { method: "POST" }),
    diagnostics: () => request<DiagnosticsSnapshot>("/admin/diagnostics"),
    paymentEvents: (status: string, page = 0) => request<PageResult<PaymentEventRow>>(`/admin/payment-events${qs({ status, page })}`),
    replayEvent: (id: number) => request<PaymentEventRow>(`/admin/payment-events/${id}/replay`, { method: "POST" }),
    replayDead: () => request<{ replayed: number }>("/admin/payment-events/replay-dead", { method: "POST" }),
    outbox: (status: string, page = 0) => request<PageResult<OutboxRow>>(`/admin/outbox${qs({ status, page })}`),
    retryOutbox: (id: number) => request<void>(`/admin/outbox/${id}/retry`, { method: "POST" }),
    verifyAudit: () => request<AuditVerification>("/admin/audit/verify"),
  },
  impersonation: {
    end: () => request<void>("/auth/impersonation/end", { method: "POST" }),
  },
  team: {
    list: () => request<UserResponse[]>("/team"),
    create: (body: StaffInput) => request<UserResponse>("/team", json("POST", body)),
    update: (id: number, body: StaffInput) => request<UserResponse>(`/team/${id}`, json("PUT", body)),
    remove: (id: number) => request<void>(`/team/${id}`, { method: "DELETE" }),
    updateMe: (body: ProfileInput) => request<UserResponse>("/team/me", json("PUT", body)),
    // A troca de senha encerra as outras sessões; o token devolvido mantém esta aberta
    changePassword: async (currentPassword: string, newPassword: string) => {
      const res = await request<{ token: string }>("/team/me/password", json("PUT", { currentPassword, newPassword }));
      setToken(res.token);
    },
  },
  clients: {
    search: (search?: string) => request<ClientResponse[]>(`/clients${qs({ search })}`),
    detail: (id: number) => request<ClientDetail>(`/clients/${id}`),
    create: (body: ClientInput) => request<ClientResponse>("/clients", json("POST", body)),
    update: (id: number, body: ClientInput) => request<ClientResponse>(`/clients/${id}`, json("PUT", body)),
    remove: (id: number) => request<void>(`/clients/${id}`, { method: "DELETE" }),
  },
  services: {
    list: () => request<ServiceResponse[]>("/services"),
    create: (body: ServiceInput) => request<ServiceResponse>("/services", json("POST", body)),
    update: (id: number, body: ServiceInput) => request<ServiceResponse>(`/services/${id}`, json("PUT", body)),
    remove: (id: number) => request<void>(`/services/${id}`, { method: "DELETE" }),
  },
  appointments: {
    range: (from: string, to: string, professionalId?: number) =>
      request<ScheduleResponse[]>(`/appointments${qs({ from, to, professionalId })}`),
    create: (body: ScheduleInput) => request<ScheduleResponse>("/appointments", json("POST", body)),
    update: (id: number, body: ScheduleInput) => request<ScheduleResponse>(`/appointments/${id}`, json("PUT", body)),
    changeStatus: (id: number, status: ScheduleStatus) =>
      request<ScheduleResponse>(`/appointments/${id}/status${qs({ status })}`, { method: "PATCH" }),
    remove: (id: number) => request<void>(`/appointments/${id}`, { method: "DELETE" }),
  },
  business: {
    get: () => request<BusinessResponse>("/business"),
    update: (body: BusinessUpdateInput) => request<BusinessResponse>("/business", json("PUT", body)),
    hours: () => request<BusinessHours[]>("/business/hours"),
    updateHours: (body: BusinessHours[]) => request<BusinessHours[]>("/business/hours", json("PUT", body)),
    billing: () => request<Billing>("/business/billing"),
    changePlan: (plan: BusinessPlan) => request<Billing>("/business/billing/plan", json("PUT", { plan })),
    invoices: () => request<Invoice[]>("/business/billing/invoices"),
    billingConfig: () => request<BillingConfig>("/business/billing/config"),
    checkout: (plan: BusinessPlan, method: BillingMethod, document: string | undefined, idempotencyKey: string) =>
      request<CheckoutResult>("/business/billing/checkout", { ...json("POST", { plan, method, document }), headers: { "Idempotency-Key": idempotencyKey } }),
    subscription: () => request<SubscriptionView>("/business/billing/subscription"),
    billingPortal: () => request<{ url: string }>("/business/billing/portal", json("POST")),
    invoiceStatus: (id: number) => request<InvoicePaymentStatus>(`/business/billing/invoices/${id}/status`),
    cancelSubscription: () => request<void>("/business/billing/subscription/cancel", json("POST")),
  },
  memberships: {
    plans: () => request<MembershipPlan[]>("/memberships/plans"),
    createPlan: (body: MembershipPlanInput) => request<MembershipPlan>("/memberships/plans", json("POST", body)),
    updatePlan: (id: number, body: MembershipPlanInput) =>
      request<MembershipPlan>(`/memberships/plans/${id}`, json("PUT", body)),
    removePlan: (id: number) => request<void>(`/memberships/plans/${id}`, { method: "DELETE" }),
    list: () => request<Membership[]>("/memberships"),
    subscribe: (body: MembershipInput) => request<Membership>("/memberships", json("POST", body)),
    pay: (id: number, method: PaymentMethod) => request<Membership>(`/memberships/${id}/payments`, json("POST", { method })),
    cancel: (id: number) => request<Membership>(`/memberships/${id}/cancel`, { method: "POST" }),
  },
  dashboard: (from: string, to: string) => request<Dashboard>(`/dashboard${qs({ from, to })}`),
  public: {
    business: (slug: string) => request<PublicBusiness>(`/public/${encodeURIComponent(slug)}`),
    availability: (slug: string, date: string, serviceIds: number[], professionalId?: number | null) =>
      request<Availability>(`/public/${encodeURIComponent(slug)}/availability${qs({ date, serviceIds, professionalId })}`),
    book: (slug: string, body: PublicBookingInput) =>
      request<PublicBookingResponse>(`/public/${encodeURIComponent(slug)}/bookings`, json("POST", body)),
  },
};
