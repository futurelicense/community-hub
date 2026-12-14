import { uniqueChannelName } from "@/lib/realtime";
import { useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase/client";
import { queryKeys } from "@/lib/query-keys";
import type { EntryLog } from "@/lib/supabase/database.types";
import { useAuth } from "@/contexts/AuthContext";

export function useEntries(limit?: number) {
  const { membership } = useAuth();
  const estateId = membership?.estate_id;
  const qc = useQueryClient();

  const query = useQuery({
    queryKey: [...queryKeys.entries(estateId ?? ""), { limit: limit ?? null }],
    enabled: Boolean(estateId),
    queryFn: async () => {
      let q = supabase
        .from("entry_logs")
        .select("*")
        .eq("estate_id", estateId!)
        .order("at", { ascending: false });

      if (limit) q = q.limit(limit);

      const { data, error } = await q;
      if (error) throw error;

      return (data as EntryLog[]).map((e) => ({
        ...e,
        at: new Date(e.at).getTime(),
        unit: e.unit_label ?? "—",
      }));
    },
  });

  useEffect(() => {
    if (!estateId) return;

    const channel = supabase
      .channel(uniqueChannelName(`entries:${estateId}`))
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "entry_logs",
          filter: `estate_id=eq.${estateId}`,
        },
        () => {
          qc.invalidateQueries({ queryKey: queryKeys.entries(estateId) });
          qc.invalidateQueries({ queryKey: queryKeys.visitors(estateId) });
        },
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [estateId, qc]);

  return query;
}
