import { S as reactExports } from "./server-73-WOzMN.mjs";
import { i as useQueryClient, u as useAuth, f as useQuery, d as supabase } from "./router-Cl2LaYqZ.mjs";
import { u as useMutation } from "./useMutation-C5bwjhcQ.mjs";
function useIncidents() {
  const { membership } = useAuth();
  const estateId = membership?.estate_id;
  const qc = useQueryClient();
  const query = useQuery({
    queryKey: ["incidents", estateId ?? ""],
    enabled: Boolean(estateId),
    queryFn: async () => {
      const { data, error } = await supabase.from("security_incidents").select("*").eq("estate_id", estateId).order("created_at", { ascending: false }).limit(50);
      if (error) throw error;
      return data ?? [];
    }
  });
  reactExports.useEffect(() => {
    if (!estateId) return;
    const channel = supabase.channel(`incidents:${estateId}`).on(
      "postgres_changes",
      { event: "*", schema: "public", table: "security_incidents", filter: `estate_id=eq.${estateId}` },
      () => qc.invalidateQueries({ queryKey: ["incidents", estateId] })
    ).subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [estateId, qc]);
  return query;
}
function useReportIncident() {
  const qc = useQueryClient();
  const { membership } = useAuth();
  return useMutation({
    mutationFn: async (input) => {
      const { data, error } = await supabase.rpc("report_security_incident", {
        p_incident_type: input.incidentType,
        p_title: input.title ?? (input.incidentType === "panic" ? "PANIC ALERT" : "Security incident"),
        p_description: input.description ?? null,
        p_location: input.location ?? null
      });
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      if (membership) qc.invalidateQueries({ queryKey: ["incidents", membership.estate_id] });
    }
  });
}
function useAcknowledgeIncident() {
  const qc = useQueryClient();
  const { membership } = useAuth();
  return useMutation({
    mutationFn: async (incidentId) => {
      const { error } = await supabase.rpc("acknowledge_incident", { p_incident_id: incidentId });
      if (error) throw error;
    },
    onSuccess: () => {
      if (membership) qc.invalidateQueries({ queryKey: ["incidents", membership.estate_id] });
    }
  });
}
export {
  useIncidents as a,
  useReportIncident as b,
  useAcknowledgeIncident as u
};
