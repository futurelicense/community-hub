import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

export type VehicleStickerSummary = {
  enabled: boolean;
  resident_quota: number;
  residents_issued: number;
  remaining: number;
};

export type VehicleStickerRow = {
  id: string;
  estate_id: string;
  member_id: string;
  vehicle_plate: string;
  sticker_code: string;
  status: string;
  created_at: string;
  member?: { unit_label: string | null; full_name: string | null };
};

export function useVehicleStickerSummary() {
  const { role } = useAuth();
  return useQuery({
    queryKey: ["vehicle-sticker-summary"],
    enabled: role === "manager",
    queryFn: async () => {
      const { data, error } = await supabase.rpc("vehicle_sticker_summary");
      if (error) throw error;
      return data as VehicleStickerSummary;
    },
  });
}

export function useVehicleStickers() {
  const { membership, role } = useAuth();
  const estateId = membership?.estate_id;

  return useQuery({
    queryKey: ["vehicle-stickers", estateId],
    enabled: Boolean(estateId) && role === "manager",
    queryFn: async () => {
      const { data, error } = await supabase
        .from("vehicle_stickers")
        .select("*")
        .eq("estate_id", estateId!)
        .eq("status", "active")
        .order("created_at", { ascending: false });
      if (error) throw error;

      const memberIds = [...new Set((data ?? []).map((s) => s.member_id))];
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

      return (data ?? []).map((s) => ({
        ...s,
        member: memberMap.get(s.member_id),
      })) as VehicleStickerRow[];
    },
  });
}

export function useIssueVehicleSticker() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: { memberId: string; vehiclePlate: string }) => {
      const { data, error } = await supabase.rpc("manager_issue_vehicle_sticker", {
        p_member_id: input.memberId,
        p_vehicle_plate: input.vehiclePlate,
      });
      if (error) throw error;
      return data as { id: string; sticker_code: string; vehicle_plate: string; member_id: string };
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["vehicle-stickers"] });
      qc.invalidateQueries({ queryKey: ["vehicle-sticker-summary"] });
    },
  });
}

export function useRevokeVehicleSticker() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (stickerId: string) => {
      const { error } = await supabase.rpc("manager_revoke_vehicle_sticker", {
        p_sticker_id: stickerId,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["vehicle-stickers"] });
      qc.invalidateQueries({ queryKey: ["vehicle-sticker-summary"] });
    },
  });
}

export function usePlatformSetVehicleStickerPolicy() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: { estateId: string; enabled: boolean; residentQuota: number }) => {
      const { error } = await supabase.rpc("platform_set_vehicle_sticker_policy", {
        p_estate_id: input.estateId,
        p_enabled: input.enabled,
        p_resident_quota: input.residentQuota,
      });
      if (error) throw error;
    },
    onSuccess: (_d, vars) => {
      qc.invalidateQueries({ queryKey: ["platform", "estate", vars.estateId] });
    },
  });
}
