/** Path without query string, always starts with /api/external/ */
export function oyaDropPathOnly(path: string): string {
  return path.split("?")[0];
}

/**
 * Public OyaDrop external routes — no clerkUserId / userId required.
 * @see OYA_EAT_CUSTOMER_EXTERNAL_API.md
 */
export function isOyaDropPublicPath(path: string): boolean {
  const p = oyaDropPathOnly(path);
  if (p === "/api/external/supermarket/cash-on-delivery/status") return true;
  if (p === "/api/external/pharmacy/cash-on-delivery/status") return true;
  if (p === "/api/external/pharmacy/medications/public") return true;
  if (p === "/api/external/beauty/cash-on-delivery/status") return true;
  if (p.startsWith("/api/external/beauty/public")) return true;
  if (p === "/api/external/laundry/cash-on-delivery/status") return true;
  if (p === "/api/external/laundry/public") return true;
  if (/^\/api\/external\/laundry\/public\/\d+\/services$/.test(p)) return true;
  if (p === "/api/external/geofence/active") return true;
  if (p.startsWith("/api/external/supermarket/public")) return true;
  if (p.startsWith("/api/external/fast-food/orders")) return true;
  return false;
}

/** User-scoped routes must pass clerkUserId (sync-user first). */
export function requiresClerkUserId(path: string): boolean {
  return path.startsWith("/api/external/") && !isOyaDropPublicPath(path);
}

export function clerkUserIdFromPath(path: string): string | undefined {
  const match = path.match(/[?&](?:clerkUserId|userId)=([^&]+)/);
  return match ? decodeURIComponent(match[1]) : undefined;
}

/** Append clerkUserId (or userId alias) to path query string. */
export function withClerkUserIdOnPath(path: string, clerkUserId?: string): string {
  if (!clerkUserId || /[?&](?:clerkUserId|userId)=/.test(path)) return path;
  const sep = path.includes("?") ? "&" : "?";
  return `${path}${sep}clerkUserId=${encodeURIComponent(clerkUserId)}`;
}
