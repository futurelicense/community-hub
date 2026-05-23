import { createFileRoute, Link } from "@tanstack/react-router";
import { AppShell, Card, Badge } from "@/components/AppShell";
import { requirePlatformAdmin } from "@/lib/guards";
import { usePlatformEstates } from "@/hooks/usePlatformAdmin";
import { Building2, Users, Shield, ArrowRight } from "lucide-react";

export const Route = createFileRoute("/app/admin/")({
  beforeLoad: () => requirePlatformAdmin(),
  component: PlatformAdminHome,
});

function PlatformAdminHome() {
  const { data: estates = [], isLoading, error } = usePlatformEstates();

  const totals = estates.reduce(
    (acc, e) => ({
      estates: acc.estates + 1,
      members: acc.members + (e.member_count ?? 0),
      managers: acc.managers + (e.manager_count ?? 0),
      residents: acc.residents + (e.resident_count ?? 0),
    }),
    { estates: 0, members: 0, managers: 0, residents: 0 },
  );

  return (
    <AppShell
      title="Platform administration"
      subtitle="Manage all estates, estate managers, guards, and residents."
    >
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: "Estates", value: totals.estates, icon: Building2 },
          { label: "Members", value: totals.members, icon: Users },
          { label: "Managers", value: totals.managers, icon: Building2 },
          { label: "Residents", value: totals.residents, icon: Users },
        ].map((s) => (
          <Card key={s.label} className="!p-5">
            <div className="flex items-center gap-3">
              <div className="grid h-10 w-10 place-items-center rounded-lg bg-primary/15 text-gold">
                <s.icon className="h-4 w-4" />
              </div>
              <div>
                <div className="text-2xl font-display">{isLoading ? "…" : s.value}</div>
                <div className="text-xs text-muted-foreground">{s.label}</div>
              </div>
            </div>
          </Card>
        ))}
      </div>

      {error && (
        <Card className="mt-6 border-destructive/40 bg-destructive/10">
          <p className="text-sm text-destructive">{(error as Error).message}</p>
          <p className="mt-2 text-xs text-muted-foreground">
            Run migration <code className="text-gold">20250523150000_platform_admin.sql</code> and ensure your account has{" "}
            <code className="text-gold">is_platform_admin = true</code>.
          </p>
        </Card>
      )}

      <Card className="mt-6">
        <h2 className="font-display text-2xl">Estates</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Open an estate to change member roles, suspend accounts, or appoint managers.
        </p>

        <ul className="mt-5 divide-y divide-border rounded-xl hairline overflow-hidden">
          {isLoading && <li className="p-4 text-sm text-muted-foreground">Loading estates…</li>}
          {!isLoading && estates.length === 0 && (
            <li className="p-4 text-sm text-muted-foreground">No estates yet.</li>
          )}
          {estates.map((e) => (
            <li key={e.id}>
              <Link
                to="/app/admin/estates/$estateId"
                params={{ estateId: e.id }}
                className="flex flex-wrap items-center gap-3 p-4 transition hover:bg-background/50"
              >
                <div className="grid h-10 w-10 place-items-center rounded-lg bg-gold-gradient text-primary-foreground shadow-glow">
                  <Building2 className="h-4 w-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="font-medium">{e.name}</div>
                  <div className="text-xs text-muted-foreground">
                    <span className="font-mono text-gold">{e.slug}</span>
                    {e.city ? ` · ${e.city}` : ""}
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Badge tone="muted">{e.member_count} members</Badge>
                  <Badge tone="gold">{e.manager_count} managers</Badge>
                  <Badge tone="success">{e.resident_count} residents</Badge>
                </div>
                <ArrowRight className="h-4 w-4 text-muted-foreground" />
              </Link>
            </li>
          ))}
        </ul>
      </Card>

      <Card className="mt-6">
        <div className="flex items-center gap-2">
          <Shield className="h-5 w-5 text-gold" />
          <h2 className="font-display text-xl">Platform admins</h2>
        </div>
        <p className="mt-2 text-sm text-muted-foreground">
          Grant or revoke platform admin from an estate detail page, or run in Supabase SQL:{" "}
          <code className="text-gold">update profiles set is_platform_admin = true where id = &apos;…&apos;;</code>
        </p>
      </Card>
    </AppShell>
  );
}
