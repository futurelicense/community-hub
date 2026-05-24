import { u as useAuth, f as useQuery, d as supabase, q as queryKeys, i as useQueryClient } from "./router-Cl2LaYqZ.mjs";
import { u as useMutation } from "./useMutation-C5bwjhcQ.mjs";
import { g as genCode } from "./format-CahzpFx_.mjs";
function useVisitors() {
  const { membership } = useAuth();
  const estateId = membership?.estate_id;
  membership?.id;
  return useQuery({
    queryKey: queryKeys.visitors(estateId ?? ""),
    enabled: Boolean(estateId),
    queryFn: async () => {
      const { data, error } = await supabase.from("visitors").select("*").eq("estate_id", estateId).order("created_at", { ascending: false });
      if (error) throw error;
      const hostIds = [...new Set((data ?? []).map((v) => v.host_member_id))];
      const unitByHost = {};
      if (hostIds.length > 0) {
        const { data: hosts } = await supabase.from("estate_members").select("id, unit_label").in("id", hostIds);
        for (const h of hosts ?? []) {
          unitByHost[h.id] = h.unit_label ?? "—";
        }
      }
      return (data ?? []).map((v) => ({
        ...v,
        host_unit: unitByHost[v.host_member_id] ?? "—",
        createdAt: new Date(v.created_at).getTime()
      }));
    }
  });
}
function useCreateVisitor() {
  const qc = useQueryClient();
  const { membership } = useAuth();
  return useMutation({
    mutationFn: async (input) => {
      if (!membership) throw new Error("No membership");
      let code = genCode(6);
      for (let attempt = 0; attempt < 5; attempt++) {
        const { data, error } = await supabase.from("visitors").insert({
          estate_id: membership.estate_id,
          host_member_id: membership.id,
          name: input.name,
          phone: input.phone,
          vehicle: input.vehicle || null,
          code,
          valid_from: new Date(input.validFrom).toISOString(),
          valid_to: new Date(input.validTo).toISOString(),
          status: "pending"
        }).select().single();
        if (!error) return { visitor: data, code };
        if (error.code !== "23505") throw error;
        code = genCode(6);
      }
      throw new Error("Could not generate unique visitor code");
    },
    onSuccess: () => {
      if (membership) qc.invalidateQueries({ queryKey: queryKeys.visitors(membership.estate_id) });
    }
  });
}
function useVerifyVisitor() {
  const qc = useQueryClient();
  const { membership } = useAuth();
  return useMutation({
    mutationFn: async (code) => {
      const { data, error } = await supabase.rpc("verify_visitor_code", { p_code: code });
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      if (membership) {
        qc.invalidateQueries({ queryKey: queryKeys.visitors(membership.estate_id) });
        qc.invalidateQueries({ queryKey: queryKeys.entries(membership.estate_id) });
      }
    }
  });
}
export {
  useVerifyVisitor as a,
  useVisitors as b,
  useCreateVisitor as u
};
