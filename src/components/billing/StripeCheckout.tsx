import { useEffect, useRef, useState } from "react";
import { Barcode, CreditCard, QrCode } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { api, ApiError } from "../../lib/api";
import { formatCurrency, formatDocument, isValidDocument, onlyDigits, safeExternalUrl } from "../../lib/format";
import { newIdempotencyKey } from "../../lib/idempotency";
import { PLAN_INFO } from "../../lib/labels";
import type { BusinessPlan, BillingMethod } from "../../lib/types";
import { Modal } from "../ui/Modal";
import { Button } from "../ui/Button";
import { Input } from "../ui/Field";

interface Props {
  plan: BusinessPlan | null;
  amount: number;
  methods: BillingMethod[];
  initialMethod?: BillingMethod;
  onClose: () => void;
}

const OPTIONS: Record<BillingMethod, { label: string; detail: string; icon: LucideIcon }> = {
  CARD: { label: "Cartão de crédito", detail: "Cobrança automática todo mês. Ativa na hora.", icon: CreditCard },
  PIX: { label: "Pix", detail: "Pagamento na hora. Todo mês enviamos um lembrete por e-mail para pagar de novo.", icon: QrCode },
  BOLETO: { label: "Boleto", detail: "Boleto mensal por e-mail, vence em 3 dias. A compensação leva até 2 dias úteis.", icon: Barcode },
};

const ORDER: BillingMethod[] = ["CARD", "PIX", "BOLETO"];

export function StripeCheckout({ plan, amount, methods, initialMethod, onClose }: Props) {
  const available = ORDER.filter((m) => methods.includes(m));
  const [method, setMethod] = useState<BillingMethod>(initialMethod && methods.includes(initialMethod) ? initialMethod : available[0]);
  const [document, setDocument] = useState("");
  const [touched, setTouched] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const keyRef = useRef(newIdempotencyKey());

  useEffect(() => {
    if (!plan) return;
    keyRef.current = newIdempotencyKey();
    setMethod(initialMethod && methods.includes(initialMethod) ? initialMethod : available[0]);
    setError(null);
    setTouched(false);
    setBusy(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [plan, initialMethod]);

  useEffect(() => {
    keyRef.current = newIdempotencyKey();
    setError(null);
  }, [method]);

  const documentError = touched && document && !isValidDocument(document) ? "Informe um CPF ou CNPJ válido" : undefined;

  async function submit() {
    if (!plan || busy) return;
    setTouched(true);
    if (document && !isValidDocument(document)) return;
    setBusy(true);
    setError(null);
    try {
      const result = await api.business.checkout(plan, method, document || undefined, keyRef.current);
      const url = safeExternalUrl(result.url);
      if (!url) throw new Error("invalid checkout url");
      window.location.assign(url);
    } catch (e) {
      keyRef.current = newIdempotencyKey();
      setError(e instanceof ApiError ? e.message : "Não foi possível iniciar o pagamento. Tente novamente.");
      setBusy(false);
    }
  }

  return (
    <Modal open={!!plan} onClose={busy ? () => undefined : onClose} title="Assinar plano" width="sm">
      {plan && (
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
        >
          <div className="flex items-baseline justify-between rounded border border-line px-3 py-2.5">
            <span className="text-[13px] font-medium">{PLAN_INFO[plan].name}</span>
            <span className="text-[13px] num">{formatCurrency(amount)}/mês</span>
          </div>

          <fieldset>
            <legend className="mb-2 text-[13px] font-medium text-ink">Forma de pagamento</legend>
            <div className="space-y-2">
              {available.map((m) => {
                const option = OPTIONS[m];
                const Icon = option.icon;
                const selected = m === method;
                return (
                  <label
                    key={m}
                    className={`flex cursor-pointer items-start gap-3 rounded border px-3 py-2.5 transition-colors focus-within:ring-2 focus-within:ring-ink/20 ${
                      selected ? "border-ink bg-surface-sunken" : "border-line hover:border-ink-muted"
                    }`}
                  >
                    <input
                      type="radio"
                      name="payment-method"
                      value={m}
                      checked={selected}
                      onChange={() => setMethod(m)}
                      className="sr-only"
                    />
                    <Icon size={16} className="mt-0.5 shrink-0 text-ink-soft" aria-hidden />
                    <span>
                      <span className="block text-[13px] font-medium text-ink">{option.label}</span>
                      <span className="block text-xs text-ink-muted">{option.detail}</span>
                    </span>
                  </label>
                );
              })}
            </div>
          </fieldset>

          <Input
            label="CPF ou CNPJ"
            hint="obrigatório na primeira assinatura"
            inputMode="numeric"
            autoComplete="off"
            value={formatDocument(document)}
            onChange={(e) => setDocument(onlyDigits(e.target.value))}
            onBlur={() => setTouched(true)}
            error={documentError}
            data-autofocus
          />

          {error && <p role="alert" className="rounded border border-red-200 bg-red-50 px-3 py-2 text-[13px] text-red-700">{error}</p>}

          <p className="text-xs text-ink-muted">
            Você será levado ao ambiente seguro do Stripe para concluir. O Nahora não recebe nem guarda os dados do seu cartão.
          </p>

          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={onClose} disabled={busy}>Cancelar</Button>
            <Button type="submit" loading={busy}>
              {method === "BOLETO" ? "Gerar boleto" : "Continuar para pagamento"}
            </Button>
          </div>
        </form>
      )}
    </Modal>
  );
}
