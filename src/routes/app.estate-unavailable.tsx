import { createFileRoute, redirect } from "@tanstack/react-router";
import { AppShell, Card, Button } from "@/components/AppShell";
import { Lock } from "lucide-react";
import { appRouteOptions, getLockedMembershipReason, requireAuth } from "@/lib/guards";
import { getSupabase } from "@/lib/supabase/isomorphic";
import { useLogout } from "@/hooks/useLogout";

export const Route = createFileRoute("/app/estate-unavailable")({
  ...appRouteOptions,
  beforeLoad: async () => {
    const session = await requireAuth();
    const supabase = await getSupabase();
    const reason = await getLockedMembershipReason(supabase, session.user.id);
    if (!reason) throw redirect({ to: "/app" });
    return { reason };
  },
  component: EstateUnavailablePage,
});

function EstateUnavailablePage() {
  const logout = useLogout();
  const { reason } = Route.useRouteContext();
  const estateLocked = reason === "estate";
  const pending = reason === "pending";
  return (
    <AppShell title="Estate unavailable" hideTitle>
      <div className="mx-auto max-w-md pt-8 text-center">
        <div className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-destructive/10 text-destructive">
          <Lock className="h-8 w-8" />
        </div>
        <h1 className="mt-6 font-display text-3xl">
          {pending
            ? "Your estate is being set up"
            : estateLocked
              ? "Your estate is paused"
              : "Your access is paused"}
        </h1>
        <p className="mt-3 text-sm text-muted-foreground">
          {pending
            ? "Your estate office is finishing setup and MyVila is reviewing it. You'll get access as soon as it's approved, usually within a working day."
            : estateLocked
              ? "The platform has suspended or archived this estate, so gate passes, payments and other estate services are switched off. Contact your estate office or MyVila support to have it reactivated."
              : "Your estate office has suspended your access to this estate. Contact the estate office to have it restored."}
        </p>
        <Card className="mt-8 !p-6">
          <Button variant="outline" className="w-full" onClick={() => void logout()}>
            Sign out
          </Button>
        </Card>
      </div>
    </AppShell>
  );
}
