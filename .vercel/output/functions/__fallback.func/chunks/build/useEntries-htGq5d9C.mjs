import { S as reactExports } from "./server-73-WOzMN.mjs";
import { u as useAuth, i as useQueryClient, f as useQuery, d as supabase, q as queryKeys } from "./router-Cl2LaYqZ.mjs";
function useEntries(limit) {
  const { membership } = useAuth();
  const estateId = membership?.estate_id;
  const qc = useQueryClient();
  const query = useQuery({
    queryKey: queryKeys.entries(estateId ?? ""),
    enabled: Boolean(estateId),
    queryFn: async () => {
      let q = supabase.from("entry_logs").select("*").eq("estate_id", estateId).order("at", { ascending: false });
      if (limit) q = q.limit(limit);
      const { data, error } = await q;
      if (error) throw error;
      return data.map((e) => ({
        ...e,
        at: new Date(e.at).getTime(),
        unit: e.unit_label ?? "—"
      }));
    }
  });
  reactExports.useEffect(() => {
    if (!estateId) return;
    const channel = supabase.channel(`entries:${estateId}`).on(
      "postgres_changes",
      { event: "INSERT", schema: "public", table: "entry_logs", filter: `estate_id=eq.${estateId}` },
      () => {
        qc.invalidateQueries({ queryKey: queryKeys.entries(estateId) });
        qc.invalidateQueries({ queryKey: queryKeys.visitors(estateId) });
      }
    ).subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [estateId, qc]);
  return query;
}
export {
  useEntries as u
};
