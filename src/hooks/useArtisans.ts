import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase/client";
import { queryKeys } from "@/lib/query-keys";
import { useAuth } from "@/contexts/AuthContext";

export function useArtisans() {
  const { membership } = useAuth();
  const estateId = membership?.estate_id;

  return useQuery({
    queryKey: queryKeys.artisans(estateId ?? ""),
    enabled: Boolean(estateId),
    queryFn: async () => {
      const { data, error } = await supabase
        .from("artisans")
        .select("*")
        .or(`estate_id.eq.${estateId},estate_id.is.null`)
        .order("name");
      if (error) throw error;
      return (data ?? []).map((a) => ({
        ...a,
        rating: Number(a.rating),
        rate_from: Number(a.rate_from),
      }));
    },
  });
}

export function useBookings() {
  const { membership } = useAuth();
  const memberId = membership?.id;

  return useQuery({
    queryKey: queryKeys.bookings(memberId ?? ""),
    enabled: Boolean(memberId),
    queryFn: async () => {
      const { data, error } = await supabase
        .from("artisan_bookings")
        .select("*, artisans(name, category)")
        .eq("member_id", memberId!)
        .order("created_at", { ascending: false });
      if (error) throw error;

      return (data ?? []).map((b) => {
        const artisan = b.artisans as { name: string; category: string } | null;
        return {
          id: b.id,
          artisanId: b.artisan_id,
          artisanName: artisan?.name ?? "Artisan",
          category: artisan?.category ?? "",
          description: b.description ?? "",
          scheduledFor: b.scheduled_for,
          status: b.status,
          createdAt: new Date(b.created_at).getTime(),
        };
      });
    },
  });
}

export function useCreateBooking() {
  const qc = useQueryClient();
  const { membership } = useAuth();

  return useMutation({
    mutationFn: async (input: {
      artisanId: string;
      description: string;
      scheduledFor: string;
    }) => {
      if (!membership) throw new Error("No membership");
      const { error } = await supabase.from("artisan_bookings").insert({
        estate_id: membership.estate_id,
        member_id: membership.id,
        artisan_id: input.artisanId,
        description: input.description,
        scheduled_for: new Date(input.scheduledFor).toISOString(),
        status: "pending",
      });
      if (error) throw error;
    },
    onSuccess: () => {
      if (membership) qc.invalidateQueries({ queryKey: queryKeys.bookings(membership.id) });
    },
  });
}
