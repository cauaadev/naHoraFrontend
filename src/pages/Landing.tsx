import { useState } from "react";
import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  BarChart3,
  CalendarDays,
  Check,
  CreditCard,
  LayoutGrid,
  MessageCircle,
  Percent,
  Settings,
  Smartphone,
  Tag,
  UserRound,
  UserX,
  Users,
} from "lucide-react";
import { useAuth } from "../lib/auth";
import { BRAND } from "../lib/brand";
import { PLAN_INFO } from "../lib/labels";
import type { BusinessPlan } from "../lib/types";
import { Logo } from "../components/ui/Logo";
import { Tabs } from "../components/ui/Tabs";

const PRICES: Record<BusinessPlan, number> = { ESSENCIAL: 97, PROFISSIONAL: 197, PREMIUM: 297 };

export default function Landing() {
  const { status } = useAuth();
  const logged = status === "authenticated";

  return (
    <div className="min-h-screen bg-surface-card text-ink">
      <Header logged={logged} />
      <Hero logged={logged} />
      <Features />
      <MoreFeatures />
      <Pricing />
      <Faq />
      <Cta />
      <Footer />
    </div>
  );
}

function Container({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`mx-auto max-w-6xl px-5 sm:px-8 ${className}`}>{children}</div>;
}

function Header({ logged }: { logged: boolean }) {
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-surface-card/90 backdrop-blur">
      <Container className="flex h-14 items-center justify-between">
        <div className="flex items-center gap-8">
          <Link to="/" aria-label={`${BRAND.name}, página inicial`} className="focus-ring rounded"><Logo /></Link>
          <nav className="hidden items-center gap-6 text-[13px] text-ink-soft md:flex">
            <a href="#recursos" className="hover:text-ink">Recursos</a>
            <a href="#precos" className="hover:text-ink">Preços</a>
            <a href="#duvidas" className="hover:text-ink">Dúvidas</a>
          </nav>
        </div>
        <div className="flex items-center gap-1">
          {logged ? (
            <Link to="/app" className="inline-flex h-8 items-center rounded bg-ink px-3 text-[13px] font-medium text-white hover:bg-ink/85">Abrir painel</Link>
          ) : (
            <>
              <Link to="/entrar" className="inline-flex h-8 items-center rounded px-3 text-[13px] font-medium text-ink-soft hover:text-ink">Entrar</Link>
              <Link to="/criar-conta" className="inline-flex h-8 items-center rounded bg-ink px-3 text-[13px] font-medium text-white hover:bg-ink/85">Criar conta</Link>
            </>
          )}
        </div>
      </Container>
    </header>
  );
}

function Hero({ logged }: { logged: boolean }) {
  return (
    <section className="border-b border-line">
      <Container className="pb-16 pt-16 sm:pt-24">
        <div className="max-w-2xl">
          <p className="text-[13px] font-medium text-brand-600">Para negócios que atendem com hora marcada</p>
          <h1 className="mt-3 text-[38px] font-semibold leading-[1.1] tracking-tight sm:text-5xl">
            Agenda, clientes e financeiro do seu negócio em um só lugar.
          </h1>
          <p className="mt-5 max-w-xl text-base leading-relaxed text-ink-soft sm:text-lg">
            Seus clientes agendam sozinhos por um link. Você acompanha a agenda da equipe, confirma pelo WhatsApp, vende planos mensais e sabe
            quanto entrou no fim do mês.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link to={logged ? "/app" : "/criar-conta"} className="inline-flex h-10 items-center gap-2 rounded bg-ink px-4 text-sm font-medium text-white hover:bg-ink/85">
              {logged ? "Abrir painel" : "Começar teste grátis"} <ArrowRight size={15} />
            </Link>
            <a href="#precos" className="inline-flex h-10 items-center rounded border border-line-strong px-4 text-sm font-medium shadow-xs hover:bg-surface">Ver preços</a>
          </div>
          <p className="mt-4 text-[13px] text-ink-muted">14 dias grátis. Sem cartão de crédito. Cancele quando quiser.</p>
        </div>

        <div className="mt-14">
          <AppPreview />
        </div>

        <p className="mt-10 text-[13px] text-ink-muted">
          Feito para barbearias, salões, estética, manicure, design de sobrancelha, tatuagem, pet shops e estúdios.
        </p>
      </Container>
    </section>
  );
}

const PREVIEW_APPTS = [
  { col: 0, start: 0, len: 2, name: "Pedro Almeida", svc: "Corte + barba", bar: "bg-brand-500" },
  { col: 0, start: 3, len: 1, name: "Lucas Rocha", svc: "Corte", bar: "bg-sky-500" },
  { col: 0, start: 5, len: 2, name: "André Costa", svc: "Corte + barba", bar: "bg-sky-500" },
  { col: 1, start: 1, len: 1, name: "Rafael Lima", svc: "Barba", bar: "bg-brand-500" },
  { col: 1, start: 2, len: 2, name: "João Pereira", svc: "Luzes", bar: "bg-sky-500" },
  { col: 1, start: 6, len: 1, name: "Marcos Dias", svc: "Corte", bar: "bg-amber-500" },
  { col: 2, start: 0, len: 1, name: "Bruno Santos", svc: "Sobrancelha", bar: "bg-brand-500" },
  { col: 2, start: 4, len: 2, name: "Felipe Ramos", svc: "Corte + barba", bar: "bg-sky-500" },
];

function AppPreview() {
  const nav = [
    { icon: LayoutGrid, label: "Painel" },
    { icon: CalendarDays, label: "Agenda", active: true },
    { icon: UserRound, label: "Clientes" },
    { icon: Tag, label: "Serviços" },
    { icon: CreditCard, label: "Assinaturas" },
    { icon: Users, label: "Equipe" },
    { icon: Settings, label: "Configurações" },
  ];
  const hours = ["09:00", "09:30", "10:00", "10:30", "11:00", "11:30", "12:00", "12:30"];
  const pros = ["Diego", "Thiago", "Carla"];
  const row = 34;

  return (
    <div className="overflow-hidden rounded-xl border border-line bg-surface shadow-frame">
      <div className="flex h-8 items-center gap-1.5 border-b border-line bg-surface px-3">
        <span className="h-2.5 w-2.5 rounded-full bg-line-strong" />
        <span className="h-2.5 w-2.5 rounded-full bg-line-strong" />
        <span className="h-2.5 w-2.5 rounded-full bg-line-strong" />
      </div>
      <div className="flex">
        <aside className="hidden w-48 shrink-0 border-r border-line p-3 md:block">
          <div className="mb-3 flex items-center gap-2 rounded border border-line bg-surface-card px-2 py-1.5">
            <span className="flex h-5 w-5 items-center justify-center rounded-sm bg-ink text-2xs font-semibold text-white">B</span>
            <span className="truncate text-xs font-medium">Barbearia Central</span>
          </div>
          {nav.map((n) => (
            <div key={n.label} className={`flex h-7 items-center gap-2 rounded px-2 text-xs ${n.active ? "bg-ink/[0.06] font-medium text-ink" : "text-ink-soft"}`}>
              <n.icon size={13} /> {n.label}
            </div>
          ))}
        </aside>
        <div className="min-w-0 flex-1 bg-surface-card p-4 sm:p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold">Agenda</p>
              <p className="text-2xs text-ink-muted">8 atendimentos · R$ 520,00 previstos</p>
            </div>
            <span className="rounded bg-ink px-2.5 py-1 text-2xs font-medium text-white">Novo agendamento</span>
          </div>
          <div className="mt-4 overflow-hidden rounded-lg border border-line">
            <div className="flex border-b border-line">
              <div className="w-12 shrink-0 border-r border-line" />
              {pros.map((p) => (
                <div key={p} className="flex flex-1 items-center gap-1.5 border-r border-line px-2 py-2 last:border-r-0">
                  <span className="flex h-5 w-5 items-center justify-center rounded-full border border-line bg-surface-sunken text-[9px] font-medium text-ink-soft">{p[0]}</span>
                  <span className="text-xs font-medium">{p}</span>
                </div>
              ))}
            </div>
            <div className="flex">
              <div className="w-12 shrink-0 border-r border-line">
                {hours.map((h) => (
                  <div key={h} className="text-right text-[9px] text-ink-muted num" style={{ height: row, paddingRight: 6, paddingTop: 2 }}>{h}</div>
                ))}
              </div>
              {pros.map((_, col) => (
                <div key={col} className="relative flex-1 border-r border-line last:border-r-0" style={{ height: row * hours.length }}>
                  {hours.map((h, i) => (
                    <div key={h} className={`absolute inset-x-0 border-t ${i % 2 ? "border-dashed border-line/70" : "border-line"}`} style={{ top: i * row }} />
                  ))}
                  {PREVIEW_APPTS.filter((a) => a.col === col).map((a) => (
                    <div key={a.name} className="absolute inset-x-1 overflow-hidden rounded border border-line bg-surface-card pl-2.5 pr-1 shadow-xs" style={{ top: a.start * row + 2, height: a.len * row - 4 }}>
                      <span className={`absolute inset-y-0 left-0 w-[3px] ${a.bar}`} />
                      <p className="truncate pt-0.5 text-[10px] font-medium">{a.name}</p>
                      {a.len > 1 && <p className="truncate text-[9px] text-ink-muted">{a.svc}</p>}
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function FeatureRow({ eyebrow, title, text, bullets, preview, reverse }: {
  eyebrow: string; title: string; text: string; bullets: string[]; preview: ReactNode; reverse?: boolean;
}) {
  return (
    <div className="grid items-center gap-10 py-16 lg:grid-cols-2 lg:gap-16">
      <div className={reverse ? "lg:order-2" : ""}>
        <p className="text-[13px] font-medium text-brand-600">{eyebrow}</p>
        <h3 className="mt-2 text-2xl font-semibold tracking-tight sm:text-[28px]">{title}</h3>
        <p className="mt-3 text-[15px] leading-relaxed text-ink-soft">{text}</p>
        <ul className="mt-5 space-y-2">
          {bullets.map((b) => (
            <li key={b} className="flex items-start gap-2.5 text-sm text-ink-soft">
              <Check size={15} className="mt-0.5 shrink-0 text-ink" /> {b}
            </li>
          ))}
        </ul>
      </div>
      <div className={reverse ? "lg:order-1" : ""}>{preview}</div>
    </div>
  );
}

function Features() {
  return (
    <section id="recursos" className="border-b border-line">
      <Container className="divide-y divide-line">
        <FeatureRow
          eyebrow="Agendamento online"
          title="Seus clientes marcam sozinhos, a qualquer hora."
          text="Cada negócio ganha uma página com serviços, profissionais e os horários realmente livres. O horário cai direto na agenda da equipe."
          bullets={["Respeita o expediente e a duração de cada serviço", "Evita dois clientes no mesmo horário", "Link para Instagram, Google e WhatsApp"]}
          preview={<BookingPreview />}
        />
        <FeatureRow
          reverse
          eyebrow="Assinaturas"
          title="Receita previsível com planos mensais."
          text="Venda pacotes como corte ilimitado ou duas sessões por mês. O sistema controla créditos, vencimentos e mostra quem está com o pagamento atrasado."
          bullets={["Créditos por mês ou uso ilimitado", "Registro de pagamento por Pix, cartão ou dinheiro", "Cobrança do atrasado com mensagem pronta"]}
          preview={<MembersPreview />}
        />
        <FeatureRow
          eyebrow="Painel"
          title="Saiba quanto entrou e para onde vai o seu tempo."
          text="Faturamento, ticket médio, taxa de faltas, serviços mais vendidos e a comissão de cada profissional no período que você escolher."
          bullets={["Comparação com o período anterior", "Comissão calculada por profissional", "Histórico completo de cada cliente"]}
          preview={<StatsPreview />}
        />
      </Container>
    </section>
  );
}

function PreviewFrame({ children }: { children: ReactNode }) {
  return <div className="rounded-xl border border-line bg-surface p-4 sm:p-6">{children}</div>;
}

function BookingPreview() {
  const times = ["09:00", "09:30", "10:30", "11:00", "14:00", "14:30", "15:30", "16:00"];
  return (
    <PreviewFrame>
      <div className="mx-auto max-w-sm rounded-lg border border-line bg-surface-card p-4 shadow-xs">
        <div className="flex items-center gap-2.5 border-b border-line pb-3">
          <span className="flex h-8 w-8 items-center justify-center rounded-md bg-brand-600 text-sm font-semibold text-white">S</span>
          <div>
            <p className="text-[13px] font-semibold">Studio Bella</p>
            <p className="text-2xs text-ink-muted">Manicure · São Paulo</p>
          </div>
        </div>
        <p className="mt-3 text-xs font-medium">Quinta, 12 de junho</p>
        <div className="mt-2 grid grid-cols-4 gap-1.5">
          {times.map((t, i) => (
            <span key={t} className={`rounded border py-1.5 text-center text-2xs font-medium num ${i === 4 ? "border-brand-600 bg-brand-600 text-white" : "border-line-strong"}`}>{t}</span>
          ))}
        </div>
        <div className="mt-3 flex items-center justify-between border-t border-line pt-3">
          <span className="text-2xs text-ink-muted">Mão + pé · 1h30 · <span className="text-ink num">R$ 70,00</span></span>
          <span className="rounded bg-brand-600 px-2.5 py-1 text-2xs font-medium text-white">Continuar</span>
        </div>
      </div>
    </PreviewFrame>
  );
}

function MembersPreview() {
  const rows = [
    { n: "Rafael Moura", p: "Corte ilimitado", c: "Ilimitado", s: "Em dia", dot: "bg-brand-500" },
    { n: "Juliana Alves", p: "2 manicures/mês", c: "1 de 2", s: "Em dia", dot: "bg-brand-500" },
    { n: "Carlos Mendes", p: "Corte ilimitado", c: "Ilimitado", s: "Atrasada", dot: "bg-amber-500" },
    { n: "Beatriz Lima", p: "Design mensal", c: "0 de 1", s: "Em dia", dot: "bg-brand-500" },
  ];
  return (
    <PreviewFrame>
      <div className="overflow-hidden rounded-lg border border-line bg-surface-card shadow-xs">
        <div className="grid grid-cols-3 divide-x divide-line border-b border-line">
          {[["Receita mensal", "R$ 4.780"], ["Em dia", "46"], ["Atrasadas", "3"]].map(([l, v]) => (
            <div key={l} className="px-3 py-2.5">
              <p className="text-2xs text-ink-muted">{l}</p>
              <p className="text-sm font-semibold num">{v}</p>
            </div>
          ))}
        </div>
        <table className="w-full text-2xs sm:text-xs">
          <tbody className="divide-y divide-line">
            {rows.map((r) => (
              <tr key={r.n}>
                <td className="px-3 py-2 font-medium">{r.n}</td>
                <td className="px-3 py-2 text-ink-soft">{r.p}</td>
                <td className="px-3 py-2 text-ink-soft num">{r.c}</td>
                <td className="px-3 py-2">
                  <span className="inline-flex items-center gap-1.5 rounded border border-line px-1.5 py-0.5 text-ink-soft"><span className={`h-1.5 w-1.5 rounded-full ${r.dot}`} />{r.s}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </PreviewFrame>
  );
}

function StatsPreview() {
  const bars = [30, 42, 36, 55, 48, 62, 40, 58, 66, 52, 71, 64, 78, 70];
  return (
    <PreviewFrame>
      <div className="overflow-hidden rounded-lg border border-line bg-surface-card shadow-xs">
        <div className="grid grid-cols-2 divide-x divide-line border-b border-line sm:grid-cols-4">
          {[["Faturamento", "R$ 18.420", "+12%"], ["Atendimentos", "312", "+8%"], ["Ticket médio", "R$ 59,03", ""], ["Faltas", "3,1%", "−2%"]].map(([l, v, d]) => (
            <div key={l} className="px-3 py-2.5">
              <p className="text-2xs text-ink-muted">{l}</p>
              <p className="text-sm font-semibold num">{v} {d && <span className="text-2xs font-medium text-brand-600">{d}</span>}</p>
            </div>
          ))}
        </div>
        <div className="flex h-32 items-end gap-1 p-4">
          {bars.map((b, i) => (
            <div key={i} className={`flex-1 rounded-t-[2px] ${i === bars.length - 3 ? "bg-ink" : "bg-brand-500/80"}`} style={{ height: `${b}%` }} />
          ))}
        </div>
      </div>
    </PreviewFrame>
  );
}

function MoreFeatures() {
  const items = [
    { icon: MessageCircle, title: "Mensagens no WhatsApp", text: "Confirmação, lembrete e agradecimento com texto pronto, a um clique." },
    { icon: UserX, title: "Controle de faltas", text: "Registre quem faltou e acompanhe a taxa de faltas de cada período." },
    { icon: Percent, title: "Comissões", text: "Defina o percentual de cada profissional e veja o valor no painel." },
    { icon: Users, title: "Equipe com permissões", text: "Profissionais veem a própria agenda. O dono vê tudo." },
    { icon: BarChart3, title: "Relatórios por período", text: "Serviços mais vendidos, receita e novos clientes." },
    { icon: Smartphone, title: "Funciona no celular", text: "Sem instalar nada. Abra no navegador do celular ou do computador." },
  ];
  return (
    <section className="border-b border-line bg-surface">
      <Container className="py-16">
        <h2 className="max-w-lg text-2xl font-semibold tracking-tight">E o que mais você precisa no dia a dia.</h2>
        <div className="mt-10 grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((f) => (
            <div key={f.title}>
              <f.icon size={18} className="text-ink" strokeWidth={1.8} />
              <p className="mt-3 text-sm font-medium">{f.title}</p>
              <p className="mt-1 text-[13px] leading-relaxed text-ink-soft">{f.text}</p>
            </div>
          ))}
        </div>
      </Container>
    </section>
  );
}

function Pricing() {
  const [cycle, setCycle] = useState<"monthly" | "annual">("monthly");
  const plans: BusinessPlan[] = ["ESSENCIAL", "PROFISSIONAL", "PREMIUM"];
  return (
    <section id="precos" className="border-b border-line">
      <Container className="py-16">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight">Preços</h2>
            <p className="mt-2 text-[15px] text-ink-soft">Todos os planos incluem agendamento online, WhatsApp e suporte. Sem taxa de adesão.</p>
          </div>
          <Tabs id="cycle" label="Ciclo de cobrança" value={cycle} onChange={setCycle} tabs={[{ value: "monthly", label: "Mensal" }, { value: "annual", label: "Anual (2 meses grátis)" }]} />
        </div>
        <div className="mt-10 grid overflow-hidden rounded-xl border border-line lg:grid-cols-3">
          {plans.map((p, i) => {
            const info = PLAN_INFO[p];
            const price = cycle === "annual" ? Math.round((PRICES[p] * 10) / 12) : PRICES[p];
            return (
              <div key={p} className={`flex flex-col p-6 ${i > 0 ? "border-t border-line lg:border-l lg:border-t-0" : ""} ${info.highlight ? "bg-surface" : ""}`}>
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold">{info.name}</h3>
                  {info.highlight && <span className="rounded border border-line-strong bg-surface-card px-1.5 py-0.5 text-2xs font-medium text-ink-soft">Mais escolhido</span>}
                </div>
                <p className="mt-1 min-h-[40px] text-[13px] text-ink-soft">{info.description}</p>
                <p className="mt-5 flex items-baseline gap-1">
                  <span className="text-3xl font-semibold tracking-tight num">R$ {price}</span>
                  <span className="text-[13px] text-ink-muted">/mês</span>
                </p>
                <p className="h-5 text-xs text-ink-muted">{cycle === "annual" ? `R$ ${PRICES[p] * 10} cobrado anualmente` : ""}</p>
                <Link to="/criar-conta" className={`mt-5 inline-flex h-9 items-center justify-center rounded text-[13px] font-medium ${
                  info.highlight ? "bg-ink text-white hover:bg-ink/85" : "border border-line-strong bg-surface-card shadow-xs hover:bg-surface"
                }`}>
                  Testar 14 dias grátis
                </Link>
                <ul className="mt-6 space-y-2.5">
                  {info.features.map((f) => (
                    <li key={f} className="flex items-start gap-2 text-[13px] text-ink-soft">
                      <Check size={14} className="mt-0.5 shrink-0 text-ink" /> {f}
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      </Container>
    </section>
  );
}

const FAQ = [
  { q: "Preciso cadastrar cartão para testar?", a: "Não. Você usa todos os recursos por 14 dias sem cadastrar cartão. No fim do teste escolhe o plano." },
  { q: "Meus clientes precisam baixar algum aplicativo?", a: "Não. Eles agendam pelo seu link, direto no navegador do celular." },
  { q: "Como funcionam as mensagens no WhatsApp?", a: "Em cada atendimento há um botão que abre o WhatsApp com a mensagem de confirmação ou lembrete já escrita. É só enviar." },
  { q: "Posso trocar de plano depois?", a: "Sim, a qualquer momento nas configurações. Não há fidelidade nem multa." },
  { q: "Serve para o meu negócio?", a: "Se você atende com hora marcada, serve. Barbearias, salões, estética, manicure, sobrancelha, tatuagem, pet shops, estúdios e personal trainers." },
  { q: "Consigo controlar comissões?", a: "Sim. Você define o percentual de cada profissional e o painel mostra quanto cada um faturou e deve receber no período." },
];

function Faq() {
  return (
    <section id="duvidas" className="border-b border-line">
      <Container className="grid gap-10 py-16 lg:grid-cols-[300px_1fr]">
        <h2 className="text-2xl font-semibold tracking-tight">Dúvidas frequentes</h2>
        <div className="divide-y divide-line border-y border-line">
          {FAQ.map((item) => (
            <details key={item.q} className="group py-4">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-medium">
                {item.q}
                <span className="text-ink-muted transition-transform group-open:rotate-45">+</span>
              </summary>
              <p className="mt-2 max-w-2xl text-[13px] leading-relaxed text-ink-soft">{item.a}</p>
            </details>
          ))}
        </div>
      </Container>
    </section>
  );
}

function Cta() {
  return (
    <section className="bg-surface">
      <Container className="flex flex-col items-start gap-5 py-16 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight">Comece hoje. Leva cinco minutos.</h2>
          <p className="mt-1 text-[15px] text-ink-soft">Cadastre seus serviços, compartilhe o link e receba o primeiro agendamento.</p>
        </div>
        <Link to="/criar-conta" className="inline-flex h-10 shrink-0 items-center gap-2 rounded bg-ink px-4 text-sm font-medium text-white hover:bg-ink/85">
          Criar conta grátis <ArrowRight size={15} />
        </Link>
      </Container>
    </section>
  );
}

function Footer() {
  return (
    <footer className="border-t border-line">
      <Container className="flex flex-col gap-4 py-8 text-[13px] text-ink-muted sm:flex-row sm:items-center sm:justify-between">
        <Logo size={20} />
        <div className="flex gap-5">
          <a href="#precos" className="hover:text-ink">Preços</a>
          <Link to="/entrar" className="hover:text-ink">Entrar</Link>
          <Link to="/termos" className="hover:text-ink">Termos</Link>
          <Link to="/privacidade" className="hover:text-ink">Privacidade</Link>
          <a href={`mailto:${BRAND.supportEmail}`} className="hover:text-ink">Contato</a>
        </div>
        <p>© {new Date().getFullYear()} {BRAND.name}</p>
      </Container>
    </footer>
  );
}
