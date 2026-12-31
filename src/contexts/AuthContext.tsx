import { storedPushToken } from "@/lib/native-app";
import { fetchMyProfile, fetchUsableMembership } from "@/lib/membership";
import { clearSessionCache } from "@/lib/session-cache";
import { claimEstateInvitations } from "@/lib/claim-estate-invitations";
import { mapMembership } from "@/lib/supabase/mappers";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { Session, User } from "@supabase/supabase-js";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase, isSupabaseConfigured } from "@/lib/supabase/client";
import { queryKeys } from "@/lib/query-keys";
import type { Estate, EstateMember, MemberRole, Profile } from "@/lib/supabase/database.types";
import { PLATFORM_ADMIN_HOME, roleMeta, type AppPersona } from "@/lib/role";

export type Membership = EstateMember & { estates: Estate };

type AuthContextValue = {
  session: Session | null;
  user: User | null;
  profile: Profile | null;
  membership: Membership | null;
  role: MemberRole | null;
  persona: AppPersona | null;
  isPlatformAdmin: boolean;
  estate: Estate | null;
  loading: boolean;
  isConfigured: boolean;
  signIn: (email: string, password: string) => Promise<{ error: string | null }>;
  signUp: (
    email: string,
    password: string,
    fullName: string,
  ) => Promise<{ error: string | null; hasSession: boolean }>;
  signOut: () => Promise<void>;
  refreshMembership: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

async function fetchMembership(userId: string): Promise<Membership | null> {
  await claimEstateInvitations(supabase);
  const data = await fetchUsableMembership(supabase, userId);
  if (!data) return null;
  const member = mapMembership(data);
  return member.estates ? { ...member, estates: member.estates } : null;
}

async function fetchProfile(userId: string): Promise<Profile | null> {
  return fetchMyProfile(supabase, userId);
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [session, setSession] = useState<Session | null>(null);
  const [bootstrapping, setBootstrapping] = useState(true);

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setBootstrapping(false);
      return;
    }

    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setBootstrapping(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, next) => {
      if (event === "SIGNED_IN" || event === "SIGNED_OUT" || event === "USER_UPDATED") {
        clearSessionCache();
      }
      setSession(next);
      queryClient.invalidateQueries({ queryKey: queryKeys.membership });
    });

    return () => subscription.unsubscribe();
  }, [queryClient]);

  const userId = session?.user?.id;

  const { data: profile, isLoading: profileLoading } = useQuery({
    queryKey: ["profile", userId],
    queryFn: () => fetchProfile(userId!),
    enabled: Boolean(userId),
    retry: 1,
  });

  const {
    data: membership,
    isLoading: membershipLoading,
    refetch: refetchMembership,
  } = useQuery({
    queryKey: [...queryKeys.membership, userId],
    queryFn: () => fetchMembership(userId!),
    enabled: Boolean(userId),
  });

  const signIn = useCallback(async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    return { error: error?.message ?? null };
  }, []);

  const signUp = useCallback(async (email: string, password: string, fullName: string) => {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { full_name: fullName } },
    });
    return { error: error?.message ?? null, hasSession: Boolean(data.session) };
  }, []);

  const signOut = useCallback(async () => {
    // Stop this device's security alerts before the session ends.
    const pushToken = storedPushToken();
    if (pushToken) {
      await supabase.rpc("unregister_push_token", { p_token: pushToken }).then(
        () => undefined,
        () => undefined,
      );
    }
    await supabase.auth.signOut({ scope: "local" });
    clearSessionCache();
    queryClient.clear();
    setSession(null);
  }, [queryClient]);

  const refreshMembership = useCallback(async () => {
    clearSessionCache("membership:");
    clearSessionCache("claim");
    await refetchMembership();
  }, [refetchMembership]);

  const isPlatformAdmin = Boolean(profile?.is_platform_admin);
  const persona: AppPersona | null = isPlatformAdmin
    ? "platform_admin"
    : (membership?.role ?? null);

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      user: session?.user ?? null,
      profile: profile ?? null,
      membership: membership ?? null,
      role: membership?.role ?? null,
      persona,
      isPlatformAdmin,
      estate: membership?.estates ?? null,
      loading: bootstrapping || (Boolean(userId) && (profileLoading || membershipLoading)),
      isConfigured: isSupabaseConfigured,
      signIn,
      signUp,
      signOut,
      refreshMembership,
    }),
    [
      session,
      profile,
      membership,
      persona,
      isPlatformAdmin,
      bootstrapping,
      userId,
      profileLoading,
      membershipLoading,
      signIn,
      signUp,
      signOut,
      refreshMembership,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}

/** Role home path from membership (replaces localStorage role). */
export function membershipHome(role: MemberRole | AppPersona) {
  return roleMeta(role).home;
}

/** Post-login destination from profile + optional estate role. */
export function resolveAppHome(profile: Profile | null, memberRole: MemberRole | null) {
  if (profile?.is_platform_admin) return PLATFORM_ADMIN_HOME;
  if (memberRole) return membershipHome(memberRole);
  return "/app";
}
