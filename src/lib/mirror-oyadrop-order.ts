import type { QueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase/client";
import type { Json } from "@/lib/supabase/database.types";

export type OyaDropOrderSource = "oya_buy" | "oya_eat" | "oya_med" | "oya_wash" | "oya_glow";

export type MirrorOyaDropOrderInput = {
  source: OyaDropOrderSource;
  externalOrderId: string;
  total: number;
  label: string;
  status?: string;
  metadata?: Record<string, unknown>;
};

const SOURCE_LABELS: Record<OyaDropOrderSource, string> = {
  oya_buy: "Oya Buy",
  oya_eat: "Oya Eat",
  oya_med: "Oya Med",
  oya_wash: "Oya Wash",
  oya_glow: "Oya Glow",
};

export function getOyaDropSourceLabel(source: string | null | undefined): string {
  if (!source || source === "marketplace") return "Marketplace";
  return SOURCE_LABELS[source as OyaDropOrderSource] ?? source;
}

export async function mirrorOyaDropOrder(
  input: MirrorOyaDropOrderInput,
  ctx: { memberId: string; estateId: string },
  options?: { queryClient?: QueryClient },
): Promise<void> {
  const externalOrderId = input.externalOrderId.trim();
  if (!externalOrderId) return;

  const total = Number.isFinite(input.total) ? Math.max(0, input.total) : 0;
  // The database maps the external status and upserts by (member, source, external id),
  // so later status changes update the same order instead of failing silently.
  const { error } = await supabase.rpc("record_external_order", {
    p_source: input.source,
    p_external_order_id: externalOrderId,
    p_label: input.label.trim() || `${getOyaDropSourceLabel(input.source)} · ${externalOrderId}`,
    p_total: total,
    p_status: input.status ?? null,
    p_metadata: {
      ...(input.metadata ?? {}),
      externalStatus: input.status ?? null,
      mirroredAt: new Date().toISOString(),
    } as Json,
  });
  if (error) {
    console.warn("[mirror-oyadrop-order] save failed", error.message);
  }

  options?.queryClient?.invalidateQueries({ queryKey: ["orders", ctx.memberId] });
}

export function mirrorContextFromMembership(
  membership:
    | {
        id: string;
        estate_id: string;
      }
    | null
    | undefined,
): { memberId: string; estateId: string } | null {
  if (!membership?.id || !membership.estate_id) return null;
  return { memberId: membership.id, estateId: membership.estate_id };
}
