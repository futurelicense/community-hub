import type { QueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase/client";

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

function mapPlatformStatus(externalStatus?: string): string {
  if (!externalStatus) return "placed";
  const normalized = externalStatus.toLowerCase();
  if (["completed", "delivered", "paid"].includes(normalized)) return "completed";
  if (["cancelled", "canceled", "failed"].includes(normalized)) return "cancelled";
  return "placed";
}

export async function mirrorOyaDropOrder(
  input: MirrorOyaDropOrderInput,
  ctx: { memberId: string; estateId: string },
  options?: { queryClient?: QueryClient },
): Promise<void> {
  const externalOrderId = input.externalOrderId.trim();
  if (!externalOrderId) return;

  const total = Number.isFinite(input.total) ? Math.max(0, input.total) : 0;
  const row = {
    estate_id: ctx.estateId,
    member_id: ctx.memberId,
    source: input.source,
    external_order_id: externalOrderId,
    label: input.label.trim() || `${getOyaDropSourceLabel(input.source)} · ${externalOrderId}`,
    total,
    status: mapPlatformStatus(input.status),
    metadata: {
      ...(input.metadata ?? {}),
      externalStatus: input.status ?? null,
      mirroredAt: new Date().toISOString(),
    },
  };

  const { data: existing } = await supabase
    .from("orders")
    .select("id")
    .eq("member_id", ctx.memberId)
    .eq("source", input.source)
    .eq("external_order_id", externalOrderId)
    .maybeSingle();

  if (existing?.id) {
    const { error } = await supabase
      .from("orders")
      .update({
        total: row.total,
        status: row.status,
        label: row.label,
        metadata: row.metadata,
      })
      .eq("id", existing.id);
    if (error) {
      console.warn("[mirror-oyadrop-order] update failed", error.message);
    }
  } else {
    const { error } = await supabase.from("orders").insert(row);
    if (error) {
      console.warn("[mirror-oyadrop-order] insert failed", error.message);
    }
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
