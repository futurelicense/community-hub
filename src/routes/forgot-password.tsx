import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Button, Input, Label } from "@/components/AppShell";
import { AuthCard, authButtonClass, authInputClass } from "@/components/AuthCard";
import { supabase } from "@/lib/supabase/client";
import { buildPageHead } from "@/lib/seo";

export const Route = createFileRoute("/forgot-password")({
  ssr: false,
  validateSearch: (search: Record<string, unknown>): { email?: string } => ({
    email: typeof search.email === "string" ? search.email.trim().slice(0, 254) : undefined,
  }),
  head: () =>
    buildPageHead({
      title: "Reset your password",
      description: "Reset your MyVila password.",
      path: "/forgot-password",
    }),
  component: ForgotPassword,
});

function ForgotPassword() {
  const initial = Route.useSearch();
  const [email, setEmail] = useState(initial.email ?? "");
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    setError(null);
    const { error: err } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    setSending(false);
    // Rate limits are worth reporting; anything else gets the same answer, so the page
    // never reveals whether an email address has an account.
    if (err && /rate|limit|too many/i.test(err.message)) {
      setError("Too many reset emails were requested. Wait a few minutes, then try again.");
      return;
    }
    setSent(true);
  };

  return (
    <AuthCard>
      {sent ? (
        <div className="text-center" role="status">
          <h1 className="text-2xl font-bold text-white">Check your email</h1>
          <p className="mt-2 text-sm text-[var(--mv-muted)]">
            If an account exists for <span className="text-white">{email.trim()}</span>, we've sent
            a link to choose a new password. It expires in an hour. Check spam if you don't see it.
          </p>
          <Button className={`mt-6 ${authButtonClass}`} onClick={() => setSent(false)}>
            Send again
          </Button>
        </div>
      ) : (
        <>
          <h1 className="text-2xl font-bold text-white">Forgot your password?</h1>
          <p className="mt-1 text-sm text-[var(--mv-muted)]">
            Enter your email and we'll send you a link to choose a new one.
          </p>
          <form onSubmit={submit} className="mt-6 grid gap-4">
            <div>
              <Label className="text-[var(--mv-muted)]">Email</Label>
              <Input
                type="email"
                autoComplete="email"
                className={authInputClass}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            {error && (
              <p className="text-sm text-red-400" role="alert">
                {error}
              </p>
            )}
            <Button type="submit" disabled={sending} className={authButtonClass}>
              {sending ? "Sending…" : "Send reset link"}
            </Button>
          </form>
        </>
      )}
    </AuthCard>
  );
}
