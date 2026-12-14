import { SetupChecklist } from "@/components/manager/SetupChecklist";
import { EmptyState } from "@/components/states";
import { createFileRoute, Link } from "@tanstack/react-router";
import { AppShell, Card, Badge } from "@/components/AppShell";
import { formatNaira, timeAgo } from "@/lib/format";
import {
  AlertTriangle,
  ArrowRight,
  Wallet,
  Users,
  Wrench,
  Megaphone,
  TrendingUp,
  ShieldAlert,
  UserX,
  ClipboardList,
} from "lucide-react";
import { requireRole } from "@/lib/guards";
import { useAuth } from "@/contexts/AuthContext";
import { useBookings } from "@/hooks/useArtisans";
import { useEntries } from "@/hooks/useEntries";
import { useVisitors } from "@/hooks/useVisitors";
import { supabase } from "@/lib/supabase/client";
import { useQuery } from "@tanstack/react-query";
import { useManagerOverview } from "@/hooks/useMemberService";
import { ManagerInviteCodes } from "@/components/manager/ManagerInviteCodes";

export const Route = createFileRoute("/app/manager/")({
  beforeLoad: () => requireRole("manager"),
  component: ManagerHome,
});

function ManagerHome() {
  const { estate } = useAuth();
  const { data: bookings = [] } = useBookings();
  const { data: entries = [] } = useEntries(8);
  const { data: visitors = [] } = useVisitors();
  const { data: memberCount = 0 } = useQuery({
    queryKey: ["member-count", estate?.id],
    enabled: Boolean(estate?.id),
    queryFn: async () => {
      const { count, error } = await supabase
        .from("estate_members")
        .select("id", { count: "exact", head: true })
        .eq("estate_id", estate!.id)
        .eq("status", "active");
      if (error) throw error;
      return count ?? 0;
    },
  });

  const { data: overview } = useManagerOverview();
  const { data: levySummary = [] } = useQuery({
    queryKey: ["levy-summary", estate?.id],
    enabled: Boolean(estate?.id),
    queryFn: async () => {
      const { data, error } = await supabase.rpc("estate_levy_collection_summary");
      if (error) throw error;
      return (data ?? []) as {
        id: string;
        name: string;
        target: number;
        payment_count: number;
        collected: number;
      }[];
    },
  });

  const stats = [
    { label: "Members", value: memberCount.toString(), icon: Users, trend: "Active now" },
    {
      label: "Levies collected",
      value: formatNaira(levySummary.reduce((s, l) => s + Number(l.collected), 0)),
      icon: Wallet,
      trend: `${levySummary.reduce((s, l) => s + l.payment_count, 0)} payments`,
    },
    {
      label: "Visitor passes",
      // The list loads the latest 50, so say so rather than implying a full count.
      value: visitors.length >= 50 ? "50+" : visitors.length.toString(),
      icon: ClipboardList,
      trend: "Recent",
    },
    { label: "Artisan jobs", value: bookings.length.toString(), icon: Wrench, trend: "All time" },
  ];

  return (
    <AppShell
      title="Estate operations"
      subtitle={`${estate?.name ?? "Estate"} · ${estate?.city ?? ""}`}
    >
      <SetupChecklist />
      {(overview?.activePanicCount ?? 0) > 0 ||
      (overview?.suspendedResidents ?? 0) > 0 ||
      (overview?.unmatchedPayments ?? 0) > 0 ? (
        <div className="mb-6 grid gap-3 sm:grid-cols-3">
          <Link to="/app/manager/operations" className="block">
            <Card className="!p-4 transition hover:-translate-y-0.5">
              <div className="flex items-center gap-3">
                <div className="grid h-9 w-9 place-items-center rounded-lg bg-destructive/10 text-destructive">
                  <ShieldAlert className="h-4 w-4" />
                </div>
                <div>
                  <div className="text-2xl font-display">{overview?.activePanicCount ?? 0}</div>
                  <div className="text-xs text-muted-foreground">Active panic alerts</div>
                </div>
              </div>
            </Card>
          </Link>
          <Link to="/app/manager/operations" className="block">
            <Card className="!p-4 transition hover:-translate-y-0.5">
              <div className="flex items-center gap-3">
                <div className="grid h-9 w-9 place-items-center rounded-lg bg-destructive/10 text-destructive">
                  <UserX className="h-4 w-4" />
                </div>
                <div>
                  <div className="text-2xl font-display">{overview?.suspendedResidents ?? 0}</div>
                  <div className="text-xs text-muted-foreground">Suspended residents</div>
                </div>
              </div>
            </Card>
          </Link>
          <Link to="/app/manager/reconciliation" className="block">
            <Card className="!p-4 transition hover:-translate-y-0.5">
              <div className="flex items-center gap-3">
                <div className="grid h-9 w-9 place-items-center rounded-lg bg-primary/15 text-gold">
                  <AlertTriangle className="h-4 w-4" />
                </div>
                <div>
                  <div className="text-2xl font-display">{overview?.unmatchedPayments ?? 0}</div>
                  <div className="text-xs text-muted-foreground">Unmatched levy payments</div>
                </div>
              </div>
            </Card>
          </Link>
        </div>
      ) : null}

      <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-4">
        {stats.map((s) => (
          <Card key={s.label} className="!p-4 sm:!p-5">
            <div className="grid h-9 w-9 place-items-center rounded-lg bg-primary/15 text-gold">
              <s.icon className="h-4 w-4" />
            </div>
            <div className="mt-3 truncate font-display text-2xl sm:mt-4 sm:text-3xl">{s.value}</div>
            <div className="mt-1 text-xs font-medium text-foreground/90">{s.label}</div>
            <div className="text-xs text-muted-foreground">{s.trend}</div>
          </Card>
        ))}
      </div>

      <div className="mt-6 grid gap-4 md:grid-cols-3">
        <Card className="md:col-span-3">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg">Configured levies</h2>
            <TrendingUp className="h-4 w-4 text-gold" />
          </div>
          <div className="space-y-3">
            {levySummary.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No levies configured for this estate yet.
              </p>
            ) : (
              levySummary.map((l) => {
                const target = Number(l.target);
                const collected = Number(l.collected);
                const pct = target > 0 ? Math.min(100, Math.round((collected / target) * 100)) : 0;
                return (
                  <div key={l.id} className="rounded-xl bg-background/50 p-4 hairline">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-medium">{l.name}</span>
                      <span className="text-muted-foreground">{pct}%</span>
                    </div>
                    <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted">
                      <div
                        className="h-full rounded-full bg-gold-gradient"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <div className="mt-2 flex justify-between text-xs text-muted-foreground">
                      <span>
                        {formatNaira(collected)} collected · {l.payment_count} paid
                      </span>
                      <span>{formatNaira(target)} target</span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </Card>

        <Card className="md:hidden">
          <h2 className="text-lg">Quick links</h2>
          <div className="mt-4 space-y-2">
            {[
              { to: "/app/manager/people", label: "Residents & guards" },
              { to: "/app/manager/map", label: "Live resident map" },
              { to: "/app/manager/vehicle-stickers", label: "Vehicle stickers" },
              { to: "/app/manager/operations", label: "Panic & suspensions" },
              { to: "/app/manager/reconciliation", label: "Levy reconciliation" },
              { to: "/app/governance", label: "Governance & meetings" },
              { to: "/app/visitors", label: "Access log" },
              { to: "/app/security", label: "Gate scanner" },
              { to: "/app/wallet", label: "Levies overview" },
            ].map((l) => (
              <Link
                key={l.to}
                to={l.to}
                className="flex items-center gap-3 rounded-xl hairline bg-background/60 p-3 text-sm hover:text-gold"
              >
                {l.label}
                <ArrowRight className="ml-auto h-3 w-3" />
              </Link>
            ))}
          </div>
        </Card>
      </div>

      <Card className="mt-6">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg">Recent gate activity</h2>
          <Link to="/app/visitors" className="text-sm text-gold hover:underline">
            Access log →
          </Link>
        </div>
        {entries.length === 0 && (
          <EmptyState
            icon={ClipboardList}
            title="No gate activity yet"
            description="Entries and exits appear here as guards scan visitor passes and vehicle stickers."
          />
        )}
        <ul className="mt-4 divide-y divide-border">
          {entries.map((e) => (
            <li key={e.id} className="flex items-center gap-3 py-3">
              <Badge tone={e.direction === "in" ? "success" : "muted"}>
                {e.direction === "in" ? "In" : "Out"}
              </Badge>
              <div className="flex-1 text-sm">{e.who}</div>
              <div className="text-xs text-muted-foreground">{timeAgo(e.at)}</div>
            </li>
          ))}
        </ul>
      </Card>
      <ManagerInviteCodes />
    </AppShell>
  );
}
