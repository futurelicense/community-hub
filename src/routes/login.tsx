import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Card, Button, Input, Label } from "@/components/AppShell";
import { useAuth } from "@/contexts/AuthContext";
import { resolveAppHome } from "@/contexts/AuthContext";
import { supabase } from "@/lib/supabase/client";
import { redirectIfAuthenticated } from "@/lib/guards";
import { KeyRound } from "lucide-react";

export const Route = createFileRoute("/login")({
  beforeLoad: () => redirectIfAuthenticated(),
  component: LoginPage,
});

function LoginPage() {
  const navigate = useNavigate();
  const { signIn, signUp, isConfigured } = useAuth();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [signupDone, setSignupDone] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    if (mode === "signin") {
      const { error: err } = await signIn(email, password);
      setLoading(false);
      if (err) {
        setError(err);
        return;
      }
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user) {
        const { data: profile } = await supabase.from("profiles").select("*").eq("id", user.id).maybeSingle();
        const { data: member } = await supabase
          .from("estate_members")
          .select("role")
          .eq("user_id", user.id)
          .eq("status", "active")
          .order("created_at", { ascending: false })
          .limit(1)
          .maybeSingle();
        navigate({ to: resolveAppHome(profile, member?.role ?? null) });
      } else {
        navigate({ to: "/app" });
      }
    } else {
      const { error: err } = await signUp(email, password, fullName);
      setLoading(false);
      if (err) {
        setError(err);
        return;
      }
      setSignupDone(true);
    }
  };

  if (!isConfigured) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background p-4">
        <Card className="max-w-md w-full">
          <h1 className="font-display text-2xl">Supabase not configured</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Copy <code className="text-gold">.env.example</code> to <code className="text-gold">.env</code> and set{" "}
            <code className="text-gold">VITE_SUPABASE_URL</code> and <code className="text-gold">VITE_SUPABASE_ANON_KEY</code>.
            Then run <code className="text-gold">supabase db push</code>.
          </p>
          <Link to="/" className="mt-6 inline-block text-sm text-gold hover:underline">
            ← Back home
          </Link>
        </Card>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4">
      <div className="w-full max-w-md">
        <div className="mb-8 flex items-center justify-center gap-2">
          <div className="grid h-10 w-10 place-items-center rounded-xl bg-gold-gradient text-primary-foreground shadow-glow">
            <KeyRound className="h-5 w-5" />
          </div>
          <span className="text-2xl font-semibold">
            Thumb<span className="text-gold">It</span>
          </span>
        </div>

        <Card>
          {signupDone ? (
            <div className="text-center">
              <h1 className="font-display text-2xl">Check your email</h1>
              <p className="mt-2 text-sm text-muted-foreground">
                Confirm your account, then sign in to continue onboarding.
              </p>
              <Button className="mt-6" onClick={() => { setSignupDone(false); setMode("signin"); }}>
                Back to sign in
              </Button>
            </div>
          ) : (
            <>
              <h1 className="font-display text-2xl">{mode === "signin" ? "Sign in" : "Create account"}</h1>
              <p className="mt-1 text-sm text-muted-foreground">
                {mode === "signin" ? "Access your estate workspace." : "Join ThumbIt for your community."}
              </p>

              <form onSubmit={submit} className="mt-6 grid gap-4">
                {mode === "signup" && (
                  <div>
                    <Label>Full name</Label>
                    <Input value={fullName} onChange={(e) => setFullName(e.target.value)} required />
                  </div>
                )}
                <div>
                  <Label>Email</Label>
                  <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
                </div>
                <div>
                  <Label>Password</Label>
                  <Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} minLength={6} required />
                </div>
                {error && <p className="text-sm text-destructive">{error}</p>}
                <Button type="submit" disabled={loading} className="w-full">
                  {loading ? "Please wait…" : mode === "signin" ? "Sign in" : "Sign up"}
                </Button>
              </form>

              <button
                type="button"
                className="mt-4 w-full text-center text-sm text-muted-foreground hover:text-gold"
                onClick={() => { setMode(mode === "signin" ? "signup" : "signin"); setError(null); }}
              >
                {mode === "signin" ? "Need an account? Sign up" : "Already have an account? Sign in"}
              </button>
            </>
          )}
        </Card>

        <p className="mt-6 text-center text-xs text-muted-foreground">
          <Link to="/" className="hover:text-gold">← Back to home</Link>
          {" · "}
          <Link to="/onboarding/estate" className="hover:text-gold">Set up estate</Link>
        </p>
      </div>
    </div>
  );
}
