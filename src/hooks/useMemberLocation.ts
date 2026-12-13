import { useEffect, useRef } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { getCurrentPosition } from "@/lib/location";

export type GeomapEstateRow = {
  id: string;
  name: string;
  slug: string;
  city: string | null;
  status: string;
  address: string | null;
  center_latitude: number | null;
  center_longitude: number | null;
  geofence_radius_m: number;
  resident_count: number;
  active_resident_count: number;
};

export type GeomapResidentRow = {
  member_id: string;
  estate_id: string;
  estate_name: string;
  unit_label: string | null;
  full_name: string | null;
  latitude: number;
  longitude: number;
  accuracy_m: number | null;
  recorded_at: string;
  distance_m: number | null;
  inside_geofence: boolean | null;
  outside_radius: boolean;
};

export type GeomapSnapshot = {
  estates: GeomapEstateRow[];
  residents: GeomapResidentRow[];
  generated_at: string;
};

export function useRecordMemberLocation() {
  return useMutation({
    mutationFn: async (input: { latitude: number; longitude: number; accuracy?: number }) => {
      const { error } = await supabase.rpc("record_member_location", {
        p_latitude: input.latitude,
        p_longitude: input.longitude,
        p_accuracy_m: input.accuracy ?? null,
      });
      if (error) throw error;
    },
  });
}

/** Foreground location beacon for active residents (platform map).
 *  Only runs when `active` is true (caller must check consent first). */
export function useResidentLocationBeacon(active = false) {
  const { membership } = useAuth();
  const record = useRecordMemberLocation();
  const recordRef = useRef(record.mutateAsync);
  recordRef.current = record.mutateAsync;

  useEffect(() => {
    if (!active || !membership?.id) return;
    if (typeof navigator === "undefined" || !navigator.geolocation) return;

    let cancelled = false;
    let pending = false;

    const ping = async () => {
      if (cancelled || pending || document.visibilityState !== "visible") return;
      pending = true;
      try {
        const pos = await getCurrentPosition();
        if (cancelled) return;
        await recordRef.current({
          latitude: pos.latitude,
          longitude: pos.longitude,
          accuracy: pos.accuracy,
        });
      } catch {
        // Permission denied or transient GPS error — skip silently
      } finally {
        pending = false;
      }
    };

    void ping();
    const timer = setInterval(() => void ping(), 90_000);

    const onVisible = () => {
      if (document.visibilityState === "visible") void ping();
    };
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      cancelled = true;
      if (timer) clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [active, membership?.id]);
}

export function usePlatformGeomap(activeWithinMinutes = 15) {
  return useQuery({
    queryKey: ["platform-geomap", activeWithinMinutes],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("platform_geomap_snapshot", {
        p_active_within_minutes: activeWithinMinutes,
      });
      if (error) throw error;
      return data as GeomapSnapshot;
    },
    refetchInterval: 30_000,
  });
}

export function useManagerGeomap(activeWithinMinutes = 15) {
  const { role } = useAuth();
  return useQuery({
    queryKey: ["manager-geomap", activeWithinMinutes],
    enabled: role === "manager",
    queryFn: async () => {
      const { data, error } = await supabase.rpc("manager_geomap_snapshot", {
        p_active_within_minutes: activeWithinMinutes,
      });
      if (error) throw error;
      return data as GeomapSnapshot;
    },
    refetchInterval: 30_000,
  });
}

export function useUpdateEstateGeofence() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: {
      estateId?: string;
      latitude: number;
      longitude: number;
      radiusM: number;
      asManager?: boolean;
    }) => {
      if (input.asManager) {
        const { error } = await supabase.rpc("manager_update_estate_geofence", {
          p_latitude: input.latitude,
          p_longitude: input.longitude,
          p_radius_m: input.radiusM,
        });
        if (error) throw error;
      } else {
        if (!input.estateId) throw new Error("estateId required");
        const { error } = await supabase.rpc("platform_update_estate_geofence", {
          p_estate_id: input.estateId,
          p_latitude: input.latitude,
          p_longitude: input.longitude,
          p_radius_m: input.radiusM,
        });
        if (error) throw error;
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["platform-geomap"] });
      qc.invalidateQueries({ queryKey: ["manager-geomap"] });
      qc.invalidateQueries({ queryKey: ["platform", "estates"] });
    },
  });
}
