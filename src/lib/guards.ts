import { redirect } from "@tanstack/react-router";
import { supabase, isSupabaseConfigured } from "@/lib/supabase/client";
import { membershipHome } from "@/contexts/AuthContext";
import type { MemberRole } from "@/lib/supabase/database.types";

export async function requireAuth() {
  if (!isSupabaseConfigured) {
    throw redirect({ to: "/login" });
  }
  const {
    data: { session },
  } = await supabase.auth.getSession();
  if (!session) throw redirect({ to: "/login" });
  return session;
}

export async function requireMembership() {
  const session = await requireAuth();
  const { data, error } = await supabase
    .from("estate_members")
    .select("*, estates(*)")
    .eq("user_id", session.user.id)
    .eq("status", "active")
    .maybeSingle();

  if (error) throw error;
  if (!data) throw redirect({ to: "/onboarding/resident" });
  return data;
}

export async function requireRole(...roles: MemberRole[]) {
  const member = await requireMembership();
  if (!roles.includes(member.role)) {
    throw redirect({ to: membershipHome(member.role) });
  }
  return member;
}

export async function redirectIfAuthenticated() {
  if (!isSupabaseConfigured) return;
  const {
    data: { session },
  } = await supabase.auth.getSession();
  if (!session) return;

  const { data } = await supabase
    .from("estate_members")
    .select("role")
    .eq("user_id", session.user.id)
    .eq("status", "active")
    .maybeSingle();

  if (data?.role) throw redirect({ to: membershipHome(data.role) });
  throw redirect({ to: "/onboarding/resident" });
}
