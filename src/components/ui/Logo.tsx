import { BRAND } from "../../lib/brand";

export function LogoMark({ size = 24 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden>
      <rect width="32" height="32" rx="7" fill="#111111" />
      <path d="M10 22V10l12 12V10" stroke="white" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Logo({ size = 24, light }: { size?: number; light?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2">
      <LogoMark size={size} />
      <span className={`text-[15px] font-semibold tracking-tight ${light ? "text-white" : "text-ink"}`}>{BRAND.name}</span>
    </span>
  );
}
