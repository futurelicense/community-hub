import { Link } from "@tanstack/react-router";
import myvilaLogo from "@/assets/myvila-logo.png";
import { MyVilaLogo } from "@/components/MyVilaBrand";
import { SeoJsonLd } from "@/components/SeoJsonLd";
import {
  faqPageJsonLd,
  LANDING_FAQ,
  organizationJsonLd,
  softwareApplicationJsonLd,
  webSiteJsonLd,
} from "@/lib/seo";
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  ShieldCheck,
  QrCode,
  Wallet,
  Users,
  BarChart3,
  Sparkles,
  Phone,
  Mail,
} from "lucide-react";

const ESTATE_PAIN = [
  {
    title: "Gate chaos",
    body: "Paper logs, WhatsApp approvals, and zero audit trail when something goes wrong.",
  },
  {
    title: "Levy friction",
    body: "Chasing payments across bank transfers, spreadsheets, and angry residents.",
  },
  {
    title: "Fragmented vendors",
    body: "Artisans, deliveries, and shops operating outside estate visibility.",
  },
  {
    title: "No single view",
    body: "Management flying blind — no live picture of who is on site right now.",
  },
];

const ESTATE_WINS = [
  "White-label your estate in the resident app — logo, colours, and name.",
  "QR visitor access with real-time gate logs and security scanner.",
  "Digital levies, wallet top-ups, and Paystack reconciliation.",
  "Enable or disable shop and artisan modules per estate.",
  "Panic alerts, incidents, and complaints in one operations inbox.",
  "Estate governance: meetings, roles, committee chat & complaint routing.",
  "Platform admin console for multi-estate operators.",
];

const PLATFORM_PILLARS = [
  {
    icon: ShieldCheck,
    title: "Secure access",
    desc: "Fingerprint-grade visitor verification, entry/exit logs, and guard workflows.",
    accent: "gold" as const,
  },
  {
    icon: Building2,
    title: "Estate operations",
    desc: "Residents, units, invites, levies, and manager dashboards — digitized day one.",
    accent: "green" as const,
  },
  {
    icon: Wallet,
    title: "Payments & levies",
    desc: "Estate wallet, levy collection, marketplace checkout, and finance exports.",
    accent: "gold" as const,
  },
  {
    icon: Users,
    title: "Resident experience",
    desc: "Mobile-first app: visitors, wallet, optional shop & artisans, panic button.",
    accent: "green" as const,
  },
  {
    icon: QrCode,
    title: "Gate intelligence",
    desc: "Live activity feed, delivery passes, and cross-estate platform oversight.",
    accent: "gold" as const,
  },
  {
    icon: BarChart3,
    title: "VilaNow intelligence",
    desc: "Operational KPIs, audit logs, and estate-level controls from one console.",
    accent: "green" as const,
  },
];

const PILOT_STEPS = [
  {
    step: "01",
    title: "Discovery call",
    body: "We map your gates, units, levy process, and current pain points.",
  },
  {
    step: "02",
    title: "Estate setup",
    body: "Your slug, branding, modules, and manager accounts — live in under a week.",
  },
  {
    step: "03",
    title: "Resident rollout",
    body: "Invite codes, guard training, and QR visitor flow on day one.",
  },
  {
    step: "04",
    title: "Go live",
    body: "Full audit trail, finance visibility, and ongoing platform support.",
  },
];

function Logo({ className = "h-9" }: { className?: string }) {
  return <MyVilaLogo className={className + " w-auto object-contain object-left"} />;
}

function Nav() {
  return (
    <header className="fixed top-0 left-0 right-0 z-50">
      <div className="mx-auto mt-3 flex max-w-6xl items-center justify-between mv-glass rounded-full px-4 py-2 sm:px-5 sm:py-2.5">
        <Link to="/" aria-label="MyVila App home">
          <Logo className="h-8 sm:h-9" />
        </Link>
        <nav
          className="hidden items-center gap-6 text-sm text-[var(--mv-muted)] md:flex"
          aria-label="Primary"
        >
          <a href="#for-estates" className="transition hover:text-white">
            For estates
          </a>
          <a href="#platform" className="transition hover:text-white">
            Platform
          </a>
          <a href="#security" className="transition hover:text-white">
            Security
          </a>
          <a href="#governance" className="transition hover:text-white">
            Governance
          </a>
          <a href="#faq" className="transition hover:text-white">
            FAQ
          </a>
          <a href="#pilot" className="transition hover:text-white">
            Pilot program
          </a>
        </nav>
        <div className="flex items-center gap-2">
          <Link
            to="/login"
            className="hidden rounded-full px-3 py-2 text-sm text-[var(--mv-muted)] transition hover:text-white sm:inline-block"
          >
            Sign in
          </Link>
          <a
            href="#book-demo"
            className="inline-flex items-center gap-1.5 rounded-full mv-bg-gold-gradient px-4 py-2 text-sm font-semibold text-black mv-glow-gold transition hover:brightness-110"
          >
            Book a demo <ArrowRight className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>
    </header>
  );
}

function Hero() {
  return (
    <section className="relative overflow-hidden pt-28 pb-16 sm:pt-36 sm:pb-24">
      <div className="pointer-events-none absolute inset-0 mv-wave-bg" />
      <div className="relative mx-auto max-w-6xl px-5 sm:px-6">
        <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-14">
          <div className="order-2 lg:order-1">
            <div className="inline-flex items-center gap-2 rounded-full mv-hairline bg-[var(--mv-card)] px-3 py-1 text-xs text-[var(--mv-muted)]">
              <Sparkles className="h-3.5 w-3.5 mv-text-gold" />
              Pitching to residential estates · Nigeria
            </div>
            <h1 className="mt-5 text-4xl font-bold leading-[1.08] tracking-tight sm:text-5xl lg:text-6xl">
              The intelligent
              <br />
              <span className="mv-text-green">operating system</span>
              <br />
              for your <span className="mv-text-gold">estate</span>
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-[var(--mv-muted)] sm:text-lg">
              <strong className="font-medium text-white">MyVila App</strong> unifies gate security,
              resident life, levies, complaints, and optional community commerce — so your GRC,
              managers, and guards run on one connected platform instead of ten disconnected tools.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <a
                href="#book-demo"
                className="inline-flex items-center gap-2 rounded-full mv-bg-gold-gradient px-6 py-3.5 text-sm font-semibold text-black mv-glow-gold transition hover:brightness-110"
              >
                Book an estate demo <ArrowRight className="h-4 w-4" />
              </a>
              <Link
                to="/onboarding/estate"
                className="inline-flex items-center gap-2 rounded-full mv-hairline bg-[var(--mv-card)] px-6 py-3.5 text-sm font-medium text-white transition hover:bg-[#1a1a1a]"
              >
                Start pilot setup
              </Link>
            </div>
            <div className="mt-10 grid grid-cols-3 gap-4 border-t border-white/10 pt-8">
              {[
                { k: "8s", v: "Avg. gate verify" },
                { k: "1", v: "Unified app" },
                { k: "24/7", v: "Audit trail" },
              ].map((s) => (
                <div key={s.v}>
                  <div className="text-2xl font-bold mv-text-gold sm:text-3xl">{s.k}</div>
                  <div className="mt-0.5 text-[10px] uppercase tracking-wider text-[var(--mv-muted)] sm:text-xs">
                    {s.v}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="order-1 flex justify-center lg:order-2">
            <div className="relative w-full max-w-md lg:max-w-none">
              <div className="absolute -inset-4 rounded-3xl bg-gradient-to-br from-[var(--mv-green)]/20 via-transparent to-[var(--mv-gold)]/20 blur-2xl" />
              <img
                src={myvilaLogo}
                alt="MyVila App — intelligent operating system for residential estates in Nigeria"
                width={420}
                height={420}
                className="relative mx-auto w-full max-w-[340px] drop-shadow-[0_20px_60px_rgba(201,162,39,0.25)] sm:max-w-[420px] lg:max-w-full"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function ForEstates() {
  return (
    <section id="for-estates" className="relative border-t border-white/10 py-20 sm:py-24">
      <div className="mx-auto max-w-6xl px-5 sm:px-6">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] mv-text-green">
            Built for estate leadership
          </p>
          <h2 className="mt-3 text-3xl font-bold sm:text-4xl lg:text-5xl">
            Stop managing a community
            <br />
            <span className="mv-text-gold">like it&apos;s 2010.</span>
          </h2>
          <p className="mt-4 text-[var(--mv-muted)]">
            Whether you run a 200-unit Gated Community or a multi-phase development, MyVila gives
            your team the same operational clarity residents already expect from banking and
            ride-hailing apps.
          </p>
        </div>

        <div className="mt-12 grid gap-4 sm:grid-cols-2">
          {ESTATE_PAIN.map((p) => (
            <div key={p.title} className="rounded-2xl mv-hairline bg-[var(--mv-card)] p-5 sm:p-6">
              <h3 className="text-lg font-semibold text-white">{p.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-[var(--mv-muted)]">{p.body}</p>
            </div>
          ))}
        </div>

        <div className="mt-10 grid gap-8 rounded-3xl mv-hairline bg-[var(--mv-card)] p-6 sm:grid-cols-2 sm:p-10 lg:gap-12">
          <div>
            <h3 className="text-2xl font-bold">
              What your estate gets
              <span className="mv-text-green"> on day one</span>
            </h3>
            <p className="mt-3 text-sm text-[var(--mv-muted)]">
              Modular rollout — turn on shop and artisans only when you are ready.
            </p>
          </div>
          <ul className="space-y-3">
            {ESTATE_WINS.map((w) => (
              <li key={w} className="flex items-start gap-3 text-sm">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 mv-text-green" />
                <span className="text-[var(--mv-muted)]">{w}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

function Platform() {
  return (
    <section id="platform" className="relative py-20 sm:py-24">
      <div className="mx-auto max-w-6xl px-5 sm:px-6">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] mv-text-gold">
          The platform
        </p>
        <h2 className="mt-3 max-w-2xl text-3xl font-bold sm:text-4xl lg:text-5xl">
          One ecosystem for residents, guards, managers — and you.
        </h2>

        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {PLATFORM_PILLARS.map(({ icon: Icon, title, desc, accent }) => (
            <div
              key={title}
              className="group rounded-2xl mv-hairline bg-[var(--mv-card)] p-5 transition hover:-translate-y-0.5 sm:p-6"
            >
              <div
                className={
                  "grid h-11 w-11 place-items-center rounded-xl " +
                  (accent === "green"
                    ? "mv-bg-green-gradient text-black"
                    : "mv-bg-gold-gradient text-black")
                }
              >
                <Icon className="h-5 w-5" strokeWidth={2.2} />
              </div>
              <h3 className="mt-4 text-lg font-semibold text-white">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-[var(--mv-muted)]">{desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function Security() {
  return (
    <section id="security" className="relative border-y border-white/10 py-20 sm:py-24">
      <div className="mx-auto max-w-6xl px-5 sm:px-6">
        <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-14">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] mv-text-gold">
              Security & access
            </p>
            <h2 className="mt-3 text-3xl font-bold sm:text-4xl">
              Your shield at the gate.
              <br />
              <span className="mv-text-green">Fingerprint-grade trust.</span>
            </h2>
            <p className="mt-4 text-[var(--mv-muted)]">
              Residents issue time-bound visitor codes. Guards scan QR from the MyVila security app.
              Every entry and exit is logged with estate scope — so disputes end with data, not
              arguments.
            </p>
            <ul className="mt-6 space-y-3">
              {[
                "Single-use and time-window visitor invites",
                "Live gate activity feed for managers",
                "Panic button → instant security incident",
                "Delivery and artisan access passes",
              ].map((t) => (
                <li key={t} className="flex items-center gap-2.5 text-sm text-[var(--mv-muted)]">
                  <ShieldCheck className="h-4 w-4 shrink-0 mv-text-gold" />
                  {t}
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-3xl mv-hairline bg-[var(--mv-card)] p-5 sm:p-6">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <span className="text-xs font-medium uppercase tracking-wider text-[var(--mv-muted)]">
                Live · Gate 1
              </span>
              <span className="inline-flex h-2 w-2 animate-pulse rounded-full bg-[var(--mv-green)]" />
            </div>
            <ul className="mt-4 space-y-3">
              {[
                { t: "Visitor verified · Adaeze J.", s: "Block C · 14:02", ok: true },
                { t: "Delivery entered · Unit 7A", s: "MarketGo · 13:58", ok: true },
                { t: "Guard acknowledged incident", s: "Gate 2 · 13:41", ok: false },
                { t: "Levy payment received", s: "₦45,000 · 13:22", ok: false },
              ].map((row) => (
                <li key={row.t} className="flex items-center gap-3 rounded-xl bg-black/40 p-3">
                  <div
                    className={
                      "grid h-9 w-9 place-items-center rounded-lg " +
                      (row.ok
                        ? "bg-[var(--mv-green)]/20 mv-text-green"
                        : "bg-[var(--mv-gold)]/15 mv-text-gold")
                    }
                  >
                    <QrCode className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-medium text-white">{row.t}</div>
                    <div className="text-xs text-[var(--mv-muted)]">{row.s}</div>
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

function Governance() {
  return (
    <section id="governance" className="relative border-t border-white/10 py-20 sm:py-24">
      <div className="mx-auto max-w-6xl px-5 sm:px-6">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] mv-text-green">
          Estate governance
        </p>
        <h2 className="mt-3 max-w-2xl text-3xl font-bold sm:text-4xl lg:text-5xl">
          Weekly meetings, portfolio heads, and committee chat — built in.
        </h2>
        <p className="mt-4 max-w-2xl text-[var(--mv-muted)]">
          Assign Chairmen, Treasurers, Security Leads, and Block Heads. Schedule estate meetings
          with Zoom links, publish minutes, track action items, and route complaints to the right
          portfolio head automatically.
        </p>
        <ul className="mt-8 grid gap-3 sm:grid-cols-2">
          {[
            "Governance roles & committee assignments",
            "Weekly, monthly & quarterly meetings",
            "Agendas, minutes & action items",
            "Complaints routed to Security Lead or Treasurer",
            "Role-scoped committee chat channels",
            "In-app meeting reminders for residents",
          ].map((item) => (
            <li key={item} className="flex items-start gap-2.5 text-sm text-[var(--mv-muted)]">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 mv-text-gold" />
              {item}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function Faq() {
  return (
    <section id="faq" className="relative border-t border-white/10 py-20 sm:py-24">
      <div className="mx-auto max-w-3xl px-5 sm:px-6">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] mv-text-gold">FAQ</p>
        <h2 className="mt-3 text-3xl font-bold sm:text-4xl">Questions estate leaders ask</h2>
        <div className="mt-10 space-y-3">
          {LANDING_FAQ.map((item) => (
            <details
              key={item.question}
              className="group rounded-2xl mv-hairline bg-[var(--mv-card)] px-5 py-4 open:bg-[#111]"
            >
              <summary className="cursor-pointer list-none text-base font-semibold text-white marker:content-none [&::-webkit-details-marker]:hidden">
                {item.question}
              </summary>
              <p className="mt-3 text-sm leading-relaxed text-[var(--mv-muted)]">{item.answer}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

function Pilot() {
  return (
    <section id="pilot" className="relative py-20 sm:py-24">
      <div className="mx-auto max-w-6xl px-5 sm:px-6">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] mv-text-green">
          Pilot program
        </p>
        <h2 className="mt-3 text-3xl font-bold sm:text-4xl">From first call to live estate.</h2>
        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {PILOT_STEPS.map((s) => (
            <div key={s.step} className="rounded-2xl mv-hairline bg-[var(--mv-card)] p-5 sm:p-6">
              <div className="text-3xl font-bold mv-text-gold">{s.step}</div>
              <h3 className="mt-3 font-semibold text-white">{s.title}</h3>
              <p className="mt-2 text-sm text-[var(--mv-muted)]">{s.body}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function BookDemo() {
  return (
    <section id="book-demo" className="relative pb-24 pt-8">
      <div className="mx-auto max-w-6xl px-5 sm:px-6">
        <div className="overflow-hidden rounded-3xl mv-hairline bg-gradient-to-br from-[#0d1f12] via-[var(--mv-card)] to-[#1a1508] p-8 sm:p-12 lg:p-14">
          <div className="grid gap-10 lg:grid-cols-[1.2fr_1fr] lg:items-center">
            <div>
              <h2 className="text-3xl font-bold sm:text-4xl lg:text-5xl">
                Ready to pitch MyVila
                <br />
                <span className="mv-text-gold">to your next estate?</span>
              </h2>
              <p className="mt-4 max-w-lg text-[var(--mv-muted)]">
                Book a walkthrough for your GRC, facility manager, and security lead. We will
                configure a branded pilot on your slug and show live gate, levy, and resident flows.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link
                  to="/onboarding/estate"
                  className="inline-flex items-center gap-2 rounded-full mv-bg-green-gradient px-6 py-3.5 text-sm font-semibold text-black transition hover:brightness-110"
                >
                  Start estate onboarding <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  to="/login"
                  className="inline-flex items-center gap-2 rounded-full mv-hairline bg-black/40 px-6 py-3.5 text-sm font-medium text-white transition hover:bg-black/60"
                >
                  Launch app
                </Link>
              </div>
            </div>
            <div className="space-y-4 rounded-2xl mv-glass p-6">
              <p className="text-sm font-medium text-white">Talk to the team</p>
              <a
                href="mailto:hello@myvila.app"
                className="flex items-center gap-3 text-sm text-[var(--mv-muted)] transition hover:text-white"
              >
                <Mail className="h-4 w-4 mv-text-gold" />
                hello@myvila.app
              </a>
              <a
                href="tel:+2348000000000"
                className="flex items-center gap-3 text-sm text-[var(--mv-muted)] transition hover:text-white"
              >
                <Phone className="h-4 w-4 mv-text-green" />
                Schedule a demo call
              </a>
              <p className="border-t border-white/10 pt-4 text-xs leading-relaxed text-[var(--mv-muted)]">
                Demo estate: <span className="mv-text-gold">verdant-heights</span> · Guard invite{" "}
                <span className="font-mono">VH-GUARD</span>
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="border-t border-white/10 py-10">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <Logo className="h-10" />
        <p className="max-w-sm text-sm text-[var(--mv-muted)]">
          MyVila App · VilaNow Intelligence — connected living for modern residential estates.
        </p>
        <p className="text-xs text-[var(--mv-muted)]">
          © {new Date().getFullYear()} MyVila. All rights reserved.
        </p>
      </div>
    </footer>
  );
}

export default function MyVilaLanding() {
  const jsonLd = [
    webSiteJsonLd(),
    organizationJsonLd(),
    softwareApplicationJsonLd(),
    faqPageJsonLd(),
  ];

  return (
    <main className="myvila-landing min-h-screen">
      <SeoJsonLd data={jsonLd} />
      <Nav />
      <Hero />
      <ForEstates />
      <Platform />
      <Security />
      <Governance />
      <Pilot />
      <Faq />
      <BookDemo />
      <Footer />
    </main>
  );
}
