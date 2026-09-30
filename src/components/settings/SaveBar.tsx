import { Button } from "../ui/Button";

interface SaveBarProps {
  dirty: boolean;
  saving: boolean;
  onSave: () => void;
  onDiscard: () => void;
  disabled?: boolean;
}

export function SaveBar({ dirty, saving, onSave, onDiscard, disabled }: SaveBarProps) {
  return (
    <div
      role="region"
      aria-label="Alterações"
      className={`sticky bottom-4 z-20 mt-6 transition-[opacity,transform] duration-150 ${dirty ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-2 opacity-0"}`}
      aria-hidden={!dirty}
    >
      <div className="flex items-center justify-between gap-3 rounded-lg border border-line bg-surface-card px-4 py-2.5 shadow-popover">
        <p className="text-[13px] text-ink-soft" aria-live="polite">{dirty ? "Você tem alterações não salvas." : ""}</p>
        <div className="flex gap-2">
          <Button variant="ghost" size="sm" onClick={onDiscard} disabled={saving} tabIndex={dirty ? 0 : -1}>
            Descartar
          </Button>
          <Button size="sm" onClick={onSave} loading={saving} disabled={disabled} tabIndex={dirty ? 0 : -1}>
            Salvar alterações
          </Button>
        </div>
      </div>
    </div>
  );
}
