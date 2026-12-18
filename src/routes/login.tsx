import { fetchMyProfile, fetchUsableRole } from "@/lib/membership";
import { claimEstateInvitations } from "@/lib/claim-estate-invitations";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Button, Input, Label } from "@/components/AppShell";
import { useAuth, resolveAppHome } from "@/contexts/AuthContext";
import { supabase } from "@/lib/supabase/client";
import { redirectIfAuthenticated } from "@/lib/guards";
import { loginPageHead } from "@/lib/seo";
import type { Profile } from "@/lib/supabase/database.types";
import { MyVilaLogo } from "@/components/MyVilaBrand";

export const Route = createFileRoute("/login")({
  ssr: true,
  validateSearch: (
    search: Record<string, unknown>,
  ): { email?: string; mode?: "signup"; redirect?: string } => ({
    email: typeof search.email === "string" ? search.email.trim().slice(0, 254) : undefined,
    mode: search.mode === "signup" ? "signup" : undefined,
    redirect: safeRedirect(search.redirect),
  }),
  beforeLoad: ({ search }) => redirectIfAuthenticated(search.redirect),
  head: () => loginPageHead(),
  component: LoginPage,
});

/** Only same-site paths are allowed as a post-login destination. */
function safeRedirect(value: unknown): string | undefined {
  if (typeof value !== "string" || !value.startsWith("/") || value.startsWith("//"))
    return undefined;
  if (value.startsWith("/\\") || value.startsWith("/login")) return undefined;
  return value.slice(0, 500);
}

function LoginPage() {
  const navigate = useNavigate();
  const initial = Route.useSearch();
  const { signIn, signUp, isConfigured } = useAuth();
  const [mode, setMode] = useState<"signin" | "signup">(initial.mode ?? "signin");
  const [email, setEmail] = useState(initial.email ?? "");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [signupDone, setSignupDone] = useState(false);

  // Where to go after signing in: the page they were sent here from (e.g. a join link).
  const goNext = (home: string) =>
    initial.redirect ? navigate({ href: initial.redirect }) : navigate({ to: home });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    if (mode === "signin") {
      const { error: err } = await signIn(email, password);
      // Stay in the "signing in" state until the next page has loaded.
      if (err) {
        setLoading(false);
        setError(err);
        return;
      }
      // AuthProvider's onAuthStateChange will update the session.
      // Resolve destination from the freshly-returned session directly to avoid
      // a second round-trip and any race with the context re-render.
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (session?.user) {
        try {
          await claimEstateInvitations(supabase);
        } catch (error) {
          setLoading(false);
          setError(
            error instanceof Error ? error.message : "Could not load your estate invitation.",
          );
          return;
        }
        const [profile, role] = await Promise.all([
          fetchMyProfile(supabase, session.user.id).catch(() => null),
          fetchUsableRole(supabase, session.user.id),
        ]);
        await goNext(resolveAppHome(profile, role));
      } else {
        await goNext("/app");
      }
    } else {
      const { error: err, hasSession } = await signUp(email, password, fullName);
      if (err) {
        setLoading(false);
        setError(err);
        return;
      }
      // Projects without email confirmation sign the person in straight away.
      if (hasSession) {
        await goNext("/app");
        return;
      }
      setLoading(false);
      setSignupDone(true);
    }
  };

  if (!isConfigured) {
    return (
      <div className="myvila-landing flex min-h-screen items-center justify-center p-4 mv-wave-bg">
        <div className="max-w-md w-full rounded-2xl mv-glass p-6 sm:p-8">
          <h1 className="text-2xl font-bold text-white">Supabase not configured</h1>
          <p className="mt-2 text-sm text-[var(--mv-muted)]">
            Copy <code className="mv-text-gold">.env.example</code> to{" "}
            <code className="mv-text-gold">.env</code> and set{" "}
            <code className="mv-text-gold">VITE_SUPABASE_URL</code> and{" "}
            <code className="mv-text-gold">VITE_SUPABASE_ANON_KEY</code>. Then run{" "}
            <code className="mv-text-gold">supabase db push</code>.
          </p>
          <Link to="/" className="mt-6 inline-block text-sm mv-text-gold hover:underline">
            ← Back home
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="myvila-landing relative flex min-h-screen items-center justify-center p-4 mv-wave-bg">
      <div className="relative w-full max-w-md">
        <Link to="/" className="mb-8 flex justify-center">
          <MyVilaLogo className="h-14 w-auto object-contain sm:h-16" />
        </Link>

        <div className="rounded-2xl mv-glass p-6 sm:p-8">
          {signupDone ? (
            <div className="text-center">
              <h1 className="text-2xl font-bold text-white">Check your email</h1>
              <p className="mt-2 text-sm text-[var(--mv-muted)]">
                Confirm your account, then sign in to continue onboarding.
              </p>
              <Button
                className="mt-6 w-full rounded-full mv-bg-gold-gradient font-semibold text-black hover:brightness-110"
                onClick={() => {
                  setSignupDone(false);
                  setMode("signin");
                }}
              >
                Back to sign in
              </Button>
            </div>
          ) : (
            <>
              <h1 className="text-2xl font-bold text-white">
                {mode === "signin" ? "Sign in" : "Create account"}
              </h1>
              <p className="mt-1 text-sm text-[var(--mv-muted)]">
                {mode === "signin"
                  ? "Access your estate workspace on MyVila."
                  : "Join MyVila for your gated community."}
              </p>

              <form onSubmit={submit} className="mt-6 grid gap-4">
                {mode === "signup" && (
                  <div>
                    <Label className="text-[var(--mv-muted)]">Full name</Label>
                    <Input
                      className="mt-1.5 border-white/15 bg-black/40 text-white placeholder:text-white/40"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      required
                    />
                  </div>
                )}
                <div>
                  <Label className="text-[var(--mv-muted)]">Email</Label>
                  <Input
                    type="email"
                    className="mt-1.5 border-white/15 bg-black/40 text-white placeholder:text-white/40"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <div className="flex items-baseline justify-between">
                    <Label className="text-[var(--mv-muted)]">Password</Label>
                    {mode === "signin" && (
                      <Link
                        to="/forgot-password"
                        search={{ email: email.trim() || undefined }}
                        className="text-xs text-[var(--mv-muted)] transition hover:mv-text-gold"
                      >
                        Forgot password?
                      </Link>
                    )}
                  </div>
                  <Input
                    type="password"
                    className="mt-1.5 border-white/15 bg-black/40 text-white placeholder:text-white/40"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    minLength={6}
                    required
                  />
                </div>
                {error && <p className="text-sm text-red-400">{error}</p>}
                <Button
                  type="submit"
                  disabled={loading}
                  className="w-full rounded-full mv-bg-gold-gradient font-semibold text-black hover:brightness-110"
                >
                  {loading
                    ? mode === "signin"
                      ? "Signing you in…"
                      : "Creating your account…"
                    : mode === "signin"
                      ? "Sign in"
                      : "Create account"}
                </Button>
              </form>

              <button
                type="button"
                className="mt-4 w-full text-center text-sm text-[var(--mv-muted)] transition hover:mv-text-green"
                onClick={() => {
                  setMode(mode === "signin" ? "signup" : "signin");
                  setError(null);
                }}
              >
                {mode === "signin"
                  ? "Need an account? Sign up"
                  : "Already have an account? Sign in"}
              </button>
            </>
          )}
        </div>

        <p className="mt-6 text-center text-xs text-[var(--mv-muted)]">
          <span data-web-only>
            <Link to="/" className="transition hover:mv-text-gold">
              ← Back to home
            </Link>
            {" · "}
          </span>
          <Link to="/onboarding/estate" className="transition hover:mv-text-green">
            Set up estate
          </Link>
        </p>
        <p className="mt-3 text-center text-xs uppercase tracking-widest text-[var(--mv-muted)]">
          VilaNow Intelligence
        </p>
      </div>
    </div>
  );
}
