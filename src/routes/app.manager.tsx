import { createFileRoute, Link } from "@tanstack/react-router";
import { AppShell, Card, Badge } from "@/components/AppShell";
import { useStore, formatNaira, timeAgo } from "@/lib/store";
import { ArrowRight, Building2, Wallet, Users, Wrench, Megaphone, TrendingUp, ShieldCheck } from "lucide-react";

export const Route = createFileRoute("/app/manager")({
  component: ManagerHome,
});

function ManagerHome() {
  const { store } = useStore();

  const stats = [
    { label: "Residents", value: "248", icon: Users, trend: "+6 this month" },
    { label: "Levies collected", value: formatNaira(4_280_000), icon: Wallet, trend: "Q2" },
    { label: "Open complaints", value: "3", icon: Megaphone, trend: "−2 vs last wk" },
    { label: "Artisan jobs", value: store.bookings.length.toString(), icon: Wrench, trend: "Live" },
  ];

  return (
    <AppShell title="Estate operations" subtitle="Verdant Heights · Lekki, Lagos">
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
            <h2 className="text-lg">Levy collection · April</h2>
            <TrendingUp className="h-4 w-4 text-gold" />
          </div>
          <div className="space-y-3">
            {[
              { name: "Service charge", collected: 1_820_000, target: 2_500_000 },
              { name: "Security levy", collected: 980_000, target: 1_200_000 },
              { name: "Infrastructure fund", collected: 1_480_000, target: 2_000_000 },
            ].map((l) => {
              const pct = Math.round((l.collected / l.target) * 100);
              return (
                <div key={l.name} className="rounded-xl bg-background/50 p-4 hairline">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium">{l.name}</span>
                    <span className="text-muted-foreground">{pct}%</span>
                  </div>
                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted">
                    <div className="h-full rounded-full bg-gold-gradient" style={{ width: pct + "%" }} />
                  </div>
                  <div className="mt-2 flex items-center justify-between text-xs text-muted-foreground">
                    <span>{formatNaira(l.collected)} collected</span>
                    <span>Target {formatNaira(l.target)}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>

        <Card>
          <h2 className="text-lg">Quick actions</h2>
          <div className="mt-4 space-y-2">
            {[
              { to: "/onboarding/resident", icon: Users, label: "Onboard resident" },
              { to: "/app/wallet", icon: Wallet, label: "Review levies" },
              { to: "/app/visitors", icon: ShieldCheck, label: "Access log" },
              { to: "/onboarding/estate", icon: Building2, label: "Estate settings" },
            ].map((a) => (
              <Link key={a.to} to={a.to} className="flex items-center gap-3 rounded-xl hairline bg-background/60 p-3 transition hover:-translate-y-0.5">
                <div className="grid h-9 w-9 place-items-center rounded-lg bg-primary/15 text-gold">
                  <a.icon className="h-4 w-4" />
                </div>
                <div className="flex-1 text-sm font-medium">{a.label}</div>
                <ArrowRight className="h-4 w-4 text-muted-foreground" />
              </Link>
            ))}
          </div>
        </Card>
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <Card>
          <h2 className="text-lg">Open complaints</h2>
          <ul className="mt-4 space-y-3">
            {[
              { title: "Streetlight out — Block D", who: "Unit 22C", tone: "danger" as const, age: "2h" },
              { title: "Generator noise after hours", who: "Unit 9A", tone: "gold" as const, age: "1d" },
              { title: "Estate gym AC needs service", who: "Facilities", tone: "muted" as const, age: "2d" },
            ].map((c) => (
              <li key={c.title} className="flex items-center justify-between rounded-xl bg-background/50 p-3">
                <div>
                  <div className="text-sm font-medium">{c.title}</div>
                  <div className="text-xs text-muted-foreground">{c.who} · {c.age} ago</div>
                </div>
                <Badge tone={c.tone}>{c.tone === "danger" ? "Urgent" : c.tone === "gold" ? "Open" : "Scheduled"}</Badge>
              </li>
            ))}
          </ul>
        </Card>

        <Card>
          <h2 className="text-lg">Recent gate activity</h2>
          <ul className="mt-4 space-y-3">
            {store.entries.slice(0, 5).map((e) => (
              <li key={e.id} className="flex items-center justify-between rounded-xl bg-background/50 p-3">
                <div className="min-w-0">
                  <div className="truncate text-sm">{e.who}</div>
                  <div className="text-xs text-muted-foreground">{e.unit} · {timeAgo(e.at)}</div>
                </div>
                <Badge tone={e.direction === "in" ? "success" : "muted"}>{e.direction === "in" ? "Entry" : "Exit"}</Badge>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </AppShell>
  );
}
