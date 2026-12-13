import { useInfiniteQuery } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

export type PlatformOrder = {
  id: string;
  estate_id: string;
  member_id: string;
  status: string;
  total: number;
  created_at: string;
  source: string;
  external_order_id: string | null;
  label: string | null;
  metadata: Record<string, unknown>;
};

export function useOrders() {
  const { membership } = useAuth();
  const memberId = membership?.id;

  const query = useInfiniteQuery({
    queryKey: ["orders", memberId ?? ""],
    enabled: Boolean(memberId),
    initialPageParam: 0,
    queryFn: async ({ pageParam }) => {
      const { data, error } = await supabase
        .from("orders")
        .select("*")
        .eq("member_id", memberId!)
        .order("created_at", { ascending: false })
        .order("id", { ascending: false })
        .range(pageParam * 50, pageParam * 50 + 49);
      if (error) throw error;
      return (data ?? []).map((o) => ({
        ...o,
        total: Number(o.total),
        source: (o as { source?: string }).source ?? "marketplace",
        external_order_id: (o as { external_order_id?: string | null }).external_order_id ?? null,
        label: (o as { label?: string | null }).label ?? null,
        metadata: ((o as { metadata?: Record<string, unknown> }).metadata ?? {}) as Record<
          string,
          unknown
        >,
      })) as PlatformOrder[];
    },
    getNextPageParam: (lastPage, pages) => (lastPage.length === 50 ? pages.length : undefined),
  });
  return { ...query, data: query.data?.pages.flat() };
}
