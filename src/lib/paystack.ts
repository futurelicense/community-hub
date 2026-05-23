declare global {
  interface Window {
    PaystackPop?: {
      setup: (options: PaystackSetupOptions) => { openIframe: () => void };
    };
  }
}

type PaystackSetupOptions = {
  key: string;
  email: string;
  amount: number;
  currency?: string;
  ref: string;
  label?: string;
  onClose: () => void;
  callback: (response: { reference: string; status: string }) => void;
};

const SCRIPT_URL = "https://js.paystack.co/v1/inline.js";

let loadPromise: Promise<void> | null = null;

export function getPaystackPublicKey() {
  return import.meta.env.VITE_PAYSTACK_PUBLIC_KEY as string | undefined;
}

export function isPaystackConfigured() {
  const key = getPaystackPublicKey();
  return Boolean(key && key.startsWith("pk_"));
}

function loadPaystackScript(): Promise<void> {
  if (typeof window === "undefined") return Promise.reject(new Error("Paystack requires a browser"));
  if (window.PaystackPop) return Promise.resolve();
  if (loadPromise) return loadPromise;

  loadPromise = new Promise((resolve, reject) => {
    const existing = document.querySelector(`script[src="${SCRIPT_URL}"]`);
    if (existing) {
      existing.addEventListener("load", () => resolve());
      existing.addEventListener("error", () => reject(new Error("Failed to load Paystack")));
      return;
    }
    const script = document.createElement("script");
    script.src = SCRIPT_URL;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Failed to load Paystack"));
    document.body.appendChild(script);
  });

  return loadPromise;
}

export async function openPaystackTopup(options: {
  email: string;
  amountNaira: number;
  onSuccess: (reference: string) => void | Promise<void>;
  onClose?: () => void;
}) {
  const key = getPaystackPublicKey();
  if (!key) throw new Error("Paystack public key not configured (VITE_PAYSTACK_PUBLIC_KEY)");

  await loadPaystackScript();
  if (!window.PaystackPop) throw new Error("Paystack failed to initialize");

  const ref = `thumbit_${crypto.randomUUID().replace(/-/g, "").slice(0, 16)}`;
  const amountKobo = Math.round(options.amountNaira * 100);

  const handler = window.PaystackPop.setup({
    key,
    email: options.email,
    amount: amountKobo,
    currency: "NGN",
    ref,
    label: "ThumbIt wallet",
    onClose: () => options.onClose?.(),
    callback: (response) => {
      void Promise.resolve(options.onSuccess(response.reference));
    },
  });

  handler.openIframe();
}
