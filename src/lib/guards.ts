import { redirect } from "@tanstack/react-router";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import { getSupabase } from "@/lib/supabase/isomorphic";
import { membershipHome, resolveAppHome } from "@/contexts/AuthContext";
import type { Estate, MemberRole, Profile } from "@/lib/supabase/database.types";
import { isModuleEnabled, parseEstateModules, type EstateModules } from "@/lib/estate-modules";

export async function fetchProfileForUser(userId: string): Promise<Profile | null> {
  const supabase = await getSupabase();
  const { data, error } = await supabase.from("profiles").select("*").eq("id", userId).maybeSingle();
  if (error) throw error;
  return data;
}

export async function requireAuth() {
  if (!isSupabaseConfigured) {
    throw redirect({ to: "/login" });
  }
  const supabase = await getSupabase();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();
  if (error || !user) throw redirect({ to: "/login" });

  const {
    data: { session },
  } = await supabase.auth.getSession();
  if (!session) throw redirect({ to: "/login" });
  return session;
}

function isMissingRpc(error: { code?: string; message?: string }) {
  return error.code === "42883" || error.message?.includes("does not exist");
}

async function assertResidentServiceActive(memberId: string) {
  const supabase = await getSupabase();
  const { data, error } = await supabase.rpc("is_member_service_suspended", {
    p_member_id: memberId,
  });
  // Migration not applied yet — don't block the whole app
  if (error) {
    if (isMissingRpc(error)) return;
    console.warn("[MyVila] service suspension check failed:", error.message);
    return;
  }
  if (data) throw redirect({ to: "/app/service-suspended" });
}

export async function requireMembership(options?: { allowSuspended?: boolean }) {
  const session = await requireAuth();
  const supabase = await getSupabase();
  const profile = await fetchProfileForUser(session.user.id);
  if (profile?.is_platform_admin) return null;

  const { data, error } = await supabase
    .from("estate_members")
    .select("*, estates(*)")
    .eq("user_id", session.user.id)
    .eq("status", "active")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) throw error;
  if (!data) throw redirect({ to: "/onboarding/resident" });
  if (!options?.allowSuspended && data.role === "resident") {
    await assertResidentServiceActive(data.id);
  }
  return data;
}

export async function requirePlatformAdmin() {
  const session = await requireAuth();
  const supabase = await getSupabase();
  const profile = await fetchProfileForUser(session.user.id);
  if (!profile?.is_platform_admin) {
    const { data } = await supabase
      .from("estate_members")
      .select("role")
      .eq("user_id", session.user.id)
      .eq("status", "active")
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (data?.role) throw redirect({ to: membershipHome(data.role) });
    throw redirect({ to: "/app" });
  }
  return { session, profile };
}

export async function requireRole(...roles: MemberRole[]) {
  const member = await requireMembership();
  if (!member) throw redirect({ to: "/app/admin" });
  if (!roles.includes(member.role)) {
    throw redirect({ to: membershipHome(member.role) });
  }
  return member;
}

/** Redirect home if shop or artisans is disabled for this estate. */
export async function requireEstateModule(module: keyof EstateModules) {
  const member = await requireMembership();
  if (!member) throw redirect({ to: "/app/admin" });
  const estate = member.estates as Estate;
  const modules = parseEstateModules(estate.modules);
  if (!isModuleEnabled(modules, module)) {
    throw redirect({ to: membershipHome(member.role) });
  }
  return member;
}

/** Require governance module enabled for current estate. */
export async function requireGovernanceModule() {
  return requireEstateModule("governance");
}

/** Residents with expired service may only use wallet until they pay. */
export async function requireActiveService() {
  return requireRole("resident");
}

export async function requireServiceSuspendedPage() {
  const member = await requireMembership({ allowSuspended: true });
  if (!member || member.role !== "resident") throw redirect({ to: "/app/resident" });
  const supabase = await getSupabase();
  const { data, error } = await supabase.rpc("is_member_service_suspended", {
    p_member_id: member.id,
  });
  if (error) {
    if (isMissingRpc(error)) throw redirect({ to: "/app/resident" });
    throw error;
  }
  if (!data) throw redirect({ to: "/app/resident" });
  return member;
}

export async function redirectIfAuthenticated() {
  if (!isSupabaseConfigured) return;
  const supabase = await getSupabase();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();
  if (error || !user) return;

  const profile = await fetchProfileForUser(user.id);
  const { data } = await supabase
    .from("estate_members")
    .select("role")
    .eq("user_id", user.id)
    .eq("status", "active")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  throw redirect({ to: resolveAppHome(profile, data?.role ?? null) });
}
