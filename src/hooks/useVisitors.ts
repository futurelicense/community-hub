import type { Rider } from "@/hooks/useRiders";
import { uniqueChannelName } from "@/lib/realtime";
import { useEffect } from "react";
import { useMutation, useInfiniteQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase/client";
import { queryKeys } from "@/lib/query-keys";
import type { Visitor } from "@/lib/supabase/database.types";
import { useAuth } from "@/contexts/AuthContext";

export function useVisitors() {
  const { membership } = useAuth();
  const estateId = membership?.estate_id;
  const memberId = membership?.id;

  const query = useInfiniteQuery({
    queryKey: [...queryKeys.visitors(estateId ?? ""), memberId, membership?.role],
    enabled: Boolean(estateId && memberId),
    initialPageParam: 0,
    queryFn: async ({ pageParam }) => {
      let request = supabase
        .from("visitors")
        .select("*")
        .eq("estate_id", estateId!)
        .order("created_at", { ascending: false })
        .order("id", { ascending: false })
        .range(pageParam * 50, pageParam * 50 + 49);
      if (membership?.role === "resident") request = request.eq("host_member_id", memberId!);
      const { data, error } = await request;
      if (error) throw error;
      const hostIds = [...new Set((data ?? []).map((v) => v.host_member_id))];
      const unitByHost: Record<string, string> = {};
      if (hostIds.length > 0) {
        const { data: hosts, error: hostError } = await supabase
          .from("estate_members")
          .select("id, unit_label")
          .in("id", hostIds);
        if (hostError) throw hostError;
        for (const h of hosts ?? []) unitByHost[h.id] = h.unit_label ?? "—";
      }
      return (data ?? []).map((v) => ({
        ...v,
        host_unit: unitByHost[v.host_member_id] ?? "—",
        createdAt: new Date(v.created_at).getTime(),
      }));
    },
    getNextPageParam: (lastPage, pages) => (lastPage.length === 50 ? pages.length : undefined),
  });
  const qc = useQueryClient();
  // Residents see their guest's arrival and exit live; staff refresh via the gate log feed.
  useEffect(() => {
    if (!estateId || !memberId || membership?.role !== "resident") return;
    const channel = supabase
      .channel(uniqueChannelName(`visitors:${memberId}`))
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "visitors",
          filter: `host_member_id=eq.${memberId}`,
        },
        () => qc.invalidateQueries({ queryKey: queryKeys.visitors(estateId) }),
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [estateId, memberId, membership?.role, qc]);

  return { ...query, data: query.data?.pages.flat() };
}

export function useCreateVisitor() {
  const qc = useQueryClient();
  const { membership } = useAuth();

  return useMutation({
    mutationFn: async (input: {
      name: string;
      phone: string;
      vehicle?: string;
      validFrom: string;
      validTo: string;
    }) => {
      if (!membership) throw new Error("No membership");

      // Codes, validity limits and service checks are enforced by the database.
      const { data, error } = await supabase.rpc("create_visitor_pass", {
        p_name: input.name,
        p_phone: input.phone,
        p_vehicle: input.vehicle || null,
        p_valid_from: new Date(input.validFrom).toISOString(),
        p_valid_to: new Date(input.validTo).toISOString(),
      });
      if (error) throw error;
      const visitor = data as unknown as Visitor & { exit_code: string };
      return { visitor: visitor as Visitor, code: visitor.code, exitCode: visitor.exit_code };
    },
    onSuccess: () => {
      if (membership) qc.invalidateQueries({ queryKey: queryKeys.visitors(membership.estate_id) });
    },
  });
}

export function useVerifyVisitor() {
  const qc = useQueryClient();
  const { membership } = useAuth();

  return useMutation({
    mutationFn: async (code: string) => {
      // verify_gate_code reads rider stickers itself and passes every other code
      // to verify_visitor_code.
      const { data, error } = await supabase.rpc("verify_gate_code", { p_code: code });
      if (error) throw error;
      return data as {
        status: string;
        message: string;
        visitor?: { name: string; host_unit?: string };
        rider?: Rider;
        call_in_enabled?: boolean;
      };
    },
    onSuccess: () => {
      if (membership) {
        qc.invalidateQueries({ queryKey: queryKeys.visitors(membership.estate_id) });
        qc.invalidateQueries({ queryKey: queryKeys.entries(membership.estate_id) });
        qc.invalidateQueries({ queryKey: ["riders"] });
      }
    },
  });
}
