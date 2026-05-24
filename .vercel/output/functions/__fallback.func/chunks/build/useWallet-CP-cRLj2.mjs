import { u as useAuth, f as useQuery, d as supabase, q as queryKeys, i as useQueryClient } from "./router-Cl2LaYqZ.mjs";
import { u as useMutation } from "./useMutation-C5bwjhcQ.mjs";
function useWallet() {
  const { membership } = useAuth();
  const memberId = membership?.id;
  return useQuery({
    queryKey: queryKeys.wallet(memberId ?? ""),
    enabled: Boolean(memberId),
    queryFn: async () => {
      const { data: wallet, error: wErr } = await supabase.from("wallet_accounts").select("*").eq("member_id", memberId).single();
      if (wErr) throw wErr;
      const { data: transactions, error: tErr } = await supabase.from("wallet_transactions").select("*").eq("wallet_id", wallet.id).order("at", { ascending: false });
      if (tErr) throw tErr;
      return {
        balance: Number(wallet.balance),
        transactions: (transactions ?? []).map((t) => ({
          ...t,
          amount: Number(t.amount),
          at: new Date(t.at).getTime()
        }))
      };
    }
  });
}
function useLevies() {
  const { membership } = useAuth();
  const estateId = membership?.estate_id;
  const memberId = membership?.id;
  const leviesQuery = useQuery({
    queryKey: queryKeys.levies(estateId ?? ""),
    enabled: Boolean(estateId),
    queryFn: async () => {
      const { data, error } = await supabase.from("levies").select("*").eq("estate_id", estateId).order("due_at", { ascending: true });
      if (error) throw error;
      return (data ?? []).map((l) => ({ ...l, amount: Number(l.amount) }));
    }
  });
  const paymentsQuery = useQuery({
    queryKey: queryKeys.levyPayments(memberId ?? ""),
    enabled: Boolean(memberId),
    queryFn: async () => {
      const { data, error } = await supabase.from("levy_payments").select("levy_id").eq("member_id", memberId);
      if (error) throw error;
      return new Set((data ?? []).map((p) => p.levy_id));
    }
  });
  return { levies: leviesQuery, paidLevyIds: paymentsQuery.data ?? /* @__PURE__ */ new Set(), paymentsLoading: paymentsQuery.isLoading };
}
function useWalletTopup() {
  const qc = useQueryClient();
  const { membership } = useAuth();
  return useMutation({
    mutationFn: async (amount) => {
      const { data, error } = await supabase.rpc("wallet_topup", { p_amount: amount });
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      if (membership) {
        qc.invalidateQueries({ queryKey: queryKeys.wallet(membership.id) });
        qc.invalidateQueries({ queryKey: queryKeys.levyPayments(membership.id) });
      }
    }
  });
}
function useWalletSend() {
  const qc = useQueryClient();
  const { membership } = useAuth();
  return useMutation({
    mutationFn: async (input) => {
      const { data, error } = await supabase.rpc("wallet_send", {
        p_to_member_id: input.toMemberId,
        p_amount: input.amount,
        p_note: input.note ?? null
      });
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      if (membership) {
        qc.invalidateQueries({ queryKey: queryKeys.wallet(membership.id) });
      }
    }
  });
}
function useWalletTopupPaystack() {
  const qc = useQueryClient();
  const { membership } = useAuth();
  return useMutation({
    mutationFn: async (input) => {
      const { data, error } = await supabase.rpc("wallet_topup_paystack", {
        p_reference: input.reference,
        p_amount: input.amount
      });
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      if (membership) {
        qc.invalidateQueries({ queryKey: queryKeys.wallet(membership.id) });
      }
    }
  });
}
function usePayLevy() {
  const qc = useQueryClient();
  const { membership } = useAuth();
  return useMutation({
    mutationFn: async (levyId) => {
      const { error } = await supabase.rpc("wallet_pay_levy", { p_levy_id: levyId });
      if (error) throw error;
    },
    onSuccess: () => {
      if (membership) {
        qc.invalidateQueries({ queryKey: queryKeys.wallet(membership.id) });
        qc.invalidateQueries({ queryKey: queryKeys.levyPayments(membership.id) });
      }
    }
  });
}
export {
  usePayLevy as a,
  useWallet as b,
  useWalletSend as c,
  useWalletTopup as d,
  useWalletTopupPaystack as e,
  useLevies as u
};
