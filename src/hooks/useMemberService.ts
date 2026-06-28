import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

export function useMemberServiceSuspended() {
  const { membership, role } = useAuth();
  return useQuery({
    queryKey: ["memberServiceSuspended", membership?.id],
    enabled: Boolean(membership?.id) && role === "resident",
    queryFn: async () => {
      const { data, error } = await supabase.rpc("is_member_service_suspended", {
        p_member_id: membership!.id,
      });
      if (error) throw error;
      return Boolean(data);
    },
    staleTime: 30_000,
  });
}

export function useManagerOverview() {
  const { role } = useAuth();
  return useQuery({
    queryKey: ["managerOverview"],
    enabled: role === "manager",
    queryFn: async () => {
      const { data, error } = await supabase.rpc("manager_estate_overview");
      if (error) throw error;
      return data as {
        activePanicCount: number;
        suspendedResidents: number;
        unmatchedPayments: number;
      };
    },
    refetchInterval: 60_000,
  });
}

export function useInvalidateMemberService() {
  const qc = useQueryClient();
  return () => qc.invalidateQueries({ queryKey: ["memberServiceSuspended"] });
}
