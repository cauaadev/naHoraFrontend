import { Fragment, useCallback, useEffect, useState } from "react";
import { ChevronDown, ChevronRight, Download } from "lucide-react";
import { api, ApiError } from "../lib/api";
import { useToast } from "../lib/toast";
import type { AuditAction, AuditEntry, PageResult } from "../lib/types";
import { PageHeader } from "../components/ui/PageHeader";
import { Button } from "../components/ui/Button";
import { inputStyles } from "../components/ui/Field";
import { Skeleton } from "../components/ui/Spinner";
import { AUDIT_LABELS } from "./labels";

const PAGE_SIZE = 50;

export default function AdminAudit() {
  const { notify } = useToast();
  const [filters, setFilters] = useState({ from: "", to: "", action: "", search: "" });
  const [applied, setApplied] = useState(filters);
  const [page, setPage] = useState(0);
  const [data, setData] = useState<PageResult<AuditEntry> | null>(null);
  const [expanded, setExpanded] = useState<number | null>(null);

  const params = useCallback((extra: Record<string, string | number> = {}) => ({
    from: applied.from || undefined,
    to: applied.to || undefined,
    action: applied.action || undefined,
    search: applied.search || undefined,
    ...extra,
  }), [applied]);

  useEffect(() => {
    setData(null);
    api.admin.audit(params({ page, size: PAGE_SIZE })).then(setData).catch(() => notify("error", "Não foi possível carregar a auditoria"));
  }, [params, page, notify]);

  async function exportAs(format: "csv" | "json") {
    try {
      await api.admin.downloadAudit(params({ format }));
    } catch (e) {
      notify("error", e instanceof ApiError ? e.message : "Falha na exportação");
    }
  }

  const pages = data ? Math.max(1, Math.ceil(data.total / PAGE_SIZE)) : 1;

  return (
    <div>
      <PageHeader
        title="Auditoria"
        description={data ? `${data.total.toLocaleString("pt-BR")} registros` : undefined}
        actions={
          <>
            <Button variant="secondary" onClick={() => exportAs("csv")}><Download size={14} /> CSV</Button>
            <Button variant="secondary" onClick={() => exportAs("json")}><Download size={14} /> JSON</Button>
          </>
        }
      />

      <form
        onSubmit={(e) => { e.preventDefault(); setPage(0); setApplied(filters); }}
        className="panel mb-4 flex flex-wrap items-center gap-2 p-3"
      >
        <input type="date" value={filters.from} onChange={(e) => setFilters({ ...filters, from: e.target.value })} className={`${inputStyles} w-[150px]`} aria-label="De" />
        <input type="date" value={filters.to} onChange={(e) => setFilters({ ...filters, to: e.target.value })} className={`${inputStyles} w-[150px]`} aria-label="Até" />
        <select value={filters.action} onChange={(e) => setFilters({ ...filters, action: e.target.value })} className={`${inputStyles} w-[210px]`} aria-label="Ação">
          <option value="">Todas as ações</option>
          {(Object.keys(AUDIT_LABELS) as AuditAction[]).map((a) => <option key={a} value={a}>{AUDIT_LABELS[a]}</option>)}
        </select>
        <input aria-label="Buscar na auditoria" placeholder="Buscar por e-mail, entidade, ID ou IP" value={filters.search} onChange={(e) => setFilters({ ...filters, search: e.target.value })} className={`${inputStyles} min-w-[200px] flex-1`} />
        <Button type="submit">Filtrar</Button>
      </form>

      {!data ? (
        <Skeleton className="h-96 w-full" />
      ) : (
        <div className="panel overflow-x-auto">
          <table className="w-full min-w-[820px] text-[13px]">
            <thead>
              <tr className="border-b border-line text-left text-xs text-ink-muted">
                <th className="w-8" />
                <th className="px-3 py-2.5 font-medium">Data</th>
                <th className="px-3 py-2.5 font-medium">Usuário</th>
                <th className="px-3 py-2.5 font-medium">Ação</th>
                <th className="px-3 py-2.5 font-medium">Entidade</th>
                <th className="px-3 py-2.5 font-medium">IP</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {data.items.length === 0 && (
                <tr><td colSpan={6} className="px-4 py-8 text-center text-ink-muted">Nenhum registro encontrado.</td></tr>
              )}
              {data.items.map((e) => {
                const open = expanded === e.id;
                const hasPayload = e.payloadBefore || e.payloadAfter;
                return (
                  <Fragment key={e.id}>
                    <tr onClick={() => hasPayload && setExpanded(open ? null : e.id)} className={`${hasPayload ? "cursor-pointer" : ""} hover:bg-surface`}>
                      <td className="pl-3 text-ink-muted">{hasPayload && (open ? <ChevronDown size={14} /> : <ChevronRight size={14} />)}</td>
                      <td className="whitespace-nowrap px-3 py-2 text-ink-soft num">{new Date(e.createdAt).toLocaleString("pt-BR")}</td>
                      <td className="px-3 py-2">{e.userEmail ?? <span className="text-ink-muted">anônimo</span>}</td>
                      <td className="px-3 py-2"><ActionLabel action={e.action} /></td>
                      <td className="px-3 py-2 text-ink-soft">{e.entityType ? `${e.entityType}${e.entityId ? ` #${e.entityId}` : ""}` : "—"}</td>
                      <td className="px-3 py-2 font-mono text-xs text-ink-soft">{e.ipAddress ?? "—"}</td>
                    </tr>
                    {open && (
                      <tr className="bg-surface">
                        <td />
                        <td colSpan={5} className="px-3 pb-4 pt-1">
                          <div className="grid gap-3 lg:grid-cols-2">
                            <Payload title="Antes" value={e.payloadBefore} />
                            <Payload title="Depois" value={e.payloadAfter} />
                          </div>
                          {e.userAgent && <p className="mt-2 truncate text-2xs text-ink-muted">{e.userAgent}</p>}
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
          <div className="flex items-center justify-between border-t border-line px-4 py-2.5 text-[13px]">
            <span className="text-ink-muted num">Página {page + 1} de {pages}</span>
            <div className="flex gap-2">
              <Button size="sm" variant="secondary" disabled={page === 0} onClick={() => setPage(page - 1)}>Anterior</Button>
              <Button size="sm" variant="secondary" disabled={page + 1 >= pages} onClick={() => setPage(page + 1)}>Próxima</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function ActionLabel({ action }: { action: AuditAction }) {
  const danger = action === "USER_LOGIN_FAILED" || action === "MFA_FAILED" || action === "DATA_DELETE" || action === "ADMIN_USER_BLOCKED" || action === "ACCESS_DENIED";
  return <span className={danger ? "text-red-600" : "text-ink"}>{AUDIT_LABELS[action] ?? action}</span>;
}

function Payload({ title, value }: { title: string; value: string | null }) {
  let pretty = value;
  try {
    if (value) pretty = JSON.stringify(JSON.parse(value), null, 2);
  } catch {
    /* mantém o texto original */
  }
  return (
    <div>
      <p className="mb-1 text-2xs font-medium uppercase tracking-wider text-ink-muted">{title}</p>
      <pre className="max-h-72 overflow-auto rounded border border-line bg-surface-card p-3 font-mono text-2xs leading-relaxed text-ink-soft">{pretty ?? "—"}</pre>
    </div>
  );
}
