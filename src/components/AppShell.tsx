import { Link, useRouterState } from "@tanstack/react-router";
import { KeyRound, LayoutDashboard, Users, ShieldCheck, Wallet, ShoppingBag, Wrench, Building2, Menu, X } from "lucide-react";
import { useState } from "react";

const nav = [
  { to: "/app", label: "Overview", icon: LayoutDashboard },
  { to: "/app/visitors", label: "Visitors", icon: Users },
  { to: "/app/security", label: "Security", icon: ShieldCheck },
  { to: "/app/wallet", label: "Wallet & Levies", icon: Wallet },
  { to: "/app/marketplace", label: "Marketplace", icon: ShoppingBag },
  { to: "/app/artisans", label: "Artisans", icon: Wrench },
];

const onboardingLinks = [
  { to: "/onboarding/estate", label: "Estate setup", icon: Building2 },
  { to: "/onboarding/resident", label: "Resident setup", icon: Users },
];

export function AppShell({ children, title, subtitle, actions }: { children: React.ReactNode; title: string; subtitle?: string; actions?: React.ReactNode }) {
  const path = useRouterState({ select: (s) => s.location.pathname });
  const [open, setOpen] = useState(false);

  return (
    <div className="min-h-screen">
      {/* Sidebar */}
      <aside
        className={
          "fixed inset-y-0 left-0 z-40 w-64 transform border-r border-border bg-card/80 backdrop-blur-xl transition-transform lg:translate-x-0 " +
          (open ? "translate-x-0" : "-translate-x-full")
        }
      >
        <div className="flex h-16 items-center gap-2 border-b border-border px-5">
          <div className="grid h-8 w-8 place-items-center rounded-lg bg-gold-gradient text-primary-foreground shadow-glow">
            <KeyRound className="h-4 w-4" strokeWidth={2.5} />
          </div>
          <Link to="/" className="text-lg font-semibold tracking-tight">
            Thumb<span className="text-gold">It</span>
          </Link>
        </div>
        <nav className="space-y-1 p-3">
          {nav.map((n) => {
            const active = path === n.to || (n.to !== "/app" && path.startsWith(n.to));
            return (
              <Link
                key={n.to}
                to={n.to}
                onClick={() => setOpen(false)}
                className={
                  "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition " +
                  (active
                    ? "bg-primary/15 text-foreground"
                    : "text-muted-foreground hover:bg-card hover:text-foreground")
                }
              >
                <n.icon className={"h-4 w-4 " + (active ? "text-gold" : "")} />
                {n.label}
                {active && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-gold" />}
              </Link>
            );
          })}
        </nav>
        <div className="px-5 pt-4 text-xs uppercase tracking-wider text-muted-foreground">Onboarding</div>
        <nav className="space-y-1 p-3">
          {onboardingLinks.map((n) => (
            <Link
              key={n.to}
              to={n.to}
              onClick={() => setOpen(false)}
              className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-muted-foreground transition hover:bg-card hover:text-foreground"
            >
              <n.icon className="h-4 w-4" />
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="absolute bottom-4 left-4 right-4 rounded-xl hairline bg-background/60 p-3 text-xs">
          <div className="font-medium text-foreground">Verdant Heights Estate</div>
          <div className="mt-0.5 text-muted-foreground">Demo mode · Lekki, Lagos</div>
        </div>
      </aside>

      {/* Main */}
      <div className="lg:pl-64">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-border bg-background/80 px-4 backdrop-blur-xl sm:px-8">
          <button
            onClick={() => setOpen((o) => !o)}
            className="grid h-9 w-9 place-items-center rounded-lg hairline lg:hidden"
            aria-label="Toggle menu"
          >
            {open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
          <div className="flex-1">
            <h1 className="font-display text-xl leading-none sm:text-2xl">{title}</h1>
            {subtitle && <p className="mt-1 text-xs text-muted-foreground sm:text-sm">{subtitle}</p>}
          </div>
          <div className="flex items-center gap-2">{actions}</div>
        </header>
        <main className="p-4 sm:p-8">{children}</main>
      </div>

      {open && <div className="fixed inset-0 z-30 bg-background/60 backdrop-blur-sm lg:hidden" onClick={() => setOpen(false)} />}
    </div>
  );
}

export function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <div className={"rounded-2xl hairline bg-card p-6 " + className}>{children}</div>;
}

export function Button({
  children,
  variant = "primary",
  className = "",
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "ghost" | "outline" | "danger" }) {
  const styles = {
    primary: "bg-gold-gradient text-primary-foreground shadow-glow hover:brightness-110",
    ghost: "text-muted-foreground hover:bg-card hover:text-foreground",
    outline: "hairline hover:bg-card",
    danger: "bg-destructive text-destructive-foreground hover:brightness-110",
  }[variant];
  return (
    <button
      {...props}
      className={
        "inline-flex items-center justify-center gap-1.5 rounded-full px-4 py-2 text-sm font-medium transition disabled:opacity-50 disabled:pointer-events-none " +
        styles +
        " " +
        className
      }
    >
      {children}
    </button>
  );
}

export function Input(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      {...props}
      className={
        "w-full rounded-xl border border-border bg-background/60 px-4 py-2.5 text-sm text-foreground placeholder:text-muted-foreground/60 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30 " +
        (props.className || "")
      }
    />
  );
}

export function Label({ children, hint }: { children: React.ReactNode; hint?: string }) {
  return (
    <div className="mb-1.5 flex items-baseline justify-between">
      <label className="text-xs font-medium uppercase tracking-wider text-muted-foreground">{children}</label>
      {hint && <span className="text-xs text-muted-foreground/60">{hint}</span>}
    </div>
  );
}

export function Badge({ children, tone = "muted" }: { children: React.ReactNode; tone?: "muted" | "gold" | "success" | "danger" }) {
  const t = {
    muted: "bg-muted text-muted-foreground",
    gold: "bg-primary/15 text-gold",
    success: "bg-success/15 text-success",
    danger: "bg-destructive/15 text-destructive",
  }[tone];
  return <span className={"inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium " + t}>{children}</span>;
}
