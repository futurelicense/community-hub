import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { INVITE_DEFAULTS, generateInviteCode } from "@/lib/invite-code";

export type EstateInvite = {
  id: string;
  code: string;
  role: "resident" | "guard" | "manager";
  max_uses: number;
  uses_count: number;
  expires_at: string | null;
  created_at: string;
};

/** Invite codes for the manager's own estate (RLS: managers only). */
export function useEstateInvites() {
  const { membership, role } = useAuth();
  const estateId = membership?.estate_id;
  return useQuery({
    queryKey: ["estate-invites", estateId],
    enabled: Boolean(estateId) && role === "manager",
    queryFn: async () => {
      const { data, error } = await supabase
        .from("estate_invites")
        .select("id, code, role, max_uses, uses_count, expires_at, created_at")
        .eq("estate_id", estateId!)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as EstateInvite[];
    },
  });
}

export function useCreateEstateInvite() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (inviteRole: "resident" | "guard") => {
      const defaults = INVITE_DEFAULTS[inviteRole];
      const code = generateInviteCode(inviteRole === "guard" ? "GRD" : "RES");
      const { error } = await supabase.rpc("create_estate_invite", {
        p_code: code,
        p_role: inviteRole,
        p_max_uses: defaults.maxUses,
        p_expires_days: defaults.expiresDays,
      });
      if (error) throw error;
      return code;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["estate-invites"] });
      qc.invalidateQueries({ queryKey: ["setup-checklist"] });
    },
  });
}

export function useRevokeEstateInvite() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (inviteId: string) => {
      const { error } = await supabase.from("estate_invites").delete().eq("id", inviteId);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["estate-invites"] });
      qc.invalidateQueries({ queryKey: ["setup-checklist"] });
    },
  });
}
