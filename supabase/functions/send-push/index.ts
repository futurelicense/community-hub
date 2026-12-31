// Sends a Firebase Cloud Messaging push for one security-alert notification.
// Called only by the database trigger private.queue_security_push(), with a shared secret.
//
// Secrets (supabase secrets set …):
//   PUSH_WEBHOOK_SECRET   same value as private.push_settings.webhook_secret
//   FCM_SERVICE_ACCOUNT   the Firebase service-account JSON (Project settings → Service accounts)
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

type ServiceAccount = { project_id: string; client_email: string; private_key: string };

function timingSafeEqual(a: string, b: string) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

const b64url = (bytes: Uint8Array | string) =>
  btoa(typeof bytes === "string" ? bytes : String.fromCharCode(...bytes))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");

let cachedToken: { value: string; expires: number } | null = null;

/** OAuth access token for FCM, from the service account (cached until shortly before expiry). */
async function accessToken(sa: ServiceAccount): Promise<string> {
  if (cachedToken && cachedToken.expires > Date.now() + 60_000) return cachedToken.value;
  const now = Math.floor(Date.now() / 1000);
  const header = b64url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claims = b64url(
    JSON.stringify({
      iss: sa.client_email,
      scope: "https://www.googleapis.com/auth/firebase.messaging",
      aud: "https://oauth2.googleapis.com/token",
      iat: now,
      exp: now + 3600,
    }),
  );
  const pem = sa.private_key.replace(/-----[^-]+-----/g, "").replace(/\s/g, "");
  const key = await crypto.subtle.importKey(
    "pkcs8",
    Uint8Array.from(atob(pem), (c) => c.charCodeAt(0)),
    { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signature = new Uint8Array(
    await crypto.subtle.sign(
      "RSASSA-PKCS1-v1_5",
      key,
      new TextEncoder().encode(`${header}.${claims}`),
    ),
  );
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion: `${header}.${claims}.${b64url(signature)}`,
    }),
  });
  const body = await res.json();
  if (!res.ok || !body.access_token) throw new Error(`Google token request failed (${res.status})`);
  cachedToken = {
    value: body.access_token,
    expires: Date.now() + (body.expires_in ?? 3600) * 1000,
  };
  return cachedToken.value;
}

Deno.serve(async (req) => {
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);
  const secret = Deno.env.get("PUSH_WEBHOOK_SECRET") ?? "";
  if (!secret || !timingSafeEqual(req.headers.get("x-push-secret") ?? "", secret)) {
    return json({ error: "Unauthorized" }, 401);
  }
  try {
    const { notification_id } = await req.json();
    if (typeof notification_id !== "string")
      return json({ error: "notification_id required" }, 400);

    const sa = JSON.parse(Deno.env.get("FCM_SERVICE_ACCOUNT") ?? "null") as ServiceAccount | null;
    if (!sa?.project_id) return json({ error: "FCM_SERVICE_ACCOUNT not configured" }, 500);

    const admin = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );
    const { data: n, error } = await admin
      .from("estate_notifications")
      .select("id, member_id, kind, title, body, link, meta, created_at")
      .eq("id", notification_id)
      .maybeSingle();
    if (error) throw error;
    if (!n || n.kind !== "security_alert") return json({ sent: 0, reason: "not a security alert" });
    // Stale alerts (e.g. a retried webhook) are not worth waking someone for.
    if (Date.now() - new Date(n.created_at).getTime() > 15 * 60_000)
      return json({ sent: 0, reason: "stale" });

    const { data: member } = await admin
      .from("estate_members")
      .select("user_id, status")
      .eq("id", n.member_id)
      .maybeSingle();
    if (!member || member.status !== "active") return json({ sent: 0, reason: "inactive member" });

    const { data: tokens = [] } = await admin
      .from("push_tokens")
      .select("id, token")
      .eq("user_id", member.user_id);
    if (!tokens?.length) return json({ sent: 0, reason: "no devices" });

    const bearer = await accessToken(sa);
    const isPanic = (n.meta as { incident_type?: string } | null)?.incident_type === "panic";
    let sent = 0;
    for (const t of tokens) {
      const res = await fetch(
        `https://fcm.googleapis.com/v1/projects/${sa.project_id}/messages:send`,
        {
          method: "POST",
          headers: { Authorization: `Bearer ${bearer}`, "Content-Type": "application/json" },
          body: JSON.stringify({
            message: {
              token: t.token,
              // Data-only: the app draws the notification itself on its emergency channel.
              data: {
                title: n.title,
                body: n.body ?? "",
                link: n.link ?? "/app",
                kind: n.kind,
                panic: isPanic ? "1" : "0",
                notification_id: n.id,
              },
              android: { priority: "HIGH", ttl: "600s" },
            },
          }),
        },
      );
      if (res.ok) {
        sent++;
      } else if (res.status === 404 || res.status === 400) {
        const err = await res.json().catch(() => ({}));
        const code = JSON.stringify(err);
        if (/UNREGISTERED|INVALID_ARGUMENT/.test(code))
          await admin.from("push_tokens").delete().eq("id", t.id);
      }
    }
    return json({ sent, devices: tokens.length });
  } catch (error) {
    console.error("[send-push]", error);
    return json({ error: "Push failed" }, 500);
  }
});
