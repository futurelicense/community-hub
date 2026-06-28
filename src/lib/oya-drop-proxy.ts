import { createServerFn } from "@tanstack/react-start";
import {
  clerkUserIdFromPath,
  isOyaDropPublicPath,
  requiresClerkUserId,
  withClerkUserIdOnPath,
} from "@/lib/oyadrop-routes";
import { fetchOyaDropUpstream, parseOyaDropUpstreamJson } from "@/lib/oyadrop-upstream-fetch";

export type OyaDropProxyInput = {
  path: string;
  method?: string;
  clerkUserId?: string;
  /** JSON-serialized request body (keeps server-fn input serializable). */
  bodyJson?: string;
  /** Client marks public routes so we never require clerkUserId. */
  isPublic?: boolean;
};

export type OyaDropProxyResult =
  | { ok: true; status: number; data: string }
  | { ok: false; status: number; error: string };

function oyadropUpstreamBase() {
  return (
    process.env.OYADROP_API_URL ||
    process.env.VITE_OYADROP_API_URL ||
    "https://www.oyadrop.com"
  ).replace(/\/$/, "");
}

export const oyaDropProxy = createServerFn({ method: "POST" })
  .validator((data: OyaDropProxyInput) => {
    if (!data?.path?.startsWith("/api/external/")) {
      throw new Error("Invalid OyaDrop path");
    }
    return data;
  })
  .handler(async ({ data }): Promise<OyaDropProxyResult> => {
    const method = data.method ?? "GET";
    const isPublic = data.isPublic ?? isOyaDropPublicPath(data.path);
    const needsUser = !isPublic && requiresClerkUserId(data.path);

    let clerkUserId = isPublic
      ? undefined
      : (data.clerkUserId ?? clerkUserIdFromPath(data.path) ?? undefined);

    if (needsUser && !clerkUserId) {
      console.error("[OyaDrop proxy] ✗ missing clerkUserId for user-scoped route", method, data.path);
      return {
        ok: false,
        status: 400,
        error: "clerkUserId query parameter is required",
      };
    }

    const pathForUrl = clerkUserId ? withClerkUserIdOnPath(data.path, clerkUserId) : data.path;
    const url = new URL(`${oyadropUpstreamBase()}${pathForUrl}`);

    if (clerkUserId) {
      url.searchParams.set("clerkUserId", clerkUserId);
    }

    const init: RequestInit = {
      method,
      headers: { Accept: "application/json" },
    };

    const hasWriteBody = method !== "GET" && method !== "DELETE";

    if (data.bodyJson && hasWriteBody) {
      const parsed = JSON.parse(data.bodyJson) as Record<string, string | number | boolean | null>;
      init.headers = { ...init.headers, "Content-Type": "application/json" };
      init.body = JSON.stringify(clerkUserId ? { ...parsed, clerkUserId } : parsed);
    } else if (clerkUserId && hasWriteBody && !data.bodyJson) {
      init.headers = { ...init.headers, "Content-Type": "application/json" };
      init.body = JSON.stringify({ clerkUserId });
    }

    const fullUrl = url.toString();
    const logUrl = isPublic
      ? fullUrl
      : fullUrl.replace(/clerkUserId=[^&]+/, "clerkUserId=***");
    console.log("[OyaDrop proxy]", method, isPublic ? "(public)" : "(user)", logUrl);

    const UPSTREAM_TIMEOUT_MS = 120_000;
    const MAX_RETRIES = 2;

    const requestHeaders: Record<string, string> = { Accept: "application/json" };
    if (init.headers) {
      const h = init.headers as Record<string, string>;
      if (h["Content-Type"]) requestHeaders["Content-Type"] = h["Content-Type"];
    }

    let upstream: Awaited<ReturnType<typeof fetchOyaDropUpstream>> | null = null;
    let lastError: unknown;

    for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
      try {
        upstream = await fetchOyaDropUpstream(
          fullUrl,
          {
            method,
            headers: requestHeaders,
            body: typeof init.body === "string" ? init.body : undefined,
          },
          UPSTREAM_TIMEOUT_MS,
        );
        break;
      } catch (err) {
        lastError = err;
        if (attempt < MAX_RETRIES) {
          console.warn("[OyaDrop proxy] retry", attempt + 1, data.path.split("?")[0]);
          await new Promise((r) => setTimeout(r, 1000 * (attempt + 1)));
          continue;
        }
        const message = err instanceof Error ? err.message : "Upstream request failed";
        console.error("[OyaDrop proxy] ✗ network", message);
        return { ok: false, status: 502, error: message };
      }
    }

    if (!upstream) {
      const message = lastError instanceof Error ? lastError.message : "Upstream request failed";
      return { ok: false, status: 502, error: message };
    }

    let payload: unknown;
    try {
      payload = parseOyaDropUpstreamJson(upstream.body, upstream.contentEncoding);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Invalid JSON from OyaDrop";
      console.error(
        "[OyaDrop proxy] ✗ JSON decode",
        data.path.split("?")[0],
        upstream.body.length,
        "bytes",
        message,
      );
      return { ok: false, status: 502, error: message };
    }

    if (upstream.status < 200 || upstream.status >= 300) {
      const message =
        (typeof payload === "object" &&
          payload !== null &&
          "error" in payload &&
          typeof payload.error === "string" &&
          payload.error) ||
        `OyaDrop request failed (${upstream.status})`;
      console.error("[OyaDrop proxy] ✗", upstream.status, message);
      return { ok: false, status: upstream.status, error: message };
    }

    const preview = Array.isArray(payload)
      ? `array[${payload.length}]`
      : typeof payload === "object" && payload !== null
        ? `object{${Object.keys(payload as object).slice(0, 6).join(",")}}`
        : String(payload);

    console.log("[OyaDrop proxy] ✓", upstream.status, data.path.split("?")[0], preview);
    return { ok: true, status: upstream.status, data: JSON.stringify(payload) };
  });
