import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);
  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) return json({ error: "Unauthorized" }, 401);
    const userClient = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { Authorization: authHeader } } },
    );
    const {
      data: { user },
      error: authError,
    } = await userClient.auth.getUser();
    if (authError || !user) return json({ error: "Unauthorized" }, 401);
    const admin = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );
    const input = await req.json();
    if (input.action === "initialize") {
      const amountKobo = input.amountKobo;
      if (!Number.isSafeInteger(amountKobo) || amountKobo <= 0 || amountKobo > 999999999999) {
        return json({ error: "Invalid amount" }, 400);
      }
      if (!user.email) return json({ error: "Email required" }, 400);
      const { data: member, error: memberError } = await admin
        .from("estate_members")
        .select("id")
        .eq("user_id", user.id)
        .eq("status", "active")
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (memberError) throw memberError;
      if (!member) return json({ error: "No active estate membership" }, 400);
      const reference = `myvila_${crypto.randomUUID().replace(/-/g, "")}`;
      const { error } = await admin.from("wallet_topup_intents").insert({
        reference,
        member_id: member.id,
        amount_kobo: amountKobo,
      });
      if (error) throw error;
      return json({ reference, amountKobo, email: user.email });
    }
    const reference = typeof input.reference === "string" ? input.reference.trim() : "";
    if (!/^myvila_[a-f0-9]{32}$/.test(reference)) return json({ error: "Invalid reference" }, 400);
    // Check ownership before querying Paystack, including for idempotent retries.
    const { data: intent, error: intentError } = await admin
      .from("wallet_topup_intents")
      .select("member_id, amount_kobo")
      .eq("reference", reference)
      .maybeSingle();
    if (intentError) throw intentError;
    if (!intent) return json({ error: "Unknown payment reference" }, 400);
    const { data: member, error: memberError } = await admin
      .from("estate_members")
      .select("id")
      .eq("id", intent.member_id)
      .eq("user_id", user.id)
      .eq("status", "active")
      .maybeSingle();
    if (memberError) throw memberError;
    if (!member) return json({ error: "Payment does not belong to this user" }, 403);
    const secret = Deno.env.get("PAYSTACK_SECRET_KEY");
    if (!secret) throw new Error("PAYSTACK_SECRET_KEY not configured");
    const response = await fetch(
      `https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`,
      { headers: { Authorization: `Bearer ${secret}` } },
    );
    const verified = await response.json();
    const payment = verified.data;
    if (
      !response.ok ||
      !verified.status ||
      payment?.status !== "success" ||
      payment.currency !== "NGN" ||
      payment.reference !== reference ||
      !Number.isSafeInteger(payment.amount) ||
      payment.amount !== Number(intent.amount_kobo)
    ) {
      return json({ error: "Payment verification failed" }, 400);
    }
    const { data, error } = await admin.rpc("credit_verified_paystack_topup", {
      p_reference: reference,
      p_user_id: user.id,
      p_amount_kobo: payment.amount,
    });
    if (error) throw error;
    return json(data);
  } catch (error) {
    console.error("[verify-paystack-topup]", error);
    return json({ error: "Unable to process wallet top-up" }, 500);
  }
});
