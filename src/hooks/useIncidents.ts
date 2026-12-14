import { uniqueChannelName } from "@/lib/realtime";
import { useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

export type SecurityIncident = {
  id: string;
  estate_id: string;
  reported_by: string;
  incident_type: "incident" | "panic";
  severity: string;
  title: string;
  description: string | null;
  location: string | null;
  latitude: number | null;
  longitude: number | null;
  status: "open" | "acknowledged" | "resolved";
  created_at: string;
};

export function useIncidents() {
  const { membership } = useAuth();
  const estateId = membership?.estate_id;
  const qc = useQueryClient();

  const query = useQuery({
    queryKey: ["incidents", estateId ?? ""],
    enabled: Boolean(estateId),
    queryFn: async () => {
      const { data, error } = await supabase
        .from("security_incidents")
        .select("*")
        .eq("estate_id", estateId!)
        .order("created_at", { ascending: false })
        .limit(50);
      if (error) throw error;
      return (data ?? []) as SecurityIncident[];
    },
  });

  useEffect(() => {
    if (!estateId) return;
    const channel = supabase
      .channel(uniqueChannelName(`incidents:${estateId}`))
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "security_incidents",
          filter: `estate_id=eq.${estateId}`,
        },
        () => qc.invalidateQueries({ queryKey: ["incidents", estateId] }),
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [estateId, qc]);

  return query;
}

export function useReportIncident() {
  const qc = useQueryClient();
  const { membership } = useAuth();

  return useMutation({
    mutationFn: async (input: {
      incidentType: "incident" | "panic";
      title?: string;
      description?: string;
      location?: string;
      latitude?: number;
      longitude?: number;
    }) => {
      const { data, error } = await supabase.rpc("report_security_incident", {
        p_incident_type: input.incidentType,
        p_title:
          input.title ?? (input.incidentType === "panic" ? "PANIC ALERT" : "Security incident"),
        p_description: input.description ?? null,
        p_location: input.location ?? null,
        p_latitude: input.latitude ?? null,
        p_longitude: input.longitude ?? null,
      });
      if (error) throw error;
      return data as string;
    },
    onSuccess: () => {
      if (membership) qc.invalidateQueries({ queryKey: ["incidents", membership.estate_id] });
    },
  });
}

export function useAcknowledgeIncident() {
  const qc = useQueryClient();
  const { membership } = useAuth();

  return useMutation({
    mutationFn: async (incidentId: string) => {
      const { error } = await supabase.rpc("acknowledge_incident", { p_incident_id: incidentId });
      if (error) throw error;
    },
    onSuccess: () => {
      if (membership) qc.invalidateQueries({ queryKey: ["incidents", membership.estate_id] });
    },
  });
}

/** Staff close an incident once it has been dealt with. */
export function useResolveIncident() {
  const qc = useQueryClient();
  const { membership } = useAuth();

  return useMutation({
    mutationFn: async (incidentId: string) => {
      const { error } = await supabase.rpc("resolve_incident", { p_incident_id: incidentId });
      if (error) throw error;
    },
    onSuccess: () => {
      if (membership) qc.invalidateQueries({ queryKey: ["incidents", membership.estate_id] });
      qc.invalidateQueries({ queryKey: ["managerOverview"] });
    },
  });
}
