import { useEffect, useMemo, useRef, useState } from "react";
import type { FormEvent } from "react";
import { Bot, Check, CheckCheck, CircleAlert, Clock, MessageCircle, Search, Send, UserRound } from "lucide-react";
import { api, ApiError } from "../lib/api";
import { useToast } from "../lib/toast";
import { formatPercent, formatPhone } from "../lib/format";
import type { WhatsappConversation, WhatsappMessage, WhatsappMetrics, WhatsappStatus } from "../lib/types";
import { PageHeader } from "../components/ui/PageHeader";
import { Tabs } from "../components/ui/Tabs";
import { Button } from "../components/ui/Button";
import { Pill } from "../components/ui/Badge";
import { Avatar } from "../components/ui/Avatar";
import { EmptyState } from "../components/ui/EmptyState";
import { Skeleton } from "../components/ui/Spinner";
import { inputStyles } from "../components/ui/Field";
import { WhatsappText } from "./whatsappFormat";

export default function AdminWhatsapp() {
  const [tab, setTab] = useState<"inbox" | "metrics">("inbox");
  const [status, setStatus] = useState<WhatsappStatus | null>(null);

  useEffect(() => {
    const load = () => api.admin.whatsappStatus().then(setStatus).catch(() => undefined);
    load();
    const t = setInterval(load, 60_000);
    return () => clearInterval(t);
  }, []);

  return (
    <div>
      <PageHeader title="WhatsApp" actions={<Tabs id="wa-tab" label="Seção do WhatsApp" value={tab} onChange={setTab} tabs={[{ value: "inbox", label: "Conversas" }, { value: "metrics", label: "Métricas" }]} />} />
      <ConnectionBar status={status} />
      {tab === "inbox" ? <Inbox /> : <Metrics />}
    </div>
  );
}

function ConnectionBar({ status }: { status: WhatsappStatus | null }) {
  if (!status) return <Skeleton className="mb-4 h-12 w-full" />;
  return (
    <div className="panel mb-4 flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3 text-[13px]">
      <span className="flex items-center gap-2 font-medium">
        <span className={`h-2 w-2 rounded-full ${status.connected ? "bg-brand-500" : status.configured ? "bg-red-500" : "bg-line-strong"}`} />
        {status.connected ? "Conectado" : status.configured ? "Desconectado" : "Não configurado"}
      </span>
      {status.connected && (
        <>
          <span className="text-ink-soft">{status.verifiedName} · <span className="num">{status.phoneNumber}</span></span>
          {status.qualityRating && <span className="text-ink-muted">Qualidade da linha: {status.qualityRating}</span>}
        </>
      )}
      {!status.connected && status.error && <span className="text-ink-muted">{status.error}</span>}
      {!status.configured && <a href="/admin/configuracoes" className="ml-auto text-ink underline underline-offset-2">Configurar credenciais</a>}
    </div>
  );
}

function Inbox() {
  const { notify } = useToast();
  const [conversations, setConversations] = useState<WhatsappConversation[] | null>(null);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [messages, setMessages] = useState<WhatsappMessage[]>([]);
  const [filter, setFilter] = useState("");
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const load = () => api.admin.conversations().then(setConversations).catch(() => undefined);
    load();
    const t = setInterval(load, 5000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    if (!selectedId) return;
    const load = () => api.admin.messages(selectedId).then(setMessages).catch(() => undefined);
    load();
    api.admin.markRead(selectedId).catch(() => undefined);
    const t = setInterval(load, 4000);
    return () => clearInterval(t);
  }, [selectedId]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [messages.length, selectedId]);

  const selected = conversations?.find((c) => c.id === selectedId) ?? null;
  const visible = useMemo(() => {
    const q = filter.trim().toLowerCase();
    return (conversations ?? []).filter((c) => !q || c.phone.includes(q) || (c.contactName ?? "").toLowerCase().includes(q));
  }, [conversations, filter]);

  async function toggleMode() {
    if (!selected) return;
    try {
      const updated = await api.admin.setMode(selected.id, selected.mode === "BOT" ? "HUMAN" : "BOT");
      setConversations((list) => list && list.map((c) => (c.id === updated.id ? updated : c)));
      notify("success", updated.mode === "HUMAN" ? "Você assumiu o atendimento" : "O bot voltou a responder");
    } catch (e) {
      notify("error", e instanceof ApiError ? e.message : "Não foi possível alterar");
    }
  }

  async function send(e: FormEvent) {
    e.preventDefault();
    if (!selected || !text.trim()) return;
    setSending(true);
    try {
      const msg = await api.admin.sendMessage(selected.id, text.trim());
      setMessages((m) => [...m, msg]);
      setText("");
      setConversations((list) => list && list.map((c) => (c.id === selected.id ? { ...c, mode: "HUMAN" } : c)));
      if (msg.status === "FAILED") notify("error", msg.error ?? "A mensagem não foi entregue ao WhatsApp");
    } catch (err) {
      notify("error", err instanceof ApiError ? err.message : "Não foi possível enviar");
    } finally {
      setSending(false);
    }
  }

  if (!conversations) return <Skeleton className="h-[560px] w-full" />;
  if (conversations.length === 0) {
    return <EmptyState icon={MessageCircle} title="Nenhuma conversa ainda" description="As mensagens recebidas no número do WhatsApp aparecem aqui." />;
  }

  return (
    <div className="panel grid h-[calc(100vh-240px)] min-h-[520px] overflow-hidden md:grid-cols-[300px_1fr]">
      <aside className={`flex min-h-0 flex-col border-r border-line ${selected ? "hidden md:flex" : "flex"}`}>
        <div className="relative border-b border-line p-2.5">
          <Search size={14} className="pointer-events-none absolute left-5 top-1/2 -translate-y-1/2 text-ink-muted" />
          <input aria-label="Buscar conversa" value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="Buscar conversa" className={`${inputStyles} pl-8`} />
        </div>
        <ul className="min-h-0 flex-1 divide-y divide-line overflow-y-auto">
          {visible.map((c) => (
            <li key={c.id}>
              <button onClick={() => setSelectedId(c.id)} className={`flex w-full items-start gap-2.5 px-3 py-2.5 text-left ${c.id === selectedId ? "bg-ink/[0.05]" : "hover:bg-surface"}`}>
                <Avatar name={c.contactName ?? c.phone} size={32} />
                <span className="min-w-0 flex-1">
                  <span className="flex items-center justify-between gap-2">
                    <span className="truncate text-[13px] font-medium">{c.contactName ?? formatPhone(c.phone.slice(-11))}</span>
                    <span className="shrink-0 text-2xs text-ink-muted num">{c.lastMessageAt ? new Date(c.lastMessageAt).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }) : ""}</span>
                  </span>
                  <span className="flex items-center justify-between gap-2">
                    <span className="truncate text-xs text-ink-muted">{c.lastMessageText}</span>
                    <span className="flex shrink-0 items-center gap-1">
                      {c.mode === "HUMAN" && <UserRound size={12} className="text-amber-600" />}
                      {c.unreadCount > 0 && <span className="rounded-full bg-brand-600 px-1.5 text-2xs font-medium text-white num">{c.unreadCount}</span>}
                    </span>
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </aside>

      {selected ? (
        <section className="flex min-h-0 flex-col">
          <header className="flex items-center gap-3 border-b border-line px-4 py-2.5">
            <button onClick={() => setSelectedId(null)} className="text-[13px] text-ink-soft md:hidden">Voltar</button>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[13px] font-medium">{selected.contactName ?? selected.phone}</p>
              <p className="text-xs text-ink-muted num">+{selected.phone}</p>
            </div>
            {selected.mode === "BOT" ? <Pill tone="green">Bot respondendo</Pill> : <Pill tone="amber">Atendimento humano</Pill>}
            <Button size="sm" variant="secondary" onClick={toggleMode}>
              {selected.mode === "BOT" ? <><UserRound size={13} /> Assumir</> : <><Bot size={13} /> Devolver ao bot</>}
            </Button>
          </header>

          <div className="min-h-0 flex-1 space-y-2 overflow-y-auto bg-surface px-4 py-4">
            {messages.map((m) => <Bubble key={m.id} message={m} />)}
            <div ref={endRef} />
          </div>

          {selected.withinReplyWindow ? (
            <form onSubmit={send} className="flex items-end gap-2 border-t border-line p-3">
              <textarea
                aria-label="Mensagem"
                value={text}
                onChange={(e) => setText(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(e as unknown as FormEvent); } }}
                rows={1}
                placeholder={selected.mode === "BOT" ? "Ao responder, você assume o atendimento" : "Digite uma mensagem"}
                className={`${inputStyles} h-auto max-h-32 min-h-9 resize-none py-2`}
              />
              <Button type="submit" loading={sending} disabled={!text.trim()} aria-label="Enviar"><Send size={14} /></Button>
            </form>
          ) : (
            <p className="border-t border-line px-4 py-3 text-[13px] text-ink-muted">
              A janela de 24 horas do WhatsApp terminou. Você poderá responder quando o cliente enviar uma nova mensagem.
            </p>
          )}
        </section>
      ) : (
        <div className="hidden items-center justify-center text-[13px] text-ink-muted md:flex">Selecione uma conversa</div>
      )}
    </div>
  );
}

function Bubble({ message: m }: { message: WhatsappMessage }) {
  const inbound = m.direction === "INBOUND";
  const time = new Date(m.createdAt).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
  const origin = m.aiProvider === "humano" ? m.senderName ?? "Equipe" : m.aiProvider === "sistema" ? "Mensagem automática" : m.aiProvider ? `IA · ${m.aiProvider}` : null;
  return (
    <div className={`flex ${inbound ? "justify-start" : "justify-end"}`}>
      <div className={`max-w-[75%] rounded-lg border px-3 py-2 text-[13px] leading-relaxed shadow-xs ${inbound ? "border-line bg-surface-card" : "border-brand-100 bg-brand-50"}`}>
        {!inbound && origin && <p className="mb-0.5 text-2xs font-medium text-ink-muted">{origin}</p>}
        <WhatsappText text={m.body} />
        <p className="mt-1 flex items-center justify-end gap-1 text-2xs text-ink-muted num">
          {m.latencyMs != null && <span>{(m.latencyMs / 1000).toFixed(1)}s ·</span>}
          {time}
          {!inbound && <StatusIcon status={m.status} />}
        </p>
        {m.status === "FAILED" && m.error && <p className="mt-1 text-2xs text-red-600">{m.error}</p>}
      </div>
    </div>
  );
}

function StatusIcon({ status }: { status: WhatsappMessage["status"] }) {
  if (status === "FAILED") return <CircleAlert size={12} className="text-red-600" />;
  if (status === "READ") return <CheckCheck size={12} className="text-sky-600" />;
  if (status === "DELIVERED") return <CheckCheck size={12} />;
  if (status === "SENT") return <Check size={12} />;
  return <Clock size={12} />;
}

function Metrics() {
  const [days, setDays] = useState<"7" | "14" | "30">("14");
  const [data, setData] = useState<WhatsappMetrics | null>(null);

  useEffect(() => {
    setData(null);
    api.admin.whatsappMetrics(Number(days)).then(setData).catch(() => undefined);
  }, [days]);

  if (!data) return <Skeleton className="h-80 w-full" />;
  const max = Math.max(1, ...data.days.map((d) => Math.max(d.inbound, d.outbound)));

  return (
    <div>
      <div className="mb-4 flex justify-end">
        <Tabs id="wa-days" label="Período" value={days} onChange={setDays} tabs={[{ value: "7", label: "7 dias" }, { value: "14", label: "14 dias" }, { value: "30", label: "30 dias" }]} />
      </div>
      <div className="panel grid grid-cols-2 lg:grid-cols-4">
        <Stat label="Mensagens recebidas" value={String(data.inbound)} />
        <Stat label="Mensagens enviadas" value={String(data.outbound)} className="border-l" />
        <Stat label="Resolvidas pelo bot" value={formatPercent(data.botResolutionRate)} hint={`${data.humanHandoffs} de ${data.conversations} conversas foram para humano`} className="border-t lg:border-l lg:border-t-0" />
        <Stat label="Tempo de resposta da IA" value={data.averageAiLatencyMs != null ? `${(data.averageAiLatencyMs / 1000).toFixed(1)}s` : "—"} hint={`Entrega: ${formatPercent(data.deliveryRate)}`} className="border-l border-t lg:border-t-0" />
      </div>
      <section className="panel mt-4 p-5">
        <div className="flex items-baseline justify-between">
          <h2 className="text-sm font-medium">Mensagens por dia</h2>
          <span className="flex items-center gap-3 text-xs text-ink-muted">
            <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-sm bg-line-strong" /> recebidas</span>
            <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-sm bg-brand-500" /> enviadas</span>
          </span>
        </div>
        <div className="mt-4 flex h-44 items-end gap-2">
          {data.days.map((d) => (
            <div key={d.date} className="flex h-full flex-1 items-end gap-[2px]" title={`${d.date}: ${d.inbound} recebidas, ${d.outbound} enviadas`}>
              <div className="flex-1 rounded-t-[2px] bg-line-strong" style={{ height: `${Math.max((d.inbound / max) * 100, 1)}%` }} />
              <div className="flex-1 rounded-t-[2px] bg-brand-500" style={{ height: `${Math.max((d.outbound / max) * 100, 1)}%` }} />
            </div>
          ))}
        </div>
        <div className="mt-2 flex justify-between text-2xs text-ink-muted num">
          <span>{new Date(data.days[0].date + "T12:00").toLocaleDateString("pt-BR")}</span>
          <span>{new Date(data.days[data.days.length - 1].date + "T12:00").toLocaleDateString("pt-BR")}</span>
        </div>
      </section>
      {Object.keys(data.providers).length > 0 && (
        <section className="panel mt-4">
          <h2 className="border-b border-line px-4 py-3 text-sm font-medium">Respostas por provedor de IA</h2>
          <ul className="divide-y divide-line text-[13px]">
            {Object.entries(data.providers).map(([name, count]) => (
              <li key={name} className="flex justify-between px-4 py-2.5"><span>{name}</span><span className="num">{count}</span></li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function Stat({ label, value, hint, className = "" }: { label: string; value: string; hint?: string; className?: string }) {
  return (
    <div className={`border-line px-5 py-4 ${className}`}>
      <p className="text-xs text-ink-muted">{label}</p>
      <p className="mt-1 text-xl font-semibold tracking-tight num">{value}</p>
      {hint && <p className="mt-0.5 truncate text-xs text-ink-muted">{hint}</p>}
    </div>
  );
}
