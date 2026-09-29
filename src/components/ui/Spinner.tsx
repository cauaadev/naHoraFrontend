import { Loader2 } from "lucide-react";

export function PageSpinner({ label = "Carregando" }: { label?: string }) {
  return (
    <div className="flex h-full min-h-[200px] items-center justify-center gap-2 text-[13px] text-ink-muted">
      <Loader2 size={15} className="animate-spin" />
      {label}...
    </div>
  );
}

export function Skeleton({ className = "" }: { className?: string }) {
  return <div className={`skeleton ${className}`} />;
}
