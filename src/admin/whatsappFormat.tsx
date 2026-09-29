import type { ReactNode } from "react";

const TOKEN = /(\*[^*\n]+\*|_[^_\n]+_|~[^~\n]+~|`[^`\n]+`)/g;

function inline(text: string, keyPrefix: string): ReactNode[] {
  return text.split(TOKEN).filter(Boolean).map((part, i) => {
    const key = `${keyPrefix}-${i}`;
    if (part.length > 2 && part.startsWith("*") && part.endsWith("*")) return <strong key={key}>{part.slice(1, -1)}</strong>;
    if (part.length > 2 && part.startsWith("_") && part.endsWith("_")) return <em key={key}>{part.slice(1, -1)}</em>;
    if (part.length > 2 && part.startsWith("~") && part.endsWith("~")) return <s key={key}>{part.slice(1, -1)}</s>;
    if (part.length > 2 && part.startsWith("`") && part.endsWith("`")) return <code key={key} className="rounded bg-ink/[0.06] px-1 font-mono text-[12px]">{part.slice(1, -1)}</code>;
    return part;
  });
}

export function WhatsappText({ text }: { text: string }) {
  return (
    <>
      {text.split("\n").map((line, i) => (
        <span key={i} className="block min-h-[1em]">{inline(line, String(i))}</span>
      ))}
    </>
  );
}
