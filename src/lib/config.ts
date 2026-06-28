/** Demo wallet top-up without Paystack — off in production unless explicitly enabled. */
export function allowDemoWalletTopup() {
  return import.meta.env.VITE_ALLOW_DEMO_TOPUP === "true" || import.meta.env.DEV;
}
