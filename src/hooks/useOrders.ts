import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

export function useOrders() {
  const { membership } = useAuth();
  const memberId = membership?.id;

  return useQuery({
    queryKey: ["orders", memberId ?? ""],
    enabled: Boolean(memberId),
    queryFn: async () => {
      const { data, error } = await supabase
        .from("orders")
        .select("*")
        .eq("member_id", memberId!)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []).map((o) => ({ ...o, total: Number(o.total) }));
    },
  });
}
