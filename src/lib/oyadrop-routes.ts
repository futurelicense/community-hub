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
  if (p === "/api/external/beauty/public") return true;
  if (p === "/api/external/laundry/cash-on-delivery/status") return true;
  if (p === "/api/external/laundry/public") return true;
  if (/^\/api\/external\/laundry\/public\/\d+\/services$/.test(p)) return true;
  if (p === "/api/external/geofence/active") return true;
  if (/^\/api\/external\/supermarket\/public(?:\/\d+\/products)?$/.test(p)) return true;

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

/** Explicit proxy surface; reject normalized/traversal paths and unknown endpoints. */
export function isAllowedOyaDropRequest(path: string, method: string): boolean {
  const pathname = oyaDropPathOnly(path);
  if (!/^\/api\/external\/[a-z0-9/-]+$/.test(pathname) || pathname.includes("//")) return false;
  if (isOyaDropPublicPath(path)) return method === "GET";
  const route = pathname.slice("/api/external/".length);
  const readOnly = /^(dashboard\/stats|oya-eat\/(shops|shop-products|shop-categories))$/;
  if (readOnly.test(route)) return method === "GET";
  if (/^(supermarket|pharmacy|oya-eat)\/cart$/.test(route)) {
    return ["GET", "POST", "PATCH", "PUT", "DELETE"].includes(method);
  }
  if (/^beauty\/wishlist$/.test(route)) return ["GET", "POST", "DELETE"].includes(method);
  if (/^oya-eat-provider\/sync-user$/.test(route)) return ["GET", "POST"].includes(method);
  if (/^(supermarket|pharmacy|oya-eat|laundry)\/orders$/.test(route))
    return ["GET", "POST"].includes(method);
  if (/^oya-eat\/(smart-suggestions|shop-products\/waitlist)$/.test(route))
    return ["GET", "POST"].includes(method);
  return (
    method === "POST" &&
    (/^(supermarket|pharmacy)\/payment\/(wallet|paystack)$/.test(route) ||
      /^oya-eat\/(orders\/payment|missions\/(fast-food\/section-open|track-app-open))$/.test(
        route,
      ) ||
      /^laundry\/public\/\d+\/orders$/.test(route) ||
      route === "beauty/bookings")
  );
}
