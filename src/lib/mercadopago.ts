const SDK_URL = "https://sdk.mercadopago.com/js/v2";

export interface CardFormData {
  token: string;
  payer?: { email?: string; identification?: { type?: string; number?: string } };
}

interface BrickController {
  unmount: () => void;
}

interface BricksBuilder {
  create: (
    brick: "cardPayment",
    containerId: string,
    settings: {
      initialization: { amount: number };
      customization?: Record<string, unknown>;
      callbacks: {
        onReady?: () => void;
        onSubmit: (data: CardFormData) => Promise<void>;
        onError?: (error: unknown) => void;
      };
    }
  ) => Promise<BrickController>;
}

interface MercadoPagoInstance {
  bricks: () => BricksBuilder;
}

declare global {
  interface Window {
    MercadoPago?: new (publicKey: string, options?: { locale?: string }) => MercadoPagoInstance;
  }
}

let loading: Promise<void> | null = null;

function loadSdk(): Promise<void> {
  if (window.MercadoPago) return Promise.resolve();
  if (loading) return loading;
  loading = new Promise<void>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = SDK_URL;
    script.async = true;
    script.referrerPolicy = "strict-origin-when-cross-origin";
    script.onload = () => resolve();
    script.onerror = () => {
      loading = null;
      script.remove();
      reject(new Error("Não foi possível carregar o pagamento com cartão. Verifique sua conexão."));
    };
    document.head.appendChild(script);
  });
  return loading;
}

const instances = new Map<string, MercadoPagoInstance>();

export async function mercadoPago(publicKey: string): Promise<MercadoPagoInstance> {
  await loadSdk();
  if (!window.MercadoPago) throw new Error("Pagamento com cartão indisponível no momento.");
  let instance = instances.get(publicKey);
  if (!instance) {
    instance = new window.MercadoPago(publicKey, { locale: "pt-BR" });
    instances.set(publicKey, instance);
  }
  return instance;
}

export function newIdempotencyKey(): string {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID();
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return Array.from(bytes, (b: number) => b.toString(16).padStart(2, "0")).join("");
}
