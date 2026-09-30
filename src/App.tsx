import { lazy, Suspense } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider } from "./lib/auth";
import { ToastProvider } from "./lib/toast";
import { AppShell } from "./components/layout/AppShell";
import { FullScreenLoader, ProtectedRoute, GuestRoute } from "./routes/ProtectedRoute";
import { RoleRoute } from "./routes/RoleRoute";
import { AdminShell } from "./admin/AdminShell";
import { MaintenanceGate } from "./components/layout/MaintenanceGate";

const Landing = lazy(() => import("./pages/Landing"));
const Login = lazy(() => import("./pages/Login"));
const Signup = lazy(() => import("./pages/Signup"));
const PublicBooking = lazy(() => import("./pages/PublicBooking"));
const Terms = lazy(() => import("./pages/Terms"));
const Privacy = lazy(() => import("./pages/Privacy"));
const ForgotPassword = lazy(() => import("./pages/ForgotPassword"));
const Dashboard = lazy(() => import("./pages/Dashboard"));
const Schedules = lazy(() => import("./pages/Schedules"));
const People = lazy(() => import("./pages/People"));
const Services = lazy(() => import("./pages/Services"));
const Team = lazy(() => import("./pages/Team"));
const Club = lazy(() => import("./pages/Club"));
const Settings = lazy(() => import("./pages/Settings"));
const AdminOverview = lazy(() => import("./admin/AdminOverview"));
const AdminAudit = lazy(() => import("./admin/AdminAudit"));
const AdminAlerts = lazy(() => import("./admin/AdminAlerts"));
const AdminUsers = lazy(() => import("./admin/AdminUsers"));
const AdminBusinesses = lazy(() => import("./admin/AdminBusinesses"));
const AdminWhatsapp = lazy(() => import("./admin/AdminWhatsapp"));
const AdminSettings = lazy(() => import("./admin/AdminSettings"));
const AdminSecurity = lazy(() => import("./admin/AdminSecurity"));
const AdminBilling = lazy(() => import("./admin/AdminBilling"));
const AdminOperations = lazy(() => import("./admin/AdminOperations"));

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <MaintenanceGate>
        <Suspense fallback={<FullScreenLoader />}>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/agendar/:slug" element={<PublicBooking />} />
          <Route path="/termos" element={<Terms />} />
          <Route path="/privacidade" element={<Privacy />} />

          <Route element={<GuestRoute />}>
            <Route path="/entrar" element={<Login />} />
            <Route path="/criar-conta" element={<Signup />} />
            <Route path="/recuperar-senha" element={<ForgotPassword />} />
          </Route>

          <Route element={<ProtectedRoute />}>
            <Route path="/admin" element={<AdminShell />}>
              <Route index element={<AdminOverview />} />
              <Route path="auditoria" element={<AdminAudit />} />
              <Route path="alertas" element={<AdminAlerts />} />
              <Route path="usuarios" element={<AdminUsers />} />
              <Route path="negocios" element={<AdminBusinesses />} />
              <Route path="cobranca" element={<AdminBilling />} />
              <Route path="operacoes" element={<AdminOperations />} />
              <Route path="whatsapp" element={<AdminWhatsapp />} />
              <Route path="configuracoes" element={<AdminSettings />} />
              <Route path="seguranca" element={<AdminSecurity />} />
            </Route>
            <Route path="/app" element={<AppShell />}>
              <Route index element={<Dashboard />} />
              <Route path="agenda" element={<Schedules />} />
              <Route path="clientes" element={<People />} />
              <Route path="servicos" element={<Services />} />
              <Route path="configuracoes" element={<Settings />} />
              <Route element={<RoleRoute allow={["OWNER"]} />}>
                <Route path="equipe" element={<Team />} />
                <Route path="clube" element={<Club />} />
              </Route>
            </Route>
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        </Suspense>
        </MaintenanceGate>
      </AuthProvider>
    </ToastProvider>
  );
}
