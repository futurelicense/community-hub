import { useAuth } from "@/contexts/AuthContext";
import { ActiveAlerts } from "@/components/ActiveAlerts";
import { RidersInsideCard } from "@/components/RidersInsideCard";
import { createFileRoute, Link } from "@tanstack/react-router";
import { AppShell, Card, Badge, Button } from "@/components/AppShell";
import { timeAgo } from "@/lib/format";
import {
  ArrowRight,
  ScanLine,
  ClipboardList,
  ShieldAlert,
  Users,
  LogIn,
  LogOut,
} from "lucide-react";
import { requireRole } from "@/lib/guards";
import { useVisitors } from "@/hooks/useVisitors";
import { useEntries } from "@/hooks/useEntries";
import { useIncidents } from "@/hooks/useIncidents";

export const Route = createFileRoute("/app/guard")({
  beforeLoad: () => requireRole("guard"),
  component: GuardHome,
});

function GuardHome() {
  const { estate, membership } = useAuth();
  const { data: visitors = [] } = useVisitors();
  const { data: entries = [] } = useEntries();
  const { data: incidents = [] } = useIncidents();
  const openIncidents = incidents.filter((i) => i.status === "open").length;

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const todayMs = today.getTime();
  const todayEntries = entries.filter((e) => e.at >= todayMs);
  const ins = todayEntries.filter((e) => e.direction === "in").length;
  const outs = todayEntries.filter((e) => e.direction === "out").length;
  const pendingVisitors = visitors.filter((v) => v.status === "pending");

  const stats = [
    { label: "Entries today", value: ins.toString(), icon: LogIn },
    { label: "Exits today", value: outs.toString(), icon: LogOut },
    { label: "Pending visitors", value: pendingVisitors.length.toString(), icon: Users },
    { label: "Open incidents", value: openIncidents.toString(), icon: ShieldAlert },
  ];

  return (
    <AppShell
      title="Gatehouse"
      subtitle={
        [
          estate?.name,
          membership?.unit_label && membership.unit_label !== "—" ? membership.unit_label : null,
        ]
          .filter(Boolean)
          .join(" · ") || "Security dashboard"
      }
      actions={
        <Link to="/app/security">
          <Button aria-label="Open scanner">
            <ScanLine className="h-4 w-4" /> <span className="hidden sm:inline">Open scanner</span>
            <span className="sm:hidden">Scan</span>
          </Button>
        </Link>
      }
    >
      <ActiveAlerts className="mb-4" />
      <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-4">
        {stats.map((s) => (
          <Card key={s.label} className="!p-4 sm:!p-5">
            <div className="grid h-9 w-9 place-items-center rounded-lg bg-primary/15 text-gold">
              <s.icon className="h-4 w-4" />
            </div>
            <div className="mt-4 font-display text-3xl">{s.value}</div>
            <div className="mt-1 text-xs uppercase tracking-wider text-muted-foreground">
              {s.label}
            </div>
          </Card>
        ))}
      </div>

      <div className="mt-6 grid gap-4 md:grid-cols-3">
        <Card className="md:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg">Expected visitors</h2>
            <Link
              to="/app/visitors"
              className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-gold"
            >
              View log <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
          {pendingVisitors.length === 0 ? (
            <div className="rounded-xl bg-background/50 p-6 text-center text-sm text-muted-foreground">
              No pending visitor codes. Open the scanner to verify arrivals.
            </div>
          ) : (
            <ul className="space-y-3">
              {pendingVisitors.slice(0, 6).map((v) => (
                <li key={v.id} className="flex items-center gap-3 rounded-xl bg-background/50 p-3">
                  <div className="grid h-9 w-9 place-items-center rounded-lg bg-primary/15 text-gold">
                    <Users className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-medium">{v.name}</div>
                    <div className="text-xs text-muted-foreground">
                      {v.host_unit} · code {v.code}
                    </div>
                  </div>
                  <Badge tone="gold">Pending</Badge>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card>
          <h2 className="text-lg">Quick actions</h2>
          <div className="mt-4 space-y-2">
            <Link
              to="/app/security"
              className="flex items-center gap-3 rounded-xl hairline bg-background/60 p-3 transition hover:-translate-y-0.5"
            >
              <div className="grid h-9 w-9 place-items-center rounded-lg bg-gold-gradient text-primary-foreground shadow-glow">
                <ScanLine className="h-4 w-4" />
              </div>
              <div className="flex-1 text-sm font-medium">Scan QR</div>
              <ArrowRight className="h-4 w-4 text-muted-foreground" />
            </Link>
            <Link
              to="/app/visitors"
              className="flex items-center gap-3 rounded-xl hairline bg-background/60 p-3 transition hover:-translate-y-0.5"
            >
              <div className="grid h-9 w-9 place-items-center rounded-lg bg-primary/15 text-gold">
                <ClipboardList className="h-4 w-4" />
              </div>
              <div className="flex-1 text-sm font-medium">Visitor log</div>
              <ArrowRight className="h-4 w-4 text-muted-foreground" />
            </Link>
          </div>
        </Card>
      </div>

      <RidersInsideCard className="mt-6" />

      <Card className="mt-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg">Today’s gate movements</h2>
          <Badge tone="success">Live</Badge>
        </div>
        {todayEntries.length === 0 ? (
          <div className="rounded-xl bg-background/50 p-6 text-center text-sm text-muted-foreground">
            No movements yet today.
          </div>
        ) : (
          <ul className="divide-y divide-border">
            {todayEntries.map((e) => (
              <li key={e.id} className="flex items-center gap-3 py-3">
                <Badge tone={e.direction === "in" ? "success" : "muted"}>
                  {e.direction === "in" ? "IN" : "OUT"}
                </Badge>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm">{e.who}</div>
                  <div className="text-xs text-muted-foreground">
                    {e.unit} · {e.entry_type}
                  </div>
                </div>
                <div className="text-xs text-muted-foreground">{timeAgo(e.at)}</div>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </AppShell>
  );
}
