import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

export type LevyReconciliationStatus = "unmatched" | "matched" | "disputed" | "written_off";

export type LevyPaymentRow = {
  id: string;
  levy_id: string;
  member_id: string;
  paid_at: string;
  reconciliation_status: LevyReconciliationStatus;
  reconciliation_note: string;
  reconciled_at: string | null;
  levy?: { name: string; amount: number };
  member?: { unit_label: string | null; full_name: string | null };
};

export function useLevyPaymentsForReconciliation() {
  const { membership, role } = useAuth();
  const estateId = membership?.estate_id;

  return useQuery({
    queryKey: ["levy-payments-reconciliation", estateId],
    enabled: Boolean(estateId) && role === "manager",
    queryFn: async () => {
      const { data: levies, error: lErr } = await supabase
        .from("levies")
        .select("id, name, amount")
        .eq("estate_id", estateId!);
      if (lErr) throw lErr;
      const levyIds = (levies ?? []).map((l) => l.id);
      if (levyIds.length === 0) return [] as LevyPaymentRow[];

      const levyMap = new Map((levies ?? []).map((l) => [l.id, l]));

      const { data: payments, error: pErr } = await supabase
        .from("levy_payments")
        .select("*")
        .in("levy_id", levyIds)
        .order("paid_at", { ascending: false })
        .limit(100);
      if (pErr) throw pErr;

      const memberIds = [...new Set((payments ?? []).map((p) => p.member_id))];
      const memberMap = new Map<string, { unit_label: string | null; full_name: string | null }>();
      if (memberIds.length > 0) {
        const { data: members } = await supabase
          .from("estate_members")
          .select("id, unit_label, profiles(full_name)")
          .in("id", memberIds);
        for (const m of members ?? []) {
          const profile = m.profiles as { full_name: string | null } | null;
          memberMap.set(m.id, { unit_label: m.unit_label, full_name: profile?.full_name ?? null });
        }
      }

      return (payments ?? []).map((p) => ({
        ...p,
        reconciliation_status: p.reconciliation_status as LevyReconciliationStatus,
        reconciliation_note: p.reconciliation_note ?? "",
        levy: levyMap.get(p.levy_id),
        member: memberMap.get(p.member_id),
      })) as LevyPaymentRow[];
    },
  });
}

export function useUnsuspendResident() {
  const qc = useQueryClient();
  const { membership } = useAuth();

  return useMutation({
    mutationFn: async (memberId: string) => {
      const { error } = await supabase.rpc("manager_unsuspend_resident", {
        p_member_id: memberId,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      if (membership) {
        qc.invalidateQueries({ queryKey: ["suspended-residents", membership.estate_id] });
        qc.invalidateQueries({ queryKey: ["managerOverview"] });
      }
    },
  });
}

export function useReconcileLevyPayment() {
  const qc = useQueryClient();
  const { membership } = useAuth();

  return useMutation({
    mutationFn: async (input: {
      paymentId: string;
      status: LevyReconciliationStatus;
      note?: string;
    }) => {
      const { error } = await supabase.rpc("reconcile_levy_payment", {
        p_payment_id: input.paymentId,
        p_status: input.status,
        p_note: input.note ?? "",
      });
      if (error) throw error;
    },
    onSuccess: () => {
      if (membership) {
        qc.invalidateQueries({ queryKey: ["levy-payments-reconciliation", membership.estate_id] });
        qc.invalidateQueries({ queryKey: ["managerOverview"] });
        qc.invalidateQueries({ queryKey: ["levy-summary", membership.estate_id] });
      }
    },
  });
}

export function useSuspendedResidents() {
  const { membership, role } = useAuth();
  const estateId = membership?.estate_id;

  return useQuery({
    queryKey: ["suspended-residents", estateId],
    enabled: Boolean(estateId) && role === "manager",
    queryFn: async () => {
      const { data: residents, error } = await supabase
        .from("estate_members")
        .select("id, unit_label, service_active_until, profiles(full_name)")
        .eq("estate_id", estateId!)
        .eq("role", "resident")
        .eq("status", "active");
      if (error) throw error;

      const suspended: {
        id: string;
        unit_label: string | null;
        full_name: string | null;
        service_active_until: string | null;
      }[] = [];

      for (const r of residents ?? []) {
        const { data: isSuspended, error: sErr } = await supabase.rpc(
          "is_member_service_suspended",
          {
            p_member_id: r.id,
          },
        );
        if (sErr) throw sErr;
        if (isSuspended) {
          const profile = r.profiles as { full_name: string | null } | null;
          suspended.push({
            id: r.id,
            unit_label: r.unit_label,
            full_name: profile?.full_name ?? null,
            service_active_until: r.service_active_until,
          });
        }
      }

      return suspended;
    },
  });
}
