import { Link } from "@tanstack/react-router";
import heroImage from "@/assets/hero-estate.jpg";
import {
  Building2,
  Home,
  ShieldCheck,
  ShoppingBag,
  Bike,
  Wrench,
  Wallet,
  LineChart,
  QrCode,
  Bell,
  ArrowRight,
  CheckCircle2,
  Sparkles,
  Users,
  Activity,
  KeyRound,
} from "lucide-react";

const modules = [
  { icon: Building2, name: "Estate Operations", desc: "Digitize admin, levies, complaints, notices, and facility workflows." },
  { icon: Home, name: "Resident Experience", desc: "One home for visitors, deliveries, payments, services and alerts." },
  { icon: ShieldCheck, name: "Security & Access", desc: "QR access, vehicle logs, panic alerts and full traceability." },
  { icon: ShoppingBag, name: "Community Commerce", desc: "Estate-native marketplace for groceries, gas, food, essentials." },
  { icon: Bike, name: "Private Delivery", desc: "Verified riders with controlled gate access and live tracking." },
  { icon: Wrench, name: "Verified Artisans", desc: "Trusted plumbers, electricians, AC techs — booked in seconds." },
  { icon: Wallet, name: "Payments & Wallet", desc: "Levies, marketplace, artisans and settlements, all in one wallet." },
  { icon: LineChart, name: "Real Estate Intelligence", desc: "Housing advisory, affordability and investment insights." },
];

const workflows = [
  { step: "01", title: "Resident invited", body: "Estate sends a secure invite. OTP verify, add household, vehicles and staff." },
  { step: "02", title: "Visitor arrives", body: "Resident generates a QR. Security scans at the gate. Entry is logged in real time." },
  { step: "03", title: "Order is placed", body: "Marketplace dispatches a verified rider with a temporary estate access pass." },
  { step: "04", title: "Issue resolved", body: "Complaints routed to staff or artisans, tracked end-to-end with receipts." },
];

const dashboards = [
  { label: "Resident", items: ["Visitors", "Deliveries", "Marketplace", "Wallet", "Panic"] },
  { label: "Estate Admin", items: ["Residents", "Levies", "Security", "Complaints", "Analytics"] },
  { label: "Security", items: ["QR Scanner", "Visitor Log", "Delivery Access", "Incidents", "Panic"] },
  { label: "Vendor", items: ["Products", "Orders", "Revenue", "Inventory", "Settlements"] },
  { label: "Artisan", items: ["Jobs", "Bookings", "Ratings", "Earnings", "Access Pass"] },
  { label: "Delivery", items: ["Assigned", "Pickups", "Access", "Completion", "Earnings"] },
];

function Logo() {
  return (
    <div className="flex items-center gap-2">
      <div className="grid h-8 w-8 place-items-center rounded-lg bg-gold-gradient text-primary-foreground shadow-glow">
        <KeyRound className="h-4 w-4" strokeWidth={2.5} />
      </div>
      <span className="text-lg font-semibold tracking-tight">
        Thumb<span className="text-gold">It</span>
      </span>
    </div>
  );
}

function Nav() {
  return (
    <header className="fixed top-0 left-0 right-0 z-50">
      <div className="mx-auto mt-4 flex max-w-6xl items-center justify-between rounded-full glass px-5 py-2.5">
        <Logo />
        <nav className="hidden items-center gap-7 text-sm text-muted-foreground md:flex">
          <a href="#modules" className="hover:text-foreground transition">Platform</a>
          <a href="#workflows" className="hover:text-foreground transition">Workflows</a>
          <a href="#dashboards" className="hover:text-foreground transition">Dashboards</a>
          <a href="#mvp" className="hover:text-foreground transition">MVP</a>
        </nav>
        <Link
          to="/app"
          className="inline-flex items-center gap-1.5 rounded-full bg-gold-gradient px-4 py-2 text-sm font-medium text-primary-foreground shadow-glow hover:brightness-110 transition"
        >
          Launch app <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </header>
  );
}

function Hero() {
  return (
    <section className="relative overflow-hidden pt-36 pb-24">
      <div className="pointer-events-none absolute inset-0 dot-grid opacity-20 [mask-image:radial-gradient(ellipse_at_top,black,transparent_70%)]" />
      <div className="mx-auto grid max-w-6xl gap-12 px-6 lg:grid-cols-[1.1fr_1fr] lg:items-center">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full hairline bg-card/50 px-3 py-1 text-xs text-muted-foreground">
            <Sparkles className="h-3.5 w-3.5 text-gold" />
            The Operating System for Modern Residential Communities
          </div>
          <h1 className="mt-6 text-5xl leading-[1.05] sm:text-6xl lg:text-7xl">
            Connected living.
            <br />
            <span className="text-gold-gradient">Smarter communities.</span>
          </h1>
          <p className="mt-6 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
            ThumbIt unifies estate operations, resident life, secure access, community commerce,
            verified artisans, delivery fulfillment, payments and real estate intelligence —
            into one seamless ecosystem.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link
              to="/app"
              className="inline-flex items-center gap-2 rounded-full bg-gold-gradient px-5 py-3 text-sm font-medium text-primary-foreground shadow-glow hover:brightness-110 transition"
            >
              Open resident app <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/onboarding/estate"
              className="inline-flex items-center gap-2 rounded-full hairline px-5 py-3 text-sm text-foreground hover:bg-card transition"
            >
              Onboard your estate
            </Link>
          </div>
          <div className="mt-10 grid max-w-md grid-cols-3 gap-6">
            {[
              { k: "8", v: "Core modules" },
              { k: "10+", v: "User types" },
              { k: "1", v: "Ecosystem" },
            ].map((s) => (
              <div key={s.v}>
                <div className="font-display text-3xl text-gold">{s.k}</div>
                <div className="text-xs uppercase tracking-wider text-muted-foreground">{s.v}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Hero visual */}
        <div className="relative">
          <div className="relative overflow-hidden rounded-3xl hairline shadow-card">
            <img src={heroImage} alt="Modern residential estate at dusk" className="h-[520px] w-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-background via-background/30 to-transparent" />

            {/* Floating live cards */}
            <div className="absolute left-5 top-5 glass rounded-2xl p-3 shadow-card">
              <div className="flex items-center gap-2.5">
                <div className="grid h-9 w-9 place-items-center rounded-lg bg-success/15 text-success">
                  <QrCode className="h-4 w-4" />
                </div>
                <div>
                  <div className="text-xs text-muted-foreground">Visitor verified</div>
                  <div className="text-sm font-medium">Block C · Gate 1</div>
                </div>
                <span className="ml-2 inline-flex h-2 w-2 animate-pulse rounded-full bg-success" />
              </div>
            </div>

            <div className="absolute right-5 top-28 glass rounded-2xl p-3 shadow-card">
              <div className="flex items-center gap-2.5">
                <div className="grid h-9 w-9 place-items-center rounded-lg bg-primary/15 text-gold">
                  <Bike className="h-4 w-4" />
                </div>
                <div>
                  <div className="text-xs text-muted-foreground">Delivery en route</div>
                  <div className="text-sm font-medium">ETA 4 min</div>
                </div>
              </div>
            </div>

            <div className="absolute bottom-5 left-5 right-5 glass rounded-2xl p-4 shadow-card">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-xs uppercase tracking-wider text-muted-foreground">Estate wallet</div>
                  <div className="font-display text-2xl text-foreground">₦ 248,500.00</div>
                </div>
                <div className="text-right">
                  <div className="text-xs text-muted-foreground">This month</div>
                  <div className="text-sm font-medium text-success">+ 12.4%</div>
                </div>
              </div>
              <div className="mt-3 grid grid-cols-3 gap-2 text-xs">
                <div className="rounded-lg bg-background/60 px-2 py-1.5 text-center">Levies</div>
                <div className="rounded-lg bg-background/60 px-2 py-1.5 text-center">Marketplace</div>
                <div className="rounded-lg bg-background/60 px-2 py-1.5 text-center">Artisans</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function Modules() {
  return (
    <section id="modules" className="relative py-24">
      <div className="mx-auto max-w-6xl px-6">
        <div className="flex items-end justify-between gap-6">
          <div>
            <div className="text-xs uppercase tracking-[0.2em] text-gold">The platform</div>
            <h2 className="mt-3 text-4xl sm:text-5xl">One ecosystem. Every workflow.</h2>
          </div>
          <p className="hidden max-w-sm text-sm text-muted-foreground md:block">
            Eight purpose-built modules that turn fragmented estate life into a single,
            intelligent operating system.
          </p>
        </div>

        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {modules.map(({ icon: Icon, name, desc }) => (
            <div
              key={name}
              className="group relative overflow-hidden rounded-2xl hairline bg-card p-5 transition hover:-translate-y-0.5 hover:shadow-card"
            >
              <div className="absolute -right-8 -top-8 h-24 w-24 rounded-full bg-primary/10 blur-2xl transition group-hover:bg-primary/20" />
              <div className="relative">
                <div className="grid h-10 w-10 place-items-center rounded-xl bg-gold-gradient text-primary-foreground shadow-glow">
                  <Icon className="h-5 w-5" strokeWidth={2.2} />
                </div>
                <h3 className="mt-4 text-lg text-foreground">{name}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function Workflows() {
  return (
    <section id="workflows" className="relative py-24">
      <div className="mx-auto max-w-6xl px-6">
        <div className="max-w-2xl">
          <div className="text-xs uppercase tracking-[0.2em] text-gold">End-to-end workflows</div>
          <h2 className="mt-3 text-4xl sm:text-5xl">From the gate to the wallet.</h2>
          <p className="mt-4 text-muted-foreground">
            Every resident, admin, security officer, vendor, artisan and rider operates on the
            same connected rails — with receipts, audit logs and live status at every step.
          </p>
        </div>

        <div className="mt-12 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {workflows.map((w) => (
            <div key={w.step} className="rounded-2xl hairline bg-card p-6">
              <div className="font-display text-3xl text-gold">{w.step}</div>
              <div className="mt-3 text-lg">{w.title}</div>
              <p className="mt-2 text-sm text-muted-foreground">{w.body}</p>
            </div>
          ))}
        </div>

        {/* Featured workflow */}
        <div className="mt-10 grid gap-6 rounded-3xl hairline bg-card p-6 lg:grid-cols-[1fr_1.2fr] lg:p-10">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-primary/15 px-3 py-1 text-xs text-gold">
              <Activity className="h-3.5 w-3.5" /> Live workflow
            </div>
            <h3 className="mt-4 text-3xl">Visitor access in under 8 seconds</h3>
            <p className="mt-3 text-muted-foreground">
              Residents invite. ThumbIt issues a single-use QR. Security scans. The entry logs
              itself — and the resident gets pinged the moment their guest arrives.
            </p>
            <div className="mt-6 space-y-2.5">
              {[
                "Invite generated with name, vehicle & time window",
                "Single-use QR delivered via SMS / WhatsApp",
                "Security scans at the gate — instant verify",
                "Resident receives arrival ping with timestamp",
                "Exit auto-logged. Audit trail stored.",
              ].map((t) => (
                <div key={t} className="flex items-start gap-2.5 text-sm">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" />
                  <span className="text-muted-foreground">{t}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Mock activity feed */}
          <div className="rounded-2xl bg-background/50 p-5 hairline">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div className="flex items-center gap-2 text-sm">
                <span className="inline-flex h-2 w-2 animate-pulse rounded-full bg-success" />
                Live activity · Gate 1
              </div>
              <Bell className="h-4 w-4 text-muted-foreground" />
            </div>
            <ul className="mt-4 space-y-3">
              {[
                { icon: QrCode, t: "Visitor verified · Adaeze J.", s: "Block C · 14:02", c: "success" },
                { icon: Bike, t: "Rider entered · MarketGo #284", s: "Order #91823 · 13:58", c: "gold" },
                { icon: Wrench, t: "Artisan dispatched · AC repair", s: "Unit 14B · ETA 22 min", c: "gold" },
                { icon: ShieldCheck, t: "Vehicle logged · LSR-442-XY", s: "Resident · 13:41", c: "muted" },
                { icon: Users, t: "Household member added", s: "Unit 7A · 13:30", c: "muted" },
              ].map((row, i) => (
                <li key={i} className="flex items-center gap-3 rounded-xl bg-card/60 p-3">
                  <div
                    className={
                      "grid h-9 w-9 place-items-center rounded-lg " +
                      (row.c === "success"
                        ? "bg-success/15 text-success"
                        : row.c === "gold"
                        ? "bg-primary/15 text-gold"
                        : "bg-muted text-muted-foreground")
                    }
                  >
                    <row.icon className="h-4 w-4" />
                  </div>
                  <div className="flex-1">
                    <div className="text-sm">{row.t}</div>
                    <div className="text-xs text-muted-foreground">{row.s}</div>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}

function Dashboards() {
  return (
    <section id="dashboards" className="relative py-24">
      <div className="mx-auto max-w-6xl px-6">
        <div className="text-xs uppercase tracking-[0.2em] text-gold">Built for everyone in the estate</div>
        <h2 className="mt-3 max-w-2xl text-4xl sm:text-5xl">A dashboard for every role.</h2>

        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {dashboards.map((d) => (
            <div key={d.label} className="rounded-2xl hairline bg-card p-6">
              <div className="flex items-center justify-between">
                <div className="text-lg">{d.label}</div>
                <div className="text-xs text-muted-foreground">Dashboard</div>
              </div>
              <ul className="mt-4 space-y-2">
                {d.items.map((i) => (
                  <li key={i} className="flex items-center justify-between rounded-lg bg-background/60 px-3 py-2 text-sm">
                    <span className="text-muted-foreground">{i}</span>
                    <ArrowRight className="h-3.5 w-3.5 text-gold/70" />
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function MVP() {
  const items = [
    "Estate onboarding",
    "Resident onboarding",
    "Visitor access",
    "Levy payments",
    "Complaint management",
    "Marketplace orders",
    "Artisan booking",
    "Delivery access",
  ];
  return (
    <section id="mvp" className="relative py-24">
      <div className="mx-auto max-w-6xl px-6">
        <div className="overflow-hidden rounded-3xl hairline bg-card p-10 shadow-card">
          <div className="grid gap-10 lg:grid-cols-[1fr_1.2fr]">
            <div>
              <div className="text-xs uppercase tracking-[0.2em] text-gold">MVP scope</div>
              <h2 className="mt-3 text-4xl">Launch-ready, day one.</h2>
              <p className="mt-4 text-muted-foreground">
                Eight production-ready flows that turn any estate into a fully operational
                digital community.
              </p>
              <Link
                to="/onboarding/estate"
                className="mt-6 inline-flex items-center gap-2 rounded-full bg-gold-gradient px-5 py-3 text-sm font-medium text-primary-foreground shadow-glow hover:brightness-110 transition"
              >
                Onboard your estate <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-2">
              {items.map((it, i) => (
                <div
                  key={it}
                  className="flex items-center gap-3 rounded-xl bg-background/60 p-3 hairline"
                >
                  <div className="grid h-8 w-8 place-items-center rounded-lg bg-primary/15 text-gold font-display">
                    {String(i + 1).padStart(2, "0")}
                  </div>
                  <span className="text-sm">{it}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="border-t border-border/60 py-10">
      <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 px-6 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3">
          <Logo />
          <span className="text-sm text-muted-foreground">· Connected living. Smarter communities.</span>
        </div>
        <div className="text-xs text-muted-foreground">© {new Date().getFullYear()} ThumbIt. All rights reserved.</div>
      </div>
    </footer>
  );
}

export default function ThumbItLanding() {
  return (
    <main className="min-h-screen">
      <Nav />
      <Hero />
      <Modules />
      <Workflows />
      <Dashboards />
      <MVP />
      <Footer />
    </main>
  );
}
