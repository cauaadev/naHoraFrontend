import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { BRAND, LEGAL } from "../../lib/brand";
import { Logo } from "../ui/Logo";

export function LegalLayout({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="min-h-screen bg-surface-card">
      <header className="border-b border-line">
        <div className="mx-auto flex h-14 max-w-3xl items-center justify-between px-5">
          <Link to="/" aria-label={`${BRAND.name}, página inicial`} className="focus-ring rounded"><Logo /></Link>
          <nav className="flex gap-4 text-[13px] text-ink-soft">
            <Link to="/termos" className="hover:text-ink">Termos de Uso</Link>
            <Link to="/privacidade" className="hover:text-ink">Privacidade</Link>
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-5 py-12">
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        <p className="mt-2 text-[13px] text-ink-muted">Versão {LEGAL.version} · atualizada em {LEGAL.updatedAt}</p>
        <article className="mt-10 space-y-8 text-[14px] leading-relaxed text-ink-soft [&_h2]:mb-2 [&_h2]:text-base [&_h2]:font-semibold [&_h2]:text-ink [&_li]:mt-1 [&_strong]:text-ink [&_ul]:list-disc [&_ul]:pl-5">
          {children}
        </article>
      </main>
    </div>
  );
}
