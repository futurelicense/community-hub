import { useMutation, useInfiniteQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase/client";
import { queryKeys } from "@/lib/query-keys";
import type { Visitor } from "@/lib/supabase/database.types";
import { useAuth } from "@/contexts/AuthContext";
import { genCode } from "@/lib/format";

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

      for (let attempt = 0; attempt < 8; attempt++) {
        const entryCode = genCode(6);
        let exitCode = genCode(6);
        while (exitCode === entryCode) exitCode = genCode(6);

        const { data, error } = await supabase
          .from("visitors")
          .insert({
            estate_id: membership.estate_id,
            host_member_id: membership.id,
            name: input.name,
            phone: input.phone,
            vehicle: input.vehicle || null,
            code: entryCode,
            exit_code: exitCode,
            valid_from: new Date(input.validFrom).toISOString(),
            valid_to: new Date(input.validTo).toISOString(),
            status: "pending",
          })
          .select()
          .single();

        if (!error) {
          return { visitor: data as Visitor, code: entryCode, exitCode };
        }
        if (error.code !== "23505") throw error;
      }
      throw new Error("Could not generate unique visitor codes");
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
      const { data, error } = await supabase.rpc("verify_visitor_code", { p_code: code });
      if (error) throw error;
      return data as {
        status: string;
        message: string;
        visitor?: { name: string; host_unit?: string };
      };
    },
    onSuccess: () => {
      if (membership) {
        qc.invalidateQueries({ queryKey: queryKeys.visitors(membership.estate_id) });
        qc.invalidateQueries({ queryKey: queryKeys.entries(membership.estate_id) });
      }
    },
  });
}
