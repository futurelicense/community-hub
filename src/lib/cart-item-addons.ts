export type CartExtraLine = { name: string; price: string | number; quantity?: number };
export type CartComplementLine = { name: string };

export type CartLineAddonsNormalized = {
  extras: CartExtraLine[];
  complements: CartComplementLine[];
};

export function normalizeCartLineAddons(stored: unknown): CartLineAddonsNormalized {
  if (stored == null) return { extras: [], complements: [] };
  if (Array.isArray(stored)) {
    return { extras: stored as CartExtraLine[], complements: [] };
  }
  if (typeof stored === "object") {
    const o = stored as Record<string, unknown>;
    return {
      extras: Array.isArray(o.extras) ? (o.extras as CartExtraLine[]) : [],
      complements: Array.isArray(o.complements) ? (o.complements as CartComplementLine[]) : [],
    };
  }
  return { extras: [], complements: [] };
}

export function formatOrderItemAddonsStorage(input: CartLineAddonsNormalized): string {
  return JSON.stringify(input);
}

const CART_EXTRAS_KEY = "oya-eat-cart-extras";

function readLocalStorage(key: string): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeLocalStorage(key: string, value: string) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, value);
  } catch {
    /* ignore quota / private mode */
  }
}

function removeLocalStorage(key: string) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(key);
  } catch {
    /* ignore */
  }
}

export function getEatCartExtras(): Record<number, CartLineAddonsNormalized> {
  try {
    const raw = readLocalStorage(CART_EXTRAS_KEY);
    return JSON.parse(raw || "{}") as Record<number, CartLineAddonsNormalized>;
  } catch {
    return {};
  }
}

export function setEatCartExtras(cartItemId: number, addons: CartLineAddonsNormalized) {
  const all = getEatCartExtras();
  all[cartItemId] = addons;
  writeLocalStorage(CART_EXTRAS_KEY, JSON.stringify(all));
}

export function clearEatCartExtras() {
  removeLocalStorage(CART_EXTRAS_KEY);
}
