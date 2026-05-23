import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

export type EstateMemberOption = {
  id: string;
  unit_label: string | null;
  role: string;
  full_name: string | null;
};

export function useEstateMembers(excludeSelf = true) {
  const { membership } = useAuth();
  const estateId = membership?.estate_id;

  return useQuery({
    queryKey: ["estate-members", estateId, excludeSelf],
    enabled: Boolean(estateId),
    queryFn: async () => {
      const { data, error } = await supabase
        .from("estate_members")
        .select("id, unit_label, role, profiles(full_name)")
        .eq("estate_id", estateId!)
        .eq("status", "active")
        .order("unit_label");

      if (error) throw error;

      return (data ?? [])
        .filter((m) => !excludeSelf || m.id !== membership?.id)
        .map((m) => {
          const profile = m.profiles as { full_name: string | null } | null;
          return {
            id: m.id,
            unit_label: m.unit_label,
            role: m.role,
            full_name: profile?.full_name ?? null,
          } satisfies EstateMemberOption;
        });
    },
  });
}
