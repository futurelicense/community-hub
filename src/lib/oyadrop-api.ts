import { oyaDropProxy } from "@/lib/oya-drop-proxy";
import {
  clerkUserIdFromPath,
  isOyaDropPublicPath,
  requiresClerkUserId,
  withClerkUserIdOnPath,
} from "@/lib/oyadrop-routes";

export { withClerkUserIdOnPath, isOyaDropPublicPath, requiresClerkUserId } from "@/lib/oyadrop-routes";

export const OYADROP_BASE_URL =
  (import.meta.env.VITE_OYADROP_API_URL as string | undefined)?.replace(/\/$/, "") ||
  "https://www.oyadrop.com";

export const OYA_BUY_RATE_PER_KM = 200;

/**
 * Optional fixed OyaDrop guest id for this app deployment.
 * When set, all Oya Buy / Oya Eat user-scoped calls use this id instead of myvila_{supabaseUserId}.
 */
const FIXED_OYADROP_CLERK_USER_ID = (
  import.meta.env.VITE_OYADROP_CLERK_USER_ID as string | undefined
)?.trim();

export function isFixedOyaDropClerkUserId() {
  return Boolean(FIXED_OYADROP_CLERK_USER_ID);
}

if (import.meta.env.DEV) {
  console.log(
    "[OyaDrop] clerk id mode:",
    isFixedOyaDropClerkUserId() ? "fixed (env)" : "per-user (myvila_{supabaseId})",
  );
}

/** Resolve OyaDrop clerkUserId for API calls (fixed env id or myvila_{supabaseUserId}). */
export function getOyaDropClerkUserId(supabaseUserId?: string | null): string | null {
  if (FIXED_OYADROP_CLERK_USER_ID) return FIXED_OYADROP_CLERK_USER_ID;
  if (!supabaseUserId) return null;
  return `myvila_${supabaseUserId}`;
}

/** @deprecated Prefer getOyaDropClerkUserId — kept for callers passing myvila uuid only. */
export function oyaDropExternalUserId(myvilaUserId: string) {
  return getOyaDropClerkUserId(myvilaUserId) ?? `myvila_${myvilaUserId}`;
}

export type OyaSupermarket = {
  id: number;
  name: string;
  logo: string | null;
  address: string | null;
  city: string | null;
  state: string | null;
  latitude: string | number | null;
  longitude: string | number | null;
  rating: string | number | null;
  reviewCount: number | null;
};

export type OyaProduct = {
  id: number;
  productId?: string;
  name: string;
  description: string | null;
  image: string | null;
  price: number;
  stock: number;
  unit: string | null;
  category: string | null;
  isAvailable: boolean;
  discount?: string | number | null;
  discountType?: string | null;
};

export type OyaCartItem = {
  id: number;
  productId: number;
  supermarketId: number;
  quantity: number;
  product: OyaProduct;
};

export type OyaOrder = {
  id: number;
  orderId: string;
  status?: string;
  totalAmount?: number;
  deliveryFee?: number;
  orderOtp?: string;
  paymentMethod?: string;
  paid?: boolean;
};

export type OyaGeofence = {
  id: number;
  geofenceId?: string;
  locationName: string;
  ranges: { lat: number; lng: number }[];
  maxKmForUsers?: number | string;
  basePrice?: number | null;
};

type OyaApiOptions = {
  method?: string;
  clerkUserId?: string;
  body?: Record<string, unknown>;
};

export class OyaDropApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

function prepareRequest(path: string, options: OyaApiOptions) {
  const method = options.method ?? "GET";
  const isPublic = isOyaDropPublicPath(path);
  const needsUser = requiresClerkUserId(path);

  if (needsUser && !options.clerkUserId) {
    throw new OyaDropApiError("clerkUserId query parameter is required", 400);
  }

  const clerkUserId = isPublic ? undefined : options.clerkUserId;
  const pathForUrl = clerkUserId ? withClerkUserIdOnPath(path, clerkUserId) : path;
  const resolvedUserId = clerkUserId ?? clerkUserIdFromPath(pathForUrl);

  const init: RequestInit = {
    method,
    headers: { Accept: "application/json" },
  };

  const hasWriteBody = method !== "GET" && method !== "DELETE";

  if (options.body && hasWriteBody) {
    init.headers = { ...init.headers, "Content-Type": "application/json" };
    init.body = JSON.stringify(
      resolvedUserId ? { ...options.body, clerkUserId: resolvedUserId } : options.body,
    );
  } else if (resolvedUserId && hasWriteBody && !options.body) {
    init.headers = { ...init.headers, "Content-Type": "application/json" };
    init.body = JSON.stringify({ clerkUserId: resolvedUserId });
  }

  return { pathForUrl, init, isPublic, clerkUserId: resolvedUserId, method };
}

async function oyaApiDirect<T>(path: string, options: OyaApiOptions = {}): Promise<T> {
  const { pathForUrl, init } = prepareRequest(path, options);
  const url = new URL(`${OYADROP_BASE_URL}${pathForUrl}`);

  const res = await fetch(url.toString(), init);
  const data = (await res.json().catch(() => ({}))) as { error?: string };

  if (!res.ok) {
    throw new OyaDropApiError(data.error || `Request failed (${res.status})`, res.status);
  }

  return data as T;
}

/** Public catalog/config — no clerkUserId. */
export function oyaPublicApi<T = unknown>(
  path: string,
  options: Omit<OyaApiOptions, "clerkUserId"> = {},
): Promise<T> {
  return oyaApi<T>(path, options);
}

/** User-scoped — clerkUserId required (user must be synced via sync-user first). */
export function oyaUserApi<T = unknown>(
  path: string,
  clerkUserId: string,
  options: Omit<OyaApiOptions, "clerkUserId"> = {},
): Promise<T> {
  return oyaApi<T>(path, { ...options, clerkUserId });
}

/** Browser calls go through same-origin server proxy to avoid CORS. */
export async function oyaApi<T = unknown>(path: string, options: OyaApiOptions = {}): Promise<T> {
  const prepared = prepareRequest(path, options);
  const tag = `[OyaDrop API] ${prepared.method} ${path}`;

  if (typeof window === "undefined") {
    console.log(tag, "(server direct)", {
      public: prepared.isPublic,
      clerkUserId: prepared.clerkUserId ? "***" : undefined,
    });
    return oyaApiDirect<T>(path, options);
  }

  console.log(tag, "→ proxy", {
    public: prepared.isPublic,
    clerkUserId: prepared.clerkUserId ? "***" : undefined,
    hasBody: Boolean(options.body),
  });

  const result = await oyaDropProxy({
    data: {
      path: prepared.pathForUrl,
      method: prepared.method,
      clerkUserId: prepared.clerkUserId,
      bodyJson: options.body ? JSON.stringify(options.body) : undefined,
      isPublic: prepared.isPublic,
    },
  });

  if (!result.ok) {
    console.error(tag, "✗ failed", { status: result.status, error: result.error });
    throw new OyaDropApiError(result.error, result.status);
  }

  const parsed = JSON.parse(result.data) as T;
  console.log(tag, "✓ ok", {
    status: result.status,
    preview: Array.isArray(parsed)
      ? `array[${parsed.length}]`
      : typeof parsed === "object" && parsed !== null
        ? `object{${Object.keys(parsed as object).slice(0, 8).join(",")}}`
        : parsed,
  });
  return parsed;
}

export function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function parseCoord(value: unknown): number | null {
  if (value == null || value === "") return null;
  const n = typeof value === "number" ? value : Number(value);
  return Number.isFinite(n) ? n : null;
}

/** Ray-casting point-in-polygon for geofence delivery zones. */
export function pointInPolygon(point: { lat: number; lng: number }, polygon: { lat: number; lng: number }[]) {
  if (polygon.length < 3) return false;
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const xi = polygon[i].lng;
    const yi = polygon[i].lat;
    const xj = polygon[j].lng;
    const yj = polygon[j].lat;
    const intersect =
      yi > point.lat !== yj > point.lat &&
      point.lng < ((xj - xi) * (point.lat - yi)) / (yj - yi + Number.EPSILON) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

export function isOyaDropUserMissingError(error: unknown) {
  if (!(error instanceof OyaDropApiError)) return false;
  if (error.status === 404) return true;
  return /user not found|not found/i.test(error.message);
}
