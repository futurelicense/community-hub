import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, MemberRole, Profile } from "@/lib/supabase/database.types";
import { cached } from "@/lib/session-cache";

/** Columns members may read on estate_members (household is private), with the estate row. */
export const MEMBER_WITH_ESTATE =
  "id, estate_id, user_id, role, unit_label, status, created_at, service_active_until, estates!inner(*)";

/**
 * Mirrors the database's current_estate_id(): an active estate, or a pending one for its
 * manager (who sets it up before platform approval). Everyone else in a pending estate waits.
 */
export function isUsableMembership(
  role: string | null | undefined,
  estateStatus: string | null | undefined,
) {
  return estateStatus === "active" || (estateStatus === "pending" && role === "manager");
}

type Client = SupabaseClient<Database>;

/** The newest membership the user can use right now, with its estate, or null. */
export function fetchUsableMembership(client: Client, userId: string) {
  return cached(`membership:${userId}`, 10_000, async () => {
    // Let the database choose the membership used by all RPCs and RLS policies.
    const { data: memberId, error: memberError } = await client.rpc("current_member_id");
    if (memberError) throw memberError;
    if (!memberId) return null;
    const { data, error } = await client
      .from("estate_members")
      .select(MEMBER_WITH_ESTATE)
      .eq("id", memberId)
      .eq("user_id", userId)
      .eq("status", "active")
      .maybeSingle();
    if (error) throw error;
    return data && isUsableMembership(data.role, data.estates?.status) ? data : null;
  });
}

/** Just the role of the usable membership, for routing decisions. */
export async function fetchUsableRole(client: Client, userId: string): Promise<MemberRole | null> {
  try {
    return (await fetchUsableMembership(client, userId))?.role ?? null;
  } catch (error) {
    console.warn("[MyVila] membership role lookup failed:", (error as Error).message);
    return null;
  }
}

/** The signed-in user's own profile, including phone (peers cannot read phone numbers). */
export function fetchMyProfile(client: Client, userId: string): Promise<Profile | null> {
  return cached(`profile:${userId}`, 30_000, async () => {
    const { data, error } = await client.rpc("get_my_profile");
    if (error) throw error;
    const profile = (data ?? null) as Profile | null;
    return profile && profile.id === userId ? profile : null;
  });
}
