import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase/client";
import { queryKeys } from "@/lib/query-keys";
import { useAuth } from "@/contexts/AuthContext";

export function useWallet() {
  const { membership } = useAuth();
  const memberId = membership?.id;

  return useQuery({
    queryKey: queryKeys.wallet(memberId ?? ""),
    enabled: Boolean(memberId),
    queryFn: async () => {
      const { data: wallet, error: wErr } = await supabase
        .from("wallet_accounts")
        .select("*")
        .eq("member_id", memberId!)
        .single();
      if (wErr) throw wErr;

      const { data: transactions, error: tErr } = await supabase
        .from("wallet_transactions")
        .select("*")
        .eq("wallet_id", wallet.id)
        .order("at", { ascending: false });
      if (tErr) throw tErr;

      return {
        balance: Number(wallet.balance),
        transactions: (transactions ?? []).map((t) => ({
          ...t,
          amount: Number(t.amount),
          at: new Date(t.at).getTime(),
        })),
      };
    },
  });
}

export function useLevies() {
  const { membership } = useAuth();
  const estateId = membership?.estate_id;
  const memberId = membership?.id;

  const leviesQuery = useQuery({
    queryKey: queryKeys.levies(estateId ?? ""),
    enabled: Boolean(estateId),
    queryFn: async () => {
      const { data, error } = await supabase
        .from("levies")
        .select("*")
        .eq("estate_id", estateId!)
        .order("due_at", { ascending: true });
      if (error) throw error;
      return (data ?? []).map((l) => ({ ...l, amount: Number(l.amount) }));
    },
  });

  const paymentsQuery = useQuery({
    queryKey: queryKeys.levyPayments(memberId ?? ""),
    enabled: Boolean(memberId),
    queryFn: async () => {
      const { data, error } = await supabase
        .from("levy_payments")
        .select("levy_id")
        .eq("member_id", memberId!);
      if (error) throw error;
      return new Set((data ?? []).map((p) => p.levy_id));
    },
  });

  return { levies: leviesQuery, paidLevyIds: paymentsQuery.data ?? new Set<string>(), paymentsLoading: paymentsQuery.isLoading };
}

export function useWalletTopup() {
  const qc = useQueryClient();
  const { membership } = useAuth();

  return useMutation({
    mutationFn: async (amount: number) => {
      const { data, error } = await supabase.rpc("wallet_topup", { p_amount: amount });
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      if (membership) {
        qc.invalidateQueries({ queryKey: queryKeys.wallet(membership.id) });
        qc.invalidateQueries({ queryKey: queryKeys.levyPayments(membership.id) });
      }
    },
  });
}

export function useWalletSend() {
  const qc = useQueryClient();
  const { membership } = useAuth();

  return useMutation({
    mutationFn: async (input: { toMemberId: string; amount: number; note?: string }) => {
      const { data, error } = await supabase.rpc("wallet_send", {
        p_to_member_id: input.toMemberId,
        p_amount: input.amount,
        p_note: input.note ?? null,
      });
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      if (membership) {
        qc.invalidateQueries({ queryKey: queryKeys.wallet(membership.id) });
      }
    },
  });
}

export function useWalletTopupPaystack() {
  const qc = useQueryClient();
  const { membership } = useAuth();

  return useMutation({
    mutationFn: async (input: { reference: string }) => {
      const { data, error } = await supabase.functions.invoke("verify-paystack-topup", {
        body: { reference: input.reference },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      return data;
    },
    onSuccess: () => {
      if (membership) {
        qc.invalidateQueries({ queryKey: queryKeys.wallet(membership.id) });
      }
    },
  });
}

export function usePayLevy() {
  const qc = useQueryClient();
  const { membership } = useAuth();

  return useMutation({
    mutationFn: async (levyId: string) => {
      const { error } = await supabase.rpc("wallet_pay_levy", { p_levy_id: levyId });
      if (error) throw error;
    },
    onSuccess: () => {
      if (membership) {
        qc.invalidateQueries({ queryKey: queryKeys.wallet(membership.id) });
        qc.invalidateQueries({ queryKey: queryKeys.levyPayments(membership.id) });
        qc.invalidateQueries({ queryKey: ["memberServiceSuspended", membership.id] });
      }
    },
  });
}
