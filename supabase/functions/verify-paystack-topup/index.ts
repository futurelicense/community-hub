import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface PaystackVerifyResponse {
  status: boolean;
  message: string;
  data?: {
    status: string;
    amount: number; // kobo
    reference: string;
    currency: string;
  };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { reference } = (await req.json()) as { reference?: string };
    if (!reference || reference.trim().length < 8) {
      return new Response(JSON.stringify({ error: "reference is required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const paystackSecretKey = Deno.env.get("PAYSTACK_SECRET_KEY");
    if (!paystackSecretKey) {
      return new Response(JSON.stringify({ error: "PAYSTACK_SECRET_KEY not configured" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Verify the payment with Paystack's API
    const verifyRes = await fetch(
      `https://api.paystack.co/transaction/verify/${encodeURIComponent(reference.trim())}`,
      { headers: { Authorization: `Bearer ${paystackSecretKey}` } },
    );
    const verifyJson = (await verifyRes.json()) as PaystackVerifyResponse;

    if (!verifyRes.ok || !verifyJson.status || verifyJson.data?.status !== "success") {
      return new Response(
        JSON.stringify({ error: verifyJson.message ?? "Payment verification failed" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    if (verifyJson.data.currency !== "NGN") {
      return new Response(JSON.stringify({ error: "Only NGN payments are accepted" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Amount from Paystack is in kobo — convert to naira
    const amountNaira = verifyJson.data.amount / 100;

    // Use service-role client to call the RPC (bypasses RLS; authenticated role no longer
    // has execute on wallet_topup_paystack per migration 20250608210000)
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );

    // Resolve the member_id from the JWT so we credit the right wallet
    const userClient = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { Authorization: authHeader } } },
    );
    const { data: { user }, error: userErr } = await userClient.auth.getUser();
    if (userErr || !user) {
      return new Response(JSON.stringify({ error: "Could not resolve user from token" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Fetch the member_id
    const { data: member, error: memberErr } = await supabase
      .from("estate_members")
      .select("id")
      .eq("user_id", user.id)
      .eq("status", "active")
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (memberErr || !member) {
      return new Response(JSON.stringify({ error: "No active estate membership" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Check reference hasn't been used already
    const { data: existing } = await supabase
      .from("paystack_topup_references")
      .select("reference")
      .eq("reference", reference.trim())
      .maybeSingle();
    if (existing) {
      return new Response(JSON.stringify({ error: "Payment reference already used" }), {
        status: 409,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Credit wallet — use service role so it bypasses the revoked authenticated grant
    const { data: wallet, error: walletErr } = await supabase
      .from("wallet_accounts")
      .select("id, balance")
      .eq("member_id", member.id)
      .single();
    if (walletErr || !wallet) {
      return new Response(JSON.stringify({ error: "Wallet not found" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Record the reference to prevent replays
    await supabase.from("paystack_topup_references").insert({
      reference: reference.trim(),
      member_id: member.id,
      amount: amountNaira,
    });

    // Update balance and record transaction
    await supabase
      .from("wallet_accounts")
      .update({ balance: Number(wallet.balance) + amountNaira })
      .eq("id", wallet.id);

    await supabase.from("wallet_transactions").insert({
      wallet_id: wallet.id,
      label: "Wallet top-up (Paystack)",
      amount: amountNaira,
      kind: "topup",
    });

    return new Response(
      JSON.stringify({ ok: true, balance: Number(wallet.balance) + amountNaira }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  } catch (e) {
    console.error(e);
    return new Response(JSON.stringify({ error: (e as Error).message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
