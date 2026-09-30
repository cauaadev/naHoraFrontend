import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { api, ApiError } from "../lib/api";
import { useAuth } from "../lib/auth";
import { useToast } from "../lib/toast";
import { formatPhone } from "../lib/format";
import type { AdminUserRow, PageResult, UserRole } from "../lib/types";
import { PageHeader } from "../components/ui/PageHeader";
import { Button } from "../components/ui/Button";
import { inputStyles } from "../components/ui/Field";
import { Pill } from "../components/ui/Badge";
import { RowMenu } from "../components/ui/RowMenu";
import { Skeleton } from "../components/ui/Spinner";
import { ConfirmDialog } from "../components/ui/ConfirmDialog";

const ROLES: { value: UserRole; label: string }[] = [
  { value: "OWNER", label: "Dono" },
  { value: "PROFESSIONAL", label: "Profissional" },
  { value: "SUPER_ADMIN", label: "Admin da plataforma" },
];

type Pending = { kind: "block" | "unblock" | "reset"; user: AdminUserRow } | null;

export default function AdminUsers() {
  const { user: me } = useAuth();
  const { notify } = useToast();
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(0);
  const [data, setData] = useState<PageResult<AdminUserRow> | null>(null);
  const [pending, setPending] = useState<Pending>(null);

  const load = () => api.admin.users(query || undefined, page).then(setData).catch(() => notify("error", "Não foi possível carregar os usuários"));

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, page]);

  function replace(updated: AdminUserRow) {
    setData((d) => d && { ...d, items: d.items.map((u) => (u.id === updated.id ? updated : u)) });
  }

  async function changeRole(u: AdminUserRow, role: UserRole) {
    try {
      replace(await api.admin.changeRole(u.id, role));
      notify("success", "Papel alterado");
    } catch (e) {
      notify("error", e instanceof ApiError ? e.message : "Não foi possível alterar");
    }
  }

  async function confirm() {
    if (!pending) return;
    try {
      const { kind, user } = pending;
      const updated = kind === "block" ? await api.admin.blockUser(user.id) : kind === "unblock" ? await api.admin.unblockUser(user.id) : await api.admin.forceReset(user.id);
      replace(updated);
      notify("success", kind === "reset" ? "O usuário vai precisar trocar a senha no próximo acesso" : kind === "block" ? "Usuário bloqueado" : "Usuário desbloqueado");
    } catch (e) {
      notify("error", e instanceof ApiError ? e.message : "Não foi possível concluir");
    }
  }

  const pages = data ? Math.max(1, Math.ceil(data.total / data.size)) : 1;

  return (
    <div>
      <PageHeader title="Usuários" description={data ? `${data.total} usuários com acesso ao sistema, em todos os negócios` : undefined} />
      <form onSubmit={(e: FormEvent) => { e.preventDefault(); setPage(0); setQuery(search.trim()); }} className="mb-4 flex max-w-md gap-2">
        <input aria-label="Buscar usuários" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Buscar por nome, e-mail ou telefone" className={inputStyles} />
        <Button type="submit" variant="secondary">Buscar</Button>
      </form>

      {!data ? (
        <Skeleton className="h-80 w-full" />
      ) : (
        <div className="panel overflow-x-auto">
          <table className="w-full min-w-[1040px] text-[13px]">
            <thead>
              <tr className="border-b border-line text-left text-xs text-ink-muted">
                <th className="px-4 py-2.5 font-medium">Usuário</th>
                <th className="px-4 py-2.5 font-medium">Negócio</th>
                <th className="px-4 py-2.5 font-medium">Papel</th>
                <th className="px-4 py-2.5 font-medium">Situação</th>
                <th className="px-4 py-2.5 font-medium">Último login</th>
                <th className="px-4 py-2.5 font-medium">Última atividade</th>
                <th className="w-10" />
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {data.items.map((u) => {
                const self = u.id === me?.id;
                return (
                  <tr key={u.id} className="hover:bg-surface">
                    <td className="px-4 py-2.5">
                      <p className="font-medium">{u.name}{self && <span className="ml-1 font-normal text-ink-muted">(você)</span>}</p>
                      <p className="text-xs text-ink-muted">{u.email} · <span className="num">{formatPhone(u.telefone)}</span></p>
                    </td>
                    <td className="px-4 py-2.5 text-ink-soft">{u.businessName}</td>
                    <td className="px-4 py-2.5">
                      <select aria-label={`Papel de ${u.name}`} value={u.role} disabled={self} onChange={(e) => changeRole(u, e.target.value as UserRole)} className={`${inputStyles} h-8 w-44`}>
                        {ROLES.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
                      </select>
                    </td>
                    <td className="px-4 py-2.5">
                      <div className="flex flex-wrap gap-1">
                        {u.active ? <Pill tone="green">Ativo</Pill> : <Pill tone="red">Bloqueado</Pill>}
                        {u.totpEnabled && <Pill dot={false}>2FA</Pill>}
                        {u.mustResetPassword && <Pill tone="amber">Trocar senha</Pill>}
                      </div>
                    </td>
                    <td className="px-4 py-2.5"><AccessCell at={u.lastLoginAt} ip={u.lastLoginIp} /></td>
                    <td className="px-4 py-2.5"><AccessCell at={u.lastSeenAt} ip={u.lastSeenIp} /></td>
                    <td className="px-2 py-2.5">
                      {!self && (
                        <RowMenu items={[
                          u.active ? { label: "Bloquear acesso", onClick: () => setPending({ kind: "block", user: u }), danger: true } : { label: "Desbloquear", onClick: () => setPending({ kind: "unblock", user: u }) },
                          { label: "Forçar troca de senha", onClick: () => setPending({ kind: "reset", user: u }) },
                        ]} />
                      )}
                    </td>
                  </tr>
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

      <ConfirmDialog
        open={!!pending}
        onClose={() => setPending(null)}
        onConfirm={confirm}
        destructive={pending?.kind === "block"}
        title={pending?.kind === "block" ? "Bloquear acesso" : pending?.kind === "unblock" ? "Desbloquear acesso" : "Forçar troca de senha"}
        description={
          pending?.kind === "block" ? `${pending.user.name} perde o acesso imediatamente, inclusive sessões abertas.`
            : pending?.kind === "unblock" ? `${pending?.user.name} volta a conseguir entrar no sistema.`
              : `${pending?.user.name} vai precisar definir uma nova senha antes de continuar usando o sistema.`
        }
        confirmLabel="Confirmar"
      />
    </div>
  );
}

function AccessCell({ at, ip }: { at: string | null; ip: string | null }) {
  if (!at) return <span className="text-ink-muted">—</span>;
  return (
    <div>
      <p className="text-ink-soft num">{new Date(at).toLocaleString("pt-BR")}</p>
      {ip && <p className="font-mono text-2xs text-ink-muted">{ip}</p>}
    </div>
  );
}
