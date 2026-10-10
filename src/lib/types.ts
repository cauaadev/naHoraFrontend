export type UserRole = "SUPER_ADMIN" | "OWNER" | "PROFESSIONAL" | "CLIENT";

export type ScheduleStatus = "PENDENTE" | "CONFIRMADO" | "CANCELADO" | "CONCLUIDO" | "FALTOU";
export type ScheduleSource = "INTERNO" | "ONLINE";

export type BusinessSegment =
  | "BARBEARIA"
  | "SALAO"
  | "ESTETICA"
  | "MANICURE"
  | "SOBRANCELHA"
  | "TATUAGEM"
  | "PET"
  | "FITNESS"
  | "OUTRO";

export type BusinessPlan = "ESSENCIAL" | "PROFISSIONAL" | "PREMIUM";
export type SubscriptionStatus = "TRIAL" | "ACTIVE" | "PAST_DUE" | "SUSPENDED" | "CANCELED";
export type MembershipStatus = "ACTIVE" | "PAST_DUE" | "CANCELED";
export type PaymentMethod = "PIX" | "CARTAO" | "DINHEIRO" | "BOLETO";

export interface UserResponse {
  id: number;
  name: string;
  telefone: string;
  email: string | null;
  role: UserRole;
  bookable: boolean;
  active: boolean;
  commissionPercent: number | null;
  totpEnabled: boolean;
  mustResetPassword: boolean;
  emailVerified: boolean;
}

export interface BusinessResponse {
  id: number;
  name: string;
  slug: string;
  segment: BusinessSegment;
  phone: string | null;
  email: string | null;
  address: string | null;
  city: string | null;
  description: string | null;
  brandColor: string;
  bookingEnabled: boolean;
  slotIntervalMinutes: number;
  minAdvanceMinutes: number;
  plan: BusinessPlan;
  subscriptionStatus: SubscriptionStatus;
  trialEndsAt: string | null;
  trialDaysLeft: number;
}

export interface AuthResponse {
  token: string | null;
  user: UserResponse;
  business: BusinessResponse;
  mfaRequired: boolean;
  mfaToken: string | null;
}

export interface LoginRequest {
  login: string;
  password: string;
}

export interface SignupRequest {
  businessName: string;
  segment: BusinessSegment;
  ownerName: string;
  email: string;
  telefone: string;
  password: string;
  acceptTerms: boolean;
}

export interface Invoice {
  id: number;
  plan: BusinessPlan | null;
  status: string;
  value: number;
  dueDate: string;
  paidAt: string | null;
  invoiceUrl: string | null;
  billingType: string | null;
}

export type BillingMethod = "CARD" | "BOLETO" | "PIX";

export interface BillingConfig {
  provider: "stripe";
  available: boolean;
  methods: BillingMethod[];
}

export interface CheckoutResult {
  url: string;
  method: BillingMethod;
}

export interface SubscriptionView {
  status: SubscriptionStatus;
  plan: BusinessPlan;
  pendingPlan: BusinessPlan | null;
  billingMethod: BillingMethod | null;
  currentPeriodEnd: string | null;
  cancelAtPeriodEnd: boolean;
  portal: boolean;
  pixPayUrl: string | null;
}

export interface InvoicePaymentStatus {
  invoiceId: number;
  status: string;
  paid: boolean;
}

export interface StaffInput {
  name: string;
  telefone: string;
  email: string;
  password?: string;
  role: Exclude<UserRole, "CLIENT">;
  bookable: boolean;
  active?: boolean;
  commissionPercent: number | null;
}

export interface ProfileInput {
  name: string;
  telefone: string;
  email: string;
  currentPassword?: string;
}

export interface ServiceResponse {
  id: number;
  name: string;
  price: number;
  durationMinutes: number;
  description: string | null;
  active: boolean;
}

export interface ServiceInput {
  name: string;
  price: number;
  durationMinutes: number;
  description?: string;
  active?: boolean;
}

export interface ServiceSummary {
  id: number;
  name: string;
}

export interface ScheduleResponse {
  id: number;
  clientId: number;
  clientName: string;
  clientTelefone: string;
  professionalId: number;
  professionalName: string;
  services: ServiceSummary[];
  status: ScheduleStatus;
  source: ScheduleSource;
  startAt: string;
  endAt: string;
  totalPrice: number;
  notes: string | null;
  coveredByMembership: boolean;
}

export interface ScheduleInput {
  clientId: number;
  professionalId: number;
  serviceIds: number[];
  startAt: string;
  notes?: string;
  useMembership?: boolean;
}

export interface ClientResponse {
  id: number;
  name: string;
  telefone: string;
  notes: string | null;
  createdAt: string | null;
  visits: number;
  noShows: number;
  totalSpent: number;
  lastVisit: string | null;
  nextVisit: string | null;
  membershipPlanName: string | null;
  membershipStatus: MembershipStatus | null;
}

export interface ClientInput {
  name: string;
  telefone: string;
  notes?: string;
}

export interface ClientDetail {
  client: ClientResponse;
  history: ScheduleResponse[];
}

export interface BusinessHours {
  dayOfWeek: number;
  openTime: string | null;
  closeTime: string | null;
  closed: boolean;
}

export interface BusinessUpdateInput {
  name: string;
  slug: string;
  segment: BusinessSegment;
  phone: string;
  email: string;
  address: string;
  city: string;
  description: string;
  brandColor: string;
  bookingEnabled: boolean;
  slotIntervalMinutes: number;
  minAdvanceMinutes: number;
}

export interface PlanOption {
  plan: BusinessPlan;
  monthlyPrice: number;
  maxProfessionals: number | null;
  membershipEnabled: boolean;
}

export interface Billing {
  plan: BusinessPlan;
  subscriptionStatus: SubscriptionStatus;
  trialEndsAt: string | null;
  trialDaysLeft: number;
  monthlyPrice: number;
  professionalsUsed: number;
  professionalsLimit: number | null;
  plans: PlanOption[];
}

export interface MembershipPlan {
  id: number;
  name: string;
  description: string | null;
  price: number;
  monthlyCredits: number | null;
  services: ServiceSummary[];
  active: boolean;
  activeMembers: number;
}

export interface MembershipPlanInput {
  name: string;
  description?: string;
  price: number;
  monthlyCredits: number | null;
  serviceIds: number[];
  active?: boolean;
}

export interface Membership {
  id: number;
  clientId: number;
  clientName: string;
  clientTelefone: string;
  planId: number;
  planName: string;
  price: number;
  status: MembershipStatus;
  startedAt: string;
  nextChargeDate: string;
  creditsUsed: number;
  creditsRemaining: number | null;
  monthlyCredits: number | null;
}

export interface MembershipInput {
  clientId: number;
  planId: number;
  paidNow: boolean;
  paymentMethod?: PaymentMethod;
}

export interface Dashboard {
  from: string;
  to: string;
  revenue: number;
  previousRevenue: number;
  appointments: number;
  previousAppointments: number;
  completed: number;
  noShows: number;
  noShowRate: number;
  canceled: number;
  averageTicket: number;
  newClients: number;
  activeMembers: number;
  membershipMrr: number;
  membershipReceived: number;
  onlineBookings: number;
  series: { date: string; revenue: number; appointments: number }[];
  topServices: { id: number; name: string; count: number; revenue: number }[];
  professionals: { id: number; name: string; appointments: number; revenue: number; commission: number }[];
  today: ScheduleResponse[];
}

export interface PublicBusiness {
  name: string;
  slug: string;
  segment: BusinessSegment;
  description: string | null;
  address: string | null;
  city: string | null;
  phone: string | null;
  brandColor: string;
  bookingEnabled: boolean;
  services: ServiceResponse[];
  professionals: { id: number; name: string }[];
  hours: BusinessHours[];
}

export interface Availability {
  date: string;
  durationMinutes: number;
  slots: { time: string; professionalIds: number[] }[];
}

export interface PublicBookingInput {
  name: string;
  telefone: string;
  serviceIds: number[];
  professionalId: number | null;
  startAt: string;
  notes?: string;
}

export interface PublicBookingResponse {
  id: number;
  businessName: string;
  businessPhone: string | null;
  professionalName: string;
  services: string[];
  startAt: string;
  endAt: string;
  totalPrice: number;
}

export type AuditAction =
  | "USER_LOGIN" | "USER_LOGIN_FAILED" | "USER_SIGNUP" | "MFA_ENABLED" | "MFA_DISABLED" | "MFA_FAILED" | "PASSWORD_CHANGED"
  | "DATA_CREATE" | "DATA_UPDATE" | "DATA_DELETE" | "STATUS_CHANGE" | "CONFIG_CHANGE" | "PLAN_CHANGE" | "PAYMENT_RECORDED"
  | "ONLINE_BOOKING" | "ADMIN_USER_BLOCKED" | "ADMIN_USER_UNBLOCKED" | "ADMIN_ROLE_CHANGED" | "ADMIN_PASSWORD_RESET_FORCED"
  | "ADMIN_BUSINESS_STATUS" | "ADMIN_SETTINGS_CHANGED" | "ADMIN_EXPORT" | "ACCESS_DENIED";

export interface PageResult<T> {
  items: T[];
  total: number;
  page: number;
  size: number;
}

export interface AdminOverview {
  businesses: number;
  activeBusinesses: number;
  users: number;
  activeUsers15m: number;
  requestsLastMinute: number;
  requestsLastHour: number;
  errorRate4xx: number;
  errorRate5xx: number;
  averageLatencyMs: number | null;
  openAlerts: number;
  requestsPerMinute: { minute: string; requests: number; errors: number }[];
  topErrorPaths: { path: string; count: number }[];
  system: { processCpu: number; systemCpu: number; heapUsedMb: number; heapMaxMb: number; availableProcessors: number; uptimeSeconds: number; javaVersion: string };
}

export interface AuditEntry {
  id: number;
  createdAt: string;
  userId: number | null;
  userEmail: string | null;
  businessId: number | null;
  action: AuditAction;
  entityType: string | null;
  entityId: string | null;
  payloadBefore: string | null;
  payloadAfter: string | null;
  ipAddress: string | null;
  userAgent: string | null;
}

export interface SecurityAlert {
  id: number;
  createdAt: string;
  type: string;
  severity: "HIGH" | "MEDIUM" | "LOW";
  ipAddress: string | null;
  subject: string | null;
  detail: string;
  resolved: boolean;
}

export interface AdminUserRow {
  id: number;
  name: string;
  email: string | null;
  telefone: string;
  role: UserRole;
  active: boolean;
  totpEnabled: boolean;
  mustResetPassword: boolean;
  lastLoginAt: string | null;
  lastLoginIp: string | null;
  lastSeenAt: string | null;
  lastSeenIp: string | null;
  businessId: number;
  businessName: string;
}

export interface AdminBusinessRow {
  id: number;
  name: string;
  slug: string;
  segment: BusinessSegment;
  plan: BusinessPlan;
  subscriptionStatus: SubscriptionStatus;
  trialEndsAt: string | null;
  staff: number;
  clients: number;
  createdAt: string;
  deletedAt: string | null;
  pastDueSince: string | null;
}

export interface TenantUsage {
  businessId: number;
  requestsLast30Days: number;
  appointmentsThisMonth: number;
  appointmentsTotal: number;
  clients: number;
  staff: number;
  services: number;
  records: number;
  estimatedBytes: number;
}

export interface FeatureFlagState {
  key: string;
  description: string;
  enabled: boolean;
  overridden: boolean;
  globalDefault: boolean;
}

export interface FeatureFlagCatalogEntry {
  key: string;
  description: string;
  globalDefault: boolean;
  enabledOverrides: number;
  disabledOverrides: number;
}

export interface ImpersonationSession {
  id: string;
  adminId: number;
  businessId: number;
  targetUserId: number;
  reason: string;
  createdAt: string;
  expiresAt: string;
  revokedAt: string | null;
  active: boolean;
}

export interface ImpersonationStarted {
  token: string;
  sessionId: string;
  expiresAt: string;
  businessId: number;
  businessName: string;
  targetName: string;
}

export interface AdminBusinessDetail {
  id: number;
  usage: TenantUsage;
  flags: FeatureFlagState[];
  impersonations: ImpersonationSession[];
}

export interface UsageRow {
  businessId: number;
  businessName: string;
  requests: number;
  appointments: number;
  clients: number;
}

export interface AdminInvoiceRow {
  id: number;
  businessId: number;
  businessName: string;
  provider: string;
  providerPaymentId: string;
  plan: BusinessPlan | null;
  status: string;
  value: number;
  refunded: number;
  dueDate: string;
  paidAt: string | null;
  billingType: string | null;
}

export interface RefundView {
  id: number;
  invoiceId: number;
  amount: number;
  reason: string;
  adminUserId: number;
  providerRefundId: string | null;
  status: string;
  createdAt: string;
}

export interface DunningPolicy {
  reminderDays: number[];
  suspendAfterDays: number;
  cancelAfterDays: number;
}

export interface DunningRunResult {
  evaluated: number;
  reminders: number;
  suspended: number;
  canceled: number;
  failures: number;
}

export interface DiagnosticsFact {
  label: string;
  value: string;
  tone: "ok" | "warn" | "error" | "muted";
}

export interface DiagnosticsComponent {
  name: string;
  title: string;
  status: "ok" | "degraded" | "blocked";
  summary: string;
  facts: DiagnosticsFact[];
  action: string | null;
}

export interface DiagnosticsQueue {
  name: string;
  pending: number;
  failed: number;
  dead: number;
  oldestPendingMinutes: number | null;
  processedLastHour: number;
}

export interface DiagnosticsSnapshot {
  checkedAt: string;
  components: DiagnosticsComponent[];
  queues: DiagnosticsQueue[];
  activeImpersonations: number;
}

export interface PaymentEventRow {
  id: number;
  provider: string;
  eventType: string;
  eventId: string;
  status: string;
  attempts: number;
  lastError: string | null;
  receivedAt: string;
  processedAt: string | null;
}

export interface OutboxRow {
  id: number;
  recipient: string;
  subject: string;
  status: string;
  attempts: number;
  lastError: string | null;
  createdAt: string;
  nextAttemptAt: string;
}

export interface AdminInsights {
  revenue: {
    mrr: number;
    arpu: number;
    atRisk: number;
    receivedThisMonth: number;
    receivedLastMonth: number;
    refundedThisMonth: number;
  };
  customers: {
    paying: number;
    trialing: number;
    trialsEndingSoon: number;
    trialsExpired: number;
    pastDue: number;
    suspended: number;
    canceledLast30Days: number;
    signupsLast7Days: number;
    signupsLast30Days: number;
    conversionRate: number | null;
    payingByPlan: Record<BusinessPlan, number>;
  };
  usage: {
    appointmentsToday: number;
    appointmentsLast7Days: number;
    onlineBookingsLast7Days: number;
    activeTenantsLast7Days: number;
  };
  operations: {
    deadWebhooks: number;
    failedWebhooks: number;
    failedEmails: number;
    pendingEmails: number;
    activeSupportSessions: number;
    highAlerts: number;
    emailDelivering: boolean;
  };
  signupsPerDay: { day: string; count: number }[];
  attention: { severity: "high" | "medium" | "info"; title: string; detail: string; link: string | null }[];
}

export interface AuditVerification {
  checked: number;
  intact: boolean;
  firstBrokenId: number | null;
  reason: string | null;
  anchorId: number | null;
}

export interface AdminSettings {
  maintenanceMode: boolean;
  maintenanceMessage: string;
  integrations: Record<string, string | null>;
  aiProviders: string[];
  webhookPath: string;
}

export type ConversationMode = "BOT" | "HUMAN";

export interface WhatsappConversation {
  id: number;
  phone: string;
  contactName: string | null;
  mode: ConversationMode;
  unreadCount: number;
  lastMessageAt: string | null;
  lastMessageText: string | null;
  withinReplyWindow: boolean;
}

export interface WhatsappMessage {
  id: number;
  direction: "INBOUND" | "OUTBOUND";
  senderName: string | null;
  body: string;
  aiProvider: string | null;
  status: "RECEIVED" | "SENT" | "DELIVERED" | "READ" | "FAILED";
  latencyMs: number | null;
  error: string | null;
  createdAt: string;
}

export interface WhatsappMetrics {
  days: { date: string; inbound: number; outbound: number }[];
  inbound: number;
  outbound: number;
  conversations: number;
  humanHandoffs: number;
  botResolutionRate: number;
  deliveryRate: number;
  averageAiLatencyMs: number | null;
  providers: Record<string, number>;
}

export interface WhatsappStatus {
  configured: boolean;
  connected: boolean;
  phoneNumber: string | null;
  verifiedName: string | null;
  qualityRating: string | null;
  error: string | null;
}
