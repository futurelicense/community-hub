import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase/client";
import { queryKeys } from "@/lib/query-keys";
import { useAuth } from "@/contexts/AuthContext";

import type { ArtisanVerticalId } from "@/lib/artisan-verticals";
import type { Artisan } from "@/lib/supabase/database.types";

function inferArtisanVertical(category: string, vertical?: string | null): ArtisanVerticalId | null {
  if (vertical === "fix") return null;
  if (vertical === "med" || vertical === "glow" || vertical === "wash") {
    return vertical;
  }
  const c = category.toLowerCase();
  if (/nurs|physio|pharm|elder|first aid/.test(c)) return "med";
  if (/hair|makeup|spa|nail|skin|beauty|glam/.test(c)) return "glow";
  if (/laundry|wash|iron|clean|car wash|dry|fold/.test(c)) return "wash";
  if (/plumb|electr|ac repair|carpent|paint|locksmith/.test(c)) return null;
  return null;
}

function mapArtisanRow(a: Artisan & { vertical?: string | null }) {
  const vertical = inferArtisanVertical(a.category, a.vertical);
  if (!vertical) return null;
  return {
    ...a,
    rating: Number(a.rating),
    rate_from: Number(a.rate_from),
    vertical,
  };
}

export function useArtisans(vertical: ArtisanVerticalId = "med") {
  const { membership } = useAuth();
  const estateId = membership?.estate_id;

  return useQuery({
    queryKey: [...queryKeys.artisans(estateId ?? ""), vertical],
    enabled: Boolean(estateId),
    queryFn: async () => {
      const withVertical = await supabase
        .from("artisans")
        .select("*")
        .or(`estate_id.eq.${estateId},estate_id.is.null`)
        .eq("vertical", vertical)
        .order("name");

      if (!withVertical.error) {
        return (withVertical.data ?? [])
          .map((a) => mapArtisanRow(a as Artisan & { vertical?: string }))
          .filter((a): a is NonNullable<typeof a> => a != null);
      }

      const { data, error } = await supabase
        .from("artisans")
        .select("*")
        .or(`estate_id.eq.${estateId},estate_id.is.null`)
        .order("name");
      if (error) throw error;
      return (data ?? [])
        .map((a) => mapArtisanRow(a as Artisan & { vertical?: string }))
        .filter((a): a is NonNullable<typeof a> => a != null && a.vertical === vertical);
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
      let result = await supabase
        .from("artisan_bookings")
        .select("*, artisans(name, category, vertical)")
        .eq("member_id", memberId!)
        .order("created_at", { ascending: false });

      if (result.error) {
        result = await supabase
          .from("artisan_bookings")
          .select("*, artisans(name, category)")
          .eq("member_id", memberId!)
          .order("created_at", { ascending: false });
      }
      if (result.error) throw result.error;
      const data = result.data;

      return (data ?? []).map((b) => {
        const artisan = b.artisans as { name: string; category: string; vertical?: string } | null;
        return {
          id: b.id,
          artisanId: b.artisan_id,
          artisanName: artisan?.name ?? "Artisan",
          category: artisan?.category ?? "",
          vertical: inferArtisanVertical(artisan?.category ?? "", artisan?.vertical),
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
