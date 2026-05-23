import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase/client";
import type { MemberRole, PlatformEstateRow, PlatformMemberRow } from "@/lib/supabase/database.types";

export const platformKeys = {
  estates: ["platform", "estates"] as const,
  members: (estateId: string) => ["platform", "members", estateId] as const,
};

export function usePlatformEstates() {
  return useQuery({
    queryKey: platformKeys.estates,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("platform_list_estates");
      if (error) throw error;
      return (data ?? []) as PlatformEstateRow[];
    },
  });
}

export function usePlatformMembers(estateId: string | undefined) {
  return useQuery({
    queryKey: platformKeys.members(estateId ?? ""),
    enabled: Boolean(estateId),
    queryFn: async () => {
      const { data, error } = await supabase.rpc("platform_list_members", { p_estate_id: estateId! });
      if (error) throw error;
      return (data ?? []) as PlatformMemberRow[];
    },
  });
}

export function usePlatformUpdateMember(estateId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: {
      memberId: string;
      role?: MemberRole;
      status?: "active" | "suspended";
      unitLabel?: string;
    }) => {
      const { data, error } = await supabase.rpc("platform_update_member", {
        p_member_id: input.memberId,
        p_role: input.role ?? undefined,
        p_status: input.status ?? undefined,
        p_unit_label: input.unitLabel ?? undefined,
      });
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: platformKeys.members(estateId) });
      qc.invalidateQueries({ queryKey: platformKeys.estates });
    },
  });
}

export function usePlatformAddMember(estateId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: { email: string; role: MemberRole; unitLabel?: string }) => {
      const { data, error } = await supabase.rpc("platform_add_member", {
        p_estate_id: estateId,
        p_email: input.email.trim(),
        p_role: input.role,
        p_unit_label: input.unitLabel ?? "—",
      });
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: platformKeys.members(estateId) });
      qc.invalidateQueries({ queryKey: platformKeys.estates });
    },
  });
}

export function usePlatformAppointManager(estateId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: { email: string; unitLabel?: string }) => {
      const { data, error } = await supabase.rpc("platform_appoint_manager", {
        p_estate_id: estateId,
        p_email: input.email.trim(),
        p_unit_label: input.unitLabel ?? "Management office",
      });
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: platformKeys.members(estateId) });
      qc.invalidateQueries({ queryKey: platformKeys.estates });
    },
  });
}

export function usePlatformSetAdmin() {
  return useMutation({
    mutationFn: async (input: { email: string; grant: boolean }) => {
      const { data, error } = await supabase.rpc("platform_set_admin", {
        p_email: input.email.trim(),
        p_grant: input.grant,
      });
      if (error) throw error;
      return data;
    },
  });
}
