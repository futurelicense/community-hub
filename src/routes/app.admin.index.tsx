import { createFileRoute, Link } from "@tanstack/react-router";
import { AdminCard, AdminShell, AdminStat } from "@/components/admin/AdminShell";
import { requirePlatformAdmin } from "@/lib/guards";
import { usePlatformActivity, usePlatformOverview } from "@/hooks/usePlatformAdmin";
import { formatNaira, timeAgo } from "@/lib/format";
import { AlertTriangle, ArrowRight, Building2, LogIn, Map, Users } from "lucide-react";
import { Badge } from "@/components/AppShell";

export const Route = createFileRoute("/app/admin/")({
  beforeLoad: () => requirePlatformAdmin(),
  component: AdminOverview,
});

function AdminOverview() {
  const { data: stats, isLoading, error } = usePlatformOverview();
  const { data: activity = [] } = usePlatformActivity();

  return (
    <AdminShell title="Overview" subtitle="Platform health and recent activity">
      {error && (
        <AdminCard className="mb-6 border-destructive/40 bg-destructive/10 text-sm text-destructive">
          {(error as Error).message}. Run migration{" "}
          <code className="text-gold">20250523160000_platform_admin_console.sql</code>.
        </AdminCard>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <AdminStat
          label="Estates"
          value={isLoading ? "…" : (stats?.estates_total ?? 0)}
          hint={`${stats?.estates_active ?? 0} active · ${stats?.estates_suspended ?? 0} suspended`}
        />
        <AdminStat
          label="Active members"
          value={isLoading ? "…" : (stats?.members_active ?? 0)}
          hint={`${stats?.residents ?? 0} residents · ${stats?.guards ?? 0} guards`}
        />
        <AdminStat
          label="Open incidents"
          value={isLoading ? "…" : (stats?.open_incidents ?? 0)}
          hint={`${stats?.open_tickets ?? 0} support tickets`}
        />
        <AdminStat
          label="Gate entries (24h)"
          value={isLoading ? "…" : (stats?.entries_24h ?? 0)}
          hint={`${formatNaira(stats?.txn_volume_30d ?? 0)} txn (30d)`}
        />
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <AdminStat
          label="Levy collected (30d)"
          value={isLoading ? "…" : formatNaira(stats?.levy_collected_30d ?? 0)}
          hint="Across all estates"
        />
        <AdminStat
          label="Paystack (24h)"
          value={isLoading ? "…" : (stats?.paystack_topups_24h ?? 0)}
          hint="Top-up references"
        />
        <AdminStat
          label="Audit (24h)"
          value={isLoading ? "…" : (stats?.audit_24h ?? 0)}
          hint="Admin actions"
        />
        <AdminStat
          label="Platform admins"
          value={isLoading ? "…" : (stats?.platform_admins ?? 0)}
          hint={`${stats?.managers ?? 0} estate managers`}
        />
      </div>

      <div className="mt-8 grid gap-6 md:grid-cols-2">
        <AdminCard>
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl">Quick links</h2>
          </div>
          <ul className="mt-4 space-y-2">
            {[
              { to: "/app/admin/map", label: "God-eye map", icon: Map },
              { to: "/app/admin/estates", label: "Manage estates", icon: Building2 },
              { to: "/app/admin/users", label: "Search users", icon: Users },
              { to: "/app/admin/security", label: "Security inbox", icon: AlertTriangle },
              { to: "/app/admin/finance", label: "Finance & Paystack", icon: LogIn },
              { to: "/app/admin/operations", label: "Operations", icon: AlertTriangle },
            ].map((l) => (
              <li key={l.to}>
                <Link
                  to={l.to}
                  className="flex items-center gap-3 rounded-xl bg-background/50 px-4 py-3 transition hover:bg-background hairline"
                >
                  <l.icon className="h-4 w-4 text-gold" />
                  <span className="flex-1 text-sm font-medium">{l.label}</span>
                  <ArrowRight className="h-4 w-4 text-muted-foreground" />
                </Link>
              </li>
            ))}
          </ul>
        </AdminCard>

        <AdminCard>
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl">Recent gate activity</h2>
            <Badge tone="success">Live</Badge>
          </div>
          <ul className="mt-4 max-h-72 space-y-2 overflow-y-auto">
            {activity.length === 0 ? (
              <li className="text-sm text-muted-foreground">No recent entries.</li>
            ) : (
              activity.map((a) => (
                <li
                  key={a.id}
                  className="flex items-center gap-3 rounded-xl bg-background/50 px-3 py-2.5 hairline"
                >
                  <div className="grid h-9 w-9 place-items-center rounded-lg bg-success/15 text-success">
                    <LogIn className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-medium">{a.title}</div>
                    <div className="text-xs text-muted-foreground">
                      {a.estate_name} · {a.detail}
                    </div>
                  </div>
                  <span className="text-xs text-muted-foreground">{timeAgo(a.at)}</span>
                </li>
              ))
            )}
          </ul>
        </AdminCard>
      </div>
    </AdminShell>
  );
}
