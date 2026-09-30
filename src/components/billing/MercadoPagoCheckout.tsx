import { useEffect, useId, useRef, useState } from "react";
import QRCode from "qrcode";
import { Check, Copy, CreditCard, Loader2, QrCode } from "lucide-react";
import { api, ApiError } from "../../lib/api";
import { formatCurrency, formatDateTime, formatDocument, isValidDocument, onlyDigits } from "../../lib/format";
import { mercadoPago, newIdempotencyKey } from "../../lib/mercadopago";
import type { CardFormData } from "../../lib/mercadopago";
import { PLAN_INFO } from "../../lib/labels";
import type { BusinessPlan, PixCheckout } from "../../lib/types";
import { Modal } from "../ui/Modal";
import { Button } from "../ui/Button";
import { Input } from "../ui/Field";
import { Tabs } from "../ui/Tabs";

type Method = "pix" | "card";
type Stage = "form" | "pix" | "done";

interface Props {
  plan: BusinessPlan | null;
  amount: number;
  publicKey: string;
  onClose: () => void;
  onPaid: () => void;
}

const POLL_MS = 4000;
const LOAD_TIMEOUT_MS = 15000;

export function MercadoPagoCheckout({ plan, amount, publicKey, onClose, onPaid }: Props) {
  const [method, setMethod] = useState<Method>("pix");
  const [stage, setStage] = useState<Stage>("form");
  const [document, setDocument] = useState("");
  const [touched, setTouched] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pix, setPix] = useState<PixCheckout | null>(null);
  const [doneMessage, setDoneMessage] = useState("");
  const keyRef = useRef(newIdempotencyKey());

  useEffect(() => {
    if (!plan) return;
    keyRef.current = newIdempotencyKey();
    setMethod("pix");
    setStage("form");
    setError(null);
    setPix(null);
    setTouched(false);
  }, [plan]);

  useEffect(() => {
    keyRef.current = newIdempotencyKey();
    setError(null);
  }, [method]);

  const documentError = touched && document && !isValidDocument(document) ? "Informe um CPF ou CNPJ válido" : undefined;
  const documentValue = document ? document : undefined;

  async function generatePix() {
    if (!plan || busy) return;
    setTouched(true);
    if (document && !isValidDocument(document)) return;
    setBusy(true);
    setError(null);
    try {
      setPix(await api.business.checkoutPix(plan, documentValue, keyRef.current));
      setStage("pix");
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Não foi possível gerar o Pix. Tente novamente.");
    } finally {
      setBusy(false);
    }
  }

  const finish = (message: string) => {
    setDoneMessage(message);
    setStage("done");
    onPaid();
  };

  return (
    <Modal open={!!plan} onClose={onClose} title={stage === "done" ? "Tudo certo" : "Assinar plano"} width="sm">
      {plan && stage === "form" && (
        <div className="space-y-4">
          <div className="flex items-baseline justify-between rounded border border-line px-3 py-2.5">
            <span className="text-[13px] font-medium">{PLAN_INFO[plan].name}</span>
            <span className="text-[13px] num">{formatCurrency(amount)}/mês</span>
          </div>

          <Tabs
            id="payment-method"
            label="Forma de pagamento"
            value={method}
            onChange={setMethod}
            tabs={[{ value: "pix", label: "Pix" }, { value: "card", label: "Cartão de crédito" }]}
          />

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

          {method === "pix" ? (
            <>
              <p className="flex items-start gap-2 text-xs text-ink-muted">
                <QrCode size={14} className="mt-px shrink-0" aria-hidden />
                O Pix vale por 24 horas. A cada mês você recebe um novo Pix por e-mail alguns dias antes do vencimento.
              </p>
              <div className="flex justify-end gap-2">
                <Button type="button" variant="ghost" onClick={onClose} disabled={busy}>Cancelar</Button>
                <Button type="button" onClick={generatePix} loading={busy}>Gerar Pix</Button>
              </div>
            </>
          ) : (
            <CardForm
              plan={plan}
              amount={amount}
              publicKey={publicKey}
              document={documentValue}
              documentInvalid={!!document && !isValidDocument(document)}
              idempotencyKey={keyRef.current}
              onError={setError}
              onDone={finish}
            />
          )}
        </div>
      )}

      {plan && stage === "pix" && pix && <PixPanel pix={pix} onPaid={() => finish("Pagamento confirmado. Seu plano já está ativo.")} onBack={() => setStage("form")} />}

      {stage === "done" && (
        <div className="space-y-4">
          <p className="flex items-start gap-2 text-[13px] text-ink-soft">
            <Check size={16} className="mt-px shrink-0 text-brand-600" aria-hidden />
            {doneMessage}
          </p>
          <div className="flex justify-end">
            <Button onClick={onClose} data-autofocus>Fechar</Button>
          </div>
        </div>
      )}
    </Modal>
  );
}

function PixPanel({ pix, onPaid, onBack }: { pix: PixCheckout; onPaid: () => void; onBack: () => void }) {
  const [image, setImage] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [expired, setExpired] = useState(false);
  const onPaidRef = useRef(onPaid);
  onPaidRef.current = onPaid;

  useEffect(() => {
    QRCode.toDataURL(pix.qrCode, { margin: 1, width: 440, errorCorrectionLevel: "M" }).then(setImage).catch(() => setImage(null));
  }, [pix.qrCode]);

  useEffect(() => {
    let active = true;
    let timer: ReturnType<typeof setTimeout>;
    const poll = async () => {
      if (!active) return;
      if (new Date(pix.expiresAt).getTime() < Date.now()) {
        setExpired(true);
        return;
      }
      try {
        const status = await api.business.invoiceStatus(pix.invoiceId);
        if (status.paid) {
          onPaidRef.current();
          return;
        }
      } catch {
        /* nova tentativa no próximo ciclo */
      }
      if (active) timer = setTimeout(poll, document.hidden ? POLL_MS * 3 : POLL_MS);
    };
    timer = setTimeout(poll, POLL_MS);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [pix.invoiceId, pix.expiresAt]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(pix.qrCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col items-center gap-3 rounded border border-line bg-surface px-4 py-5">
        {image ? (
          <img src={image} alt="QR code do Pix" width={220} height={220} className="rounded bg-white p-1" />
        ) : (
          <div className="flex h-[220px] w-[220px] items-center justify-center"><Loader2 size={14} className="animate-spin" aria-hidden /></div>
        )}
        <p className="text-sm font-medium num">{formatCurrency(pix.amount)}</p>
        <p className="text-xs text-ink-muted">Válido até {formatDateTime(pix.expiresAt)}</p>
      </div>

      <div>
        <p className="mb-1.5 text-[13px] font-medium">Pix copia e cola</p>
        <div className="flex gap-2">
          <input readOnly aria-label="Código Pix copia e cola" value={pix.qrCode} onFocus={(e) => e.target.select()}
            className="h-9 w-full min-w-0 rounded border border-line-strong bg-surface px-3 font-mono text-xs text-ink-soft" />
          <Button variant="secondary" onClick={copy} aria-live="polite">
            {copied ? <Check size={14} aria-hidden /> : <Copy size={14} aria-hidden />}
            {copied ? "Copiado" : "Copiar"}
          </Button>
        </div>
      </div>

      <p className="flex items-center gap-2 text-[13px] text-ink-soft" role="status" aria-live="polite">
        {expired ? "Este Pix expirou. Gere um novo para continuar." : <><Loader2 size={14} className="animate-spin" aria-hidden /> Aguardando o pagamento. Esta tela atualiza sozinha.</>}
      </p>

      <div className="flex justify-between gap-2">
        <Button variant="ghost" onClick={onBack}>Voltar</Button>
        {pix.ticketUrl && (
          <a href={pix.ticketUrl} target="_blank" rel="noopener noreferrer" className="focus-ring inline-flex h-9 items-center rounded px-3 text-[13px] text-ink underline underline-offset-2">
            Abrir no Mercado Pago
          </a>
        )}
      </div>
    </div>
  );
}

interface CardFormProps {
  plan: BusinessPlan;
  amount: number;
  publicKey: string;
  document: string | undefined;
  documentInvalid: boolean;
  idempotencyKey: string;
  onError: (message: string | null) => void;
  onDone: (message: string) => void;
}

function CardForm({ plan, amount, publicKey, document, documentInvalid, idempotencyKey, onError, onDone }: CardFormProps) {
  const containerId = `mp-card-${useId().replace(/:/g, "")}`;
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const submittingRef = useRef(false);
  const latest = useRef({ document, documentInvalid, idempotencyKey, onError, onDone });
  latest.current = { document, documentInvalid, idempotencyKey, onError, onDone };

  useEffect(() => {
    let controller: { unmount: () => void } | null = null;
    let cancelled = false;
    setReady(false);
    setFailed(false);
    const fail = (message: string) => {
      if (cancelled) return;
      setFailed(true);
      latest.current.onError(message);
    };
    const timeout = setTimeout(() => fail("O formulário de cartão não carregou. Tente novamente ou pague com Pix."), LOAD_TIMEOUT_MS);

    mercadoPago(publicKey)
      .then((mp) =>
        mp.bricks().create("cardPayment", containerId, {
          initialization: { amount },
          customization: {
            paymentMethods: { maxInstallments: 1, types: { excluded: ["debit_card", "prepaid_card"] } },
            visual: { style: { theme: "default" } },
          },
          callbacks: {
            onReady: () => {
              clearTimeout(timeout);
              if (!cancelled) setReady(true);
            },
            onError: () => latest.current.onError("Não foi possível processar o cartão. Confira os dados."),
            onSubmit: async (data: CardFormData) => {
              const current = latest.current;
              if (submittingRef.current) return;
              if (current.documentInvalid) {
                current.onError("Corrija o CPF ou CNPJ antes de continuar.");
                throw new Error("documento inválido");
              }
              submittingRef.current = true;
              current.onError(null);
              try {
                const doc = current.document ?? onlyDigits(data.payer?.identification?.number ?? "");
                const result = await api.business.checkoutCard(plan, data.token, doc || undefined, current.idempotencyKey);
                current.onDone(result.message);
              } catch (e) {
                current.onError(e instanceof ApiError ? e.message : "Não foi possível concluir a assinatura.");
                throw e;
              } finally {
                submittingRef.current = false;
              }
            },
          },
        })
      )
      .then((c) => {
        if (cancelled) c.unmount();
        else controller = c;
      })
      .catch((e: unknown) => {
        clearTimeout(timeout);
        fail(e instanceof Error ? e.message : "Pagamento com cartão indisponível. Pague com Pix.");
      });

    return () => {
      cancelled = true;
      clearTimeout(timeout);
      controller?.unmount();
    };
  }, [publicKey, amount, plan, containerId]);

  return (
    <div>
      {!ready && !failed && (
        <p className="flex items-center gap-2 py-6 text-[13px] text-ink-muted">
          <Loader2 size={14} className="animate-spin" aria-hidden /> Carregando formulário seguro do Mercado Pago…
        </p>
      )}
      <div id={containerId} />
      <p className="mt-2 flex items-start gap-2 text-xs text-ink-muted">
        <CreditCard size={14} className="mt-px shrink-0" aria-hidden />
        Os dados do cartão vão direto para o Mercado Pago e não passam pelos nossos servidores. A cobrança é mensal e você pode cancelar quando quiser.
      </p>
    </div>
  );
}
