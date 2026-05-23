import { createFileRoute, Link } from "@tanstack/react-router";
import { AppShell, Card, Badge } from "@/components/AppShell";
import { useStore, formatNaira, timeAgo } from "@/lib/store";
import { ArrowRight, QrCode, Wallet, ShoppingBag, Wrench, ShieldCheck, Bell, Users, TrendingUp } from "lucide-react";

export const Route = createFileRoute("/app/resident")({
  component: ResidentHome,
});

function ResidentHome() {
  const { store } = useStore();
  const recentEntries = store.entries.slice(0, 5);

  const stats = [
    { label: "Wallet balance", value: formatNaira(store.wallet.balance), icon: Wallet, trend: "+12.4%" },
    { label: "Active visitors", value: store.visitors.filter((v) => v.status !== "exited").length.toString(), icon: Users, trend: "Today" },
    { label: "Open bookings", value: store.bookings.filter((b) => b.status !== "completed").length.toString(), icon: Wrench, trend: "Live" },
    { label: "Cart items", value: store.cart.reduce((s, i) => s + i.qty, 0).toString(), icon: ShoppingBag, trend: "Marketplace" },
  ];

  const quickActions = [
    { to: "/app/visitors/new", icon: QrCode, label: "New visitor QR", tone: "gold" as const },
    { to: "/app/wallet", icon: Wallet, label: "Pay levy", tone: "muted" as const },
    { to: "/app/marketplace", icon: ShoppingBag, label: "Order essentials", tone: "muted" as const },
    { to: "/app/artisans", icon: Wrench, label: "Book artisan", tone: "muted" as const },
    { to: "/app/security", icon: ShieldCheck, label: "Open scanner", tone: "muted" as const },
  ];

  return (
    <AppShell title="Welcome back, Tomi" subtitle="Unit 14B · Block C · Verdant Heights">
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
                <div className={"grid h-10 w-10 place-items-center rounded-lg " + (a.tone === "gold" ? "bg-gold-gradient text-primary-foreground shadow-glow" : "bg-primary/15 text-gold")}>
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
            {recentEntries.map((e) => (
              <li key={e.id} className="flex items-start gap-3 rounded-xl bg-background/50 p-3">
                <div className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-primary/15 text-gold">
                  <Bell className="h-4 w-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm">{e.who}</div>
                  <div className="text-xs text-muted-foreground">{e.unit} · {timeAgo(e.at)}</div>
                </div>
                <Badge tone={e.direction === "in" ? "success" : "muted"}>{e.direction === "in" ? "Entry" : "Exit"}</Badge>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <Card>
          <div className="flex items-center justify-between">
            <h2 className="text-lg">Outstanding levies</h2>
            <TrendingUp className="h-4 w-4 text-gold" />
          </div>
          <div className="mt-4 space-y-3">
            {[
              { name: "Service charge — April", amt: 25000, due: "Due in 6 days" },
              { name: "Security levy — Q2", amt: 18000, due: "Due in 14 days" },
            ].map((l) => (
              <div key={l.name} className="flex items-center justify-between rounded-xl bg-background/50 p-3">
                <div>
                  <div className="text-sm">{l.name}</div>
                  <div className="text-xs text-muted-foreground">{l.due}</div>
                </div>
                <div className="text-right">
                  <div className="font-display text-lg text-gold">{formatNaira(l.amt)}</div>
                  <Link to="/app/wallet" className="text-xs text-muted-foreground hover:text-gold">Pay now →</Link>
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <h2 className="text-lg">Estate notice</h2>
          <div className="mt-4 rounded-xl bg-primary/10 p-4 hairline">
            <div className="text-xs uppercase tracking-wider text-gold">Announcement</div>
            <div className="mt-1 text-sm font-medium">Quarterly residents meeting — Saturday 10 AM</div>
            <p className="mt-2 text-xs text-muted-foreground">
              Agenda: facility upgrades, security review, Q2 levy report. All household heads encouraged to attend.
            </p>
          </div>
          <div className="mt-3 rounded-xl bg-background/50 p-4 hairline">
            <div className="text-xs uppercase tracking-wider text-muted-foreground">Reminder</div>
            <div className="mt-1 text-sm">Power maintenance window: Sunday, 2–4 PM</div>
          </div>
        </Card>
      </div>
    </AppShell>
  );
}
