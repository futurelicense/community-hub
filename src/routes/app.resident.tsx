import { createFileRoute, Link } from "@tanstack/react-router";
import { AppShell, Card, Badge, Button } from "@/components/AppShell";
import { formatNaira, timeAgo } from "@/lib/format";
import { ArrowRight, QrCode, Wallet, ShoppingBag, Wrench, Bell, Users, Megaphone, AlertTriangle } from "lucide-react";
import { useReportIncident } from "@/hooks/useIncidents";
import { requireRole } from "@/lib/guards";
import { useAuth } from "@/contexts/AuthContext";
import { useWallet } from "@/hooks/useWallet";
import { useVisitors } from "@/hooks/useVisitors";
import { useBookings } from "@/hooks/useArtisans";
import { useCart } from "@/hooks/useMarketplace";
import { useEntries } from "@/hooks/useEntries";

export const Route = createFileRoute("/app/resident")({
  beforeLoad: () => requireRole("resident"),
  component: ResidentHome,
});

function ResidentHome() {
  const { profile, estate, membership } = useAuth();
  const reportIncident = useReportIncident();
  const { data: wallet } = useWallet();
  const { data: visitors = [] } = useVisitors();
  const { data: bookings = [] } = useBookings();
  const { data: cart = [] } = useCart();
  const { data: entries = [] } = useEntries(5);

  const name = profile?.full_name?.split(" ")[0] ?? "Resident";

  const stats = [
    { label: "Wallet balance", value: formatNaira(wallet?.balance ?? 0), icon: Wallet, trend: "Live" },
    {
      label: "Active visitors",
      value: visitors.filter((v) => v.status !== "exited").length.toString(),
      icon: Users,
      trend: "Today",
    },
    {
      label: "Open bookings",
      value: bookings.filter((b) => b.status !== "completed").length.toString(),
      icon: Wrench,
      trend: "Live",
    },
    { label: "Cart items", value: cart.reduce((s, i) => s + i.qty, 0).toString(), icon: ShoppingBag, trend: "Marketplace" },
  ];

  const quickActions = [
    { to: "/app/visitors/new", icon: QrCode, label: "New visitor QR", tone: "gold" as const },
    { to: "/app/wallet", icon: Wallet, label: "Pay levy", tone: "muted" as const },
    { to: "/app/marketplace", icon: ShoppingBag, label: "Order essentials", tone: "muted" as const },
    { to: "/app/artisans", icon: Wrench, label: "Book artisan", tone: "muted" as const },
    { to: "/app/complaints", icon: Megaphone, label: "File complaint", tone: "muted" as const },
  ];

  const triggerPanic = async () => {
    if (!confirm("Send emergency PANIC alert to estate security?")) return;
    await reportIncident.mutateAsync({
      incidentType: "panic",
      title: "Resident PANIC",
      description: `Emergency alert from ${membership?.unit_label ?? "resident unit"}.`,
      location: membership?.unit_label ?? undefined,
    });
    alert("Panic alert sent. Security has been notified.");
  };

  return (
    <AppShell
      title={`Welcome back, ${name}`}
      subtitle={`${membership?.unit_label ?? "—"} · ${estate?.name ?? "Estate"}`}
      actions={
        <Button variant="danger" onClick={triggerPanic} disabled={reportIncident.isPending}>
          <AlertTriangle className="h-4 w-4" /> Panic
        </Button>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((s) => (
          <Card key={s.label} className="!p-5">
            <div className="flex items-start justify-between">
              <div className="grid h-9 w-9 place-items-center rounded-lg bg-primary/15 text-gold">
                <s.icon className="h-4 w-4" />
              </div>
              <Badge tone="muted">{s.trend}</Badge>
            </div>
            <div className="mt-4 font-display text-3xl">{s.value}</div>
            <div className="mt-1 text-xs uppercase tracking-wider text-muted-foreground">{s.label}</div>
          </Card>
        ))}
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg">Quick actions</h2>
            <span className="text-xs text-muted-foreground">Most used</span>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {quickActions.map((a) => (
              <Link
                key={a.to}
                to={a.to}
                className="group flex items-center gap-3 rounded-xl hairline bg-background/60 p-4 transition hover:-translate-y-0.5 hover:shadow-card"
              >
                <div
                  className={
                    "grid h-10 w-10 place-items-center rounded-lg " +
                    (a.tone === "gold" ? "bg-gold-gradient text-primary-foreground shadow-glow" : "bg-primary/15 text-gold")
                  }
                >
                  <a.icon className="h-4 w-4" />
                </div>
                <div className="flex-1 text-sm font-medium">{a.label}</div>
                <ArrowRight className="h-4 w-4 text-muted-foreground transition group-hover:translate-x-0.5 group-hover:text-gold" />
              </Link>
            ))}
          </div>
        </Card>

        <Card>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg">Live activity</h2>
            <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-success" /> Gate 1
            </span>
          </div>
          <ul className="space-y-3">
            {entries.map((e) => (
              <li key={e.id} className="flex items-start gap-3 rounded-xl bg-background/50 p-3">
                <div className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-primary/15 text-gold">
                  <Bell className="h-4 w-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm">{e.who}</div>
                  <div className="text-xs text-muted-foreground">
                    {e.direction === "in" ? "Entered" : "Exited"} · {e.unit}
                  </div>
                </div>
                <div className="text-xs text-muted-foreground">{timeAgo(e.at)}</div>
              </li>
            ))}
          </ul>
          <Link to="/app/visitors" className="mt-4 inline-flex items-center gap-1 text-xs text-gold hover:underline">
            View all gate activity →
          </Link>
        </Card>
      </div>
    </AppShell>
  );
}
