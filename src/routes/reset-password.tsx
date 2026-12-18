import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Button, Input, Label } from "@/components/AppShell";
import { AuthCard, authButtonClass, authInputClass } from "@/components/AuthCard";
import { supabase } from "@/lib/supabase/client";
import { clearSessionCache } from "@/lib/session-cache";
import { buildPageHead } from "@/lib/seo";

type ResetSearch = { code?: string; token_hash?: string; type?: string };

export const Route = createFileRoute("/reset-password")({
  ssr: false,
  validateSearch: (search: Record<string, unknown>): ResetSearch => ({
    code: typeof search.code === "string" ? search.code : undefined,
    token_hash: typeof search.token_hash === "string" ? search.token_hash : undefined,
    type: typeof search.type === "string" ? search.type : undefined,
  }),
  head: () =>
    buildPageHead({
      title: "Choose a new password",
      description: "Set a new MyVila password.",
      path: "/reset-password",
    }),
  component: ResetPassword,
});

function ResetPassword() {
  const navigate = useNavigate();
  const search = Route.useSearch();
  const [state, setState] = useState<"checking" | "ready" | "invalid">("checking");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      // Two link styles: a one-time token (works on any device, needs the email template
      // set up for it) or a code exchanged automatically by the client (same browser only).
      if (search.token_hash) {
        const { error: err } = await supabase.auth.verifyOtp({
          token_hash: search.token_hash,
          type: "recovery",
        });
        if (!cancelled) setState(err ? "invalid" : "ready");
        return;
      }
      if (search.code) {
        const { data } = await supabase.auth.getSession();
        if (!data.session) {
          const { error: err } = await supabase.auth.exchangeCodeForSession(search.code);
          if (!cancelled) setState(err ? "invalid" : "ready");
          return;
        }
      }
      const { data } = await supabase.auth.getSession();
      if (!cancelled) setState(data.session ? "ready" : "invalid");
    })();
    return () => {
      cancelled = true;
    };
  }, [search.code, search.token_hash]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (password.length < 8) return setError("Use at least 8 characters.");
    if (password !== confirm) return setError("The two passwords don't match.");
    setSaving(true);
    const { error: err } = await supabase.auth.updateUser({ password });
    setSaving(false);
    if (err) {
      setError(
        /same|different/i.test(err.message)
          ? "Choose a password different from your old one."
          : err.message,
      );
      return;
    }
    clearSessionCache();
    navigate({ to: "/app" });
  };

  return (
    <AuthCard>
      {state === "checking" && (
        <p className="text-center text-sm text-[var(--mv-muted)]" role="status">
          Checking your reset link…
        </p>
      )}
      {state === "invalid" && (
        <div className="text-center">
          <h1 className="text-2xl font-bold text-white">This link has expired</h1>
          <p className="mt-2 text-sm text-[var(--mv-muted)]">
            Reset links work once, for an hour, and on the device where you asked for them. Request
            a new one.
          </p>
          <Link to="/forgot-password" className="mt-6 block">
            <Button className={authButtonClass}>Send a new link</Button>
          </Link>
        </div>
      )}
      {state === "ready" && (
        <>
          <h1 className="text-2xl font-bold text-white">Choose a new password</h1>
          <p className="mt-1 text-sm text-[var(--mv-muted)]">
            You'll stay signed in on this device afterwards.
          </p>
          <form onSubmit={submit} className="mt-6 grid gap-4">
            <div>
              <Label className="text-[var(--mv-muted)]">New password</Label>
              <Input
                type="password"
                autoComplete="new-password"
                className={authInputClass}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                minLength={8}
                required
              />
            </div>
            <div>
              <Label className="text-[var(--mv-muted)]">Confirm new password</Label>
              <Input
                type="password"
                autoComplete="new-password"
                className={authInputClass}
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                minLength={8}
                required
              />
            </div>
            {error && (
              <p className="text-sm text-red-400" role="alert">
                {error}
              </p>
            )}
            <Button type="submit" disabled={saving} className={authButtonClass}>
              {saving ? "Saving…" : "Save new password"}
            </Button>
          </form>
        </>
      )}
    </AuthCard>
  );
}
