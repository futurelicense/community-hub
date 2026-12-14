import { fetchUsableRole } from "@/lib/membership";
import { createFileRoute, redirect, Link } from "@tanstack/react-router";
import { AppShell, Card } from "@/components/AppShell";
import { ArrowRight, Building2, Users } from "lucide-react";
import {
  appRouteOptions,
  fetchProfileForUser,
  getLockedMembershipReason,
  requireAuth,
} from "@/lib/guards";
import { resolveAppHome } from "@/contexts/AuthContext";
import type { MemberRole } from "@/lib/supabase/database.types";
import { getSupabase } from "@/lib/supabase/isomorphic";

export const Route = createFileRoute("/app/")({
  ...appRouteOptions,
  beforeLoad: async () => {
    const session = await requireAuth();
    const profile = await fetchProfileForUser(session.user.id);
    const supabase = await getSupabase();
    const role = await fetchUsableRole(supabase, session.user.id);

    if (profile?.is_platform_admin || role) {
      throw redirect({ to: resolveAppHome(profile, role) });
    }
    if (await getLockedMembershipReason(supabase, session.user.id)) {
      throw redirect({ to: "/app/estate-unavailable" });
    }
  },
  component: RolePicker,
});

function RolePicker() {
  return (
    <AppShell
      title="Choose your workspace"
      subtitle="Complete onboarding or join an estate to access your dashboard."
    >
      <div className="mx-auto max-w-lg text-center">
        <Card className="!p-8">
          <p className="text-sm text-muted-foreground">
            Your account is not linked to an estate yet. Set up a new estate as a manager, or join
            an existing one as a resident.
          </p>
          <div className="mt-6 grid gap-3">
            <Link
              to="/onboarding/estate"
              className="flex items-center gap-3 rounded-xl hairline bg-background/60 p-4 transition hover:-translate-y-0.5"
            >
              <div className="grid h-10 w-10 place-items-center rounded-lg bg-gold-gradient text-primary-foreground shadow-glow">
                <Building2 className="h-4 w-4" />
              </div>
              <div className="flex-1 text-left text-sm font-medium">Set up estate (manager)</div>
              <ArrowRight className="h-4 w-4 text-muted-foreground" />
            </Link>
            <Link
              to="/onboarding/resident"
              className="flex items-center gap-3 rounded-xl hairline bg-background/60 p-4 transition hover:-translate-y-0.5"
            >
              <div className="grid h-10 w-10 place-items-center rounded-lg bg-primary/15 text-gold">
                <Users className="h-4 w-4" />
              </div>
              <div className="flex-1 text-left text-sm font-medium">Join with an invite code</div>
              <ArrowRight className="h-4 w-4 text-muted-foreground" />
            </Link>
          </div>
        </Card>
        {import.meta.env.DEV && (
          <p className="mt-6 text-xs text-muted-foreground">
            Demo estate slug: <span className="font-mono text-gold">verdant-heights</span>
          </p>
        )}
      </div>
    </AppShell>
  );
}
