import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { Logo } from "../ui/Logo";

export function AuthLayout({ children, footer }: { children: ReactNode; footer?: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col items-center bg-surface px-4 py-10">
      <Link to="/" className="mb-8">
        <Logo size={26} />
      </Link>
      <div className="panel w-full max-w-[400px] p-7 shadow-xs">{children}</div>
      {footer && <div className="mt-6 text-center text-[13px] text-ink-soft">{footer}</div>}
    </div>
  );
}
