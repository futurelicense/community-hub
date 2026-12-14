import {
  fetchMyProfile,
  fetchUsableMembership,
  fetchUsableRole,
  isUsableMembership,
} from "@/lib/membership";
import { claimEstateInvitations } from "@/lib/claim-estate-invitations";
import { mapEstate, mapMembership } from "@/lib/supabase/mappers";
import { isRedirect, redirect } from "@tanstack/react-router";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import { getSupabase } from "@/lib/supabase/isomorphic";
import { membershipHome, resolveAppHome } from "@/contexts/AuthContext";
import type {
  Database,
  Estate,
  EstateMember,
  MemberRole,
  Profile,
} from "@/lib/supabase/database.types";
import { isModuleEnabled, parseEstateModules, type EstateModules } from "@/lib/estate-modules";
import type { SupabaseClient } from "@supabase/supabase-js";

/** Cookie-auth app routes: run guards on the client where the session is reliable. */
export const appRouteOptions = {
  ssr: false,
} as const;

function throwIfRedirect(error: unknown) {
  if (isRedirect(error)) throw error;
}

function guardFailed(error: unknown, context: string): never {
  if (isRedirect(error)) throw error;
  console.error(`[MyVila] ${context}:`, error);
  throw redirect({ to: "/login" });
}

function membershipQueryFailed(error: { message?: string }) {
  console.error("[MyVila] membership query failed:", error.message);
  throw redirect({ to: "/login" });
}

async function hydrateMemberEstate(
  supabase: SupabaseClient<Database>,
  member: EstateMember & { estates?: Estate | null },
) {
  if (member.estates) return member;
  const { data: estate, error } = await supabase
    .from("estates")
    .select("*")
    .eq("id", member.estate_id)
    .maybeSingle();
  if (error) {
    console.warn("[MyVila] estate hydrate failed:", error.message);
    return member;
  }
  return estate ? { ...member, estates: mapEstate(estate) } : member;
}

async function getMemberEstateModules(
  supabase: SupabaseClient<Database>,
  member: EstateMember & { estates?: Estate | null },
): Promise<EstateModules> {
  if (member.estates) return parseEstateModules(member.estates.modules);
  const { data: estate, error } = await supabase
    .from("estates")
    .select("*")
    .eq("id", member.estate_id)
    .maybeSingle();
  if (error) {
    console.warn("[MyVila] estate modules load failed:", error.message);
    return parseEstateModules(undefined);
  }
  return parseEstateModules(estate?.modules);
}

export async function fetchProfileForUser(userId: string): Promise<Profile | null> {
  try {
    const supabase = await getSupabase();
    return await fetchMyProfile(supabase, userId).catch((error: Error) => {
      console.warn("[MyVila] profile fetch failed:", error.message);
      return null;
    });
  } catch (error) {
    throwIfRedirect(error);
    console.warn("[MyVila] profile fetch error:", error);
    return null;
  }
}

export async function requireAuth() {
  if (!isSupabaseConfigured) {
    throw redirect({ to: "/login" });
  }

  try {
    const supabase = await getSupabase();
    // On the server, verify the token with Supabase. In the browser the stored session is
    // enough for routing (every data request is still checked by the database), which saves
    // an auth round trip on every page change.
    if (typeof window === "undefined") {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();
      if (userError || !user) throw redirect({ to: "/login" });
    }

    let {
      data: { session },
    } = await supabase.auth.getSession();
    if (!session) {
      const { data: refreshed } = await supabase.auth.refreshSession();
      session = refreshed.session;
    }
    if (!session) {
      throw redirect({ to: "/login" });
    }
    return session;
  } catch (error) {
    guardFailed(error, "requireAuth");
  }
}

function isMissingRpc(error: { code?: string; message?: string }) {
  return error.code === "42883" || error.message?.includes("does not exist");
}

async function assertResidentServiceActive(memberId: string) {
  try {
    const supabase = await getSupabase();
    const { data, error } = await supabase.rpc("is_member_service_suspended", {
      p_member_id: memberId,
    });
    if (error) {
      if (isMissingRpc(error)) return;
      console.warn("[MyVila] service suspension check failed:", error.message);
      return;
    }
    if (data) throw redirect({ to: "/app/service-suspended" });
  } catch (error) {
    throwIfRedirect(error);
    console.warn("[MyVila] service suspension check error:", error);
  }
}

export type LockedMembershipReason = "estate" | "pending" | "member";

/**
 * Why a user with no usable membership is locked out: their estate was suspended or archived
 * ("estate"), it is still awaiting approval ("pending"), or their own access was suspended
 * ("member"). Null otherwise.
 */
export async function getLockedMembershipReason(
  supabase: SupabaseClient<Database>,
  userId: string,
): Promise<LockedMembershipReason | null> {
  const [memberships, suspendedMember] = await Promise.all([
    supabase
      .from("estate_members")
      .select("role, estates!inner(status)")
      .eq("user_id", userId)
      .eq("status", "active")
      .limit(20),
    supabase
      .from("estate_members")
      .select("id")
      .eq("user_id", userId)
      .eq("status", "suspended")
      .limit(1),
  ]);
  if (memberships.error || suspendedMember.error) {
    console.warn(
      "[MyVila] locked-membership check failed:",
      (memberships.error ?? suspendedMember.error)?.message,
    );
    return null;
  }
  const rows = memberships.data ?? [];
  if (rows.some((m) => isUsableMembership(m.role, m.estates?.status))) return null;
  if (rows.some((m) => m.estates?.status === "pending")) return "pending";
  if (rows.length > 0) return "estate";
  if ((suspendedMember.data ?? []).length > 0) return "member";
  return null;
}

/** Returns null for platform admins (no estate membership required). */
async function fetchActiveMembership(options?: {
  allowSuspended?: boolean;
}): Promise<(EstateMember & { estates?: Estate | null }) | null> {
  const session = await requireAuth();
  const supabase = await getSupabase();
  const profile = await fetchProfileForUser(session.user.id);
  if (profile?.is_platform_admin) return null;
  await claimEstateInvitations(supabase);

  let data: Awaited<ReturnType<typeof fetchUsableMembership>> = null;
  try {
    data = await fetchUsableMembership(supabase, session.user.id);
  } catch (error) {
    membershipQueryFailed(error as { message?: string });
  }
  if (!data) {
    if (await getLockedMembershipReason(supabase, session.user.id)) {
      throw redirect({ to: "/app/estate-unavailable" });
    }
    throw redirect({ to: "/onboarding/resident" });
  }
  if (!options?.allowSuspended && data.role === "resident") {
    await assertResidentServiceActive(data.id);
  }
  return hydrateMemberEstate(supabase, mapMembership(data));
}

export async function requireMembership(options?: { allowSuspended?: boolean }): Promise<void> {
  try {
    await fetchActiveMembership(options);
  } catch (error) {
    guardFailed(error, "requireMembership");
  }
}

export async function requirePlatformAdmin() {
  try {
    const session = await requireAuth();
    const supabase = await getSupabase();
    const profile = await fetchProfileForUser(session.user.id);
    if (!profile?.is_platform_admin) {
      const role = await fetchUsableRole(supabase, session.user.id);
      if (role) throw redirect({ to: membershipHome(role) });
      throw redirect({ to: "/app" });
    }
    return { session, profile };
  } catch (error) {
    guardFailed(error, "requirePlatformAdmin");
  }
}

export async function requireRole(...roles: MemberRole[]): Promise<void> {
  try {
    const member = await fetchActiveMembership();
    if (!member) throw redirect({ to: "/app/admin" });
    if (!roles.includes(member.role)) {
      throw redirect({ to: membershipHome(member.role) });
    }
  } catch (error) {
    guardFailed(error, "requireRole");
  }
}

/** Redirect home if a feature module is disabled for this estate. */
export async function requireEstateModule(module: keyof EstateModules): Promise<void> {
  try {
    const member = await fetchActiveMembership();
    if (!member) throw redirect({ to: "/app/admin" });
    const supabase = await getSupabase();
    const modules = await getMemberEstateModules(supabase, member);
    if (!isModuleEnabled(modules, module)) {
      throw redirect({ to: membershipHome(member.role) });
    }
  } catch (error) {
    guardFailed(error, `requireEstateModule(${module})`);
  }
}

/** Require governance module enabled for current estate. */
export async function requireGovernanceModule(): Promise<void> {
  return requireEstateModule("governance");
}

/** Residents with expired service may only use wallet until they pay. */
export async function requireActiveService(): Promise<void> {
  return requireRole("resident");
}

export async function requireServiceSuspendedPage(): Promise<void> {
  try {
    const member = await fetchActiveMembership({ allowSuspended: true });
    if (!member || member.role !== "resident") throw redirect({ to: "/app/resident" });
    const supabase = await getSupabase();
    const { data, error } = await supabase.rpc("is_member_service_suspended", {
      p_member_id: member.id,
    });
    if (error) {
      if (isMissingRpc(error)) throw redirect({ to: "/app/resident" });
      console.warn("[MyVila] suspension page check failed:", error.message);
      throw redirect({ to: "/app/resident" });
    }
    if (!data) throw redirect({ to: "/app/resident" });
  } catch (error) {
    guardFailed(error, "requireServiceSuspendedPage");
  }
}

export async function redirectIfAuthenticated(next?: string) {
  if (!isSupabaseConfigured) return;
  try {
    const supabase = await getSupabase();
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();
    if (error || !user) return;

    await claimEstateInvitations(supabase);
    const profile = await fetchProfileForUser(user.id);
    const role = await fetchUsableRole(supabase, user.id);

    if (next) throw redirect({ href: next });
    throw redirect({ to: resolveAppHome(profile, role) });
  } catch (error) {
    throwIfRedirect(error);
    console.warn("[MyVila] redirectIfAuthenticated:", error);
  }
}

/**
 * Join page guard: signed-out visitors go to sign-up and come back to this exact link;
 * people who already belong to an active estate go to their home screen.
 */
export async function requireJoinableAccount(returnTo: string) {
  if (!isSupabaseConfigured) throw redirect({ to: "/login" });
  try {
    const supabase = await getSupabase();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      throw redirect({ to: "/login", search: { mode: "signup", redirect: returnTo } });
    }
    await claimEstateInvitations(supabase);
    const [profile, member] = await Promise.all([
      fetchProfileForUser(user.id),
      fetchUsableMembership(supabase, user.id).catch(() => null),
    ]);
    // Already in an estate: the page explains this instead of silently redirecting, which
    // confused managers testing a resident join link with their own account.
    const existing = member
      ? {
          role: member.role,
          estateName: member.estates?.name ?? "your estate",
          home: resolveAppHome(profile, member.role),
        }
      : null;
    return { profile, existing };
  } catch (error) {
    throwIfRedirect(error);
    console.warn("[MyVila] requireJoinableAccount:", error);
    return { profile: null, existing: null };
  }
}
