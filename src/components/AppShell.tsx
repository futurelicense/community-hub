import { Link, useRouterState, useNavigate } from "@tanstack/react-router";
import {
  KeyRound,
  LayoutDashboard,
  Users,
  ShieldCheck,
  Wallet,
  ShoppingBag,
  Wrench,
  Building2,
  Menu,
  X,
  ChevronsUpDown,
  LogOut,
  ClipboardList,
  Megaphone,
  Package,
  Shield,
} from "lucide-react";
import { useState } from "react";
import { roleMeta, type AppPersona, type Role } from "@/lib/role";
import { useAuth } from "@/contexts/AuthContext";
import { parseEstateBranding } from "@/lib/estate-branding";

type NavItem = { to: string; label: string; icon: React.ComponentType<{ className?: string }> };

const navByRole: Record<Role, NavItem[]> = {
  resident: [
    { to: "/app/resident", label: "Overview", icon: LayoutDashboard },
    { to: "/app/visitors", label: "Visitors", icon: Users },
    { to: "/app/wallet", label: "Wallet & Levies", icon: Wallet },
    { to: "/app/marketplace", label: "Marketplace", icon: ShoppingBag },
    { to: "/app/orders", label: "Orders", icon: Package },
    { to: "/app/artisans", label: "Artisans", icon: Wrench },
    { to: "/app/complaints", label: "Complaints", icon: Megaphone },
  ],
  guard: [
    { to: "/app/guard", label: "Overview", icon: LayoutDashboard },
    { to: "/app/security", label: "Scanner", icon: ShieldCheck },
    { to: "/app/visitors", label: "Visitor Log", icon: ClipboardList },
  ],
  manager: [
    { to: "/app/manager", label: "Overview", icon: LayoutDashboard },
    { to: "/app/wallet", label: "Levies", icon: Wallet },
    { to: "/app/complaints", label: "Complaints", icon: Megaphone },
    { to: "/app/visitors", label: "Access Log", icon: ClipboardList },
    { to: "/app/artisans", label: "Artisan Network", icon: Wrench },
    { to: "/app/marketplace", label: "Marketplace", icon: ShoppingBag },
  ],
};

const platformAdminNav: NavItem[] = [{ to: "/app/admin", label: "Platform admin", icon: Shield }];

const onboardingLinks = [
  { to: "/onboarding/estate", label: "Estate setup", icon: Building2 },
  { to: "/onboarding/resident", label: "Resident setup", icon: Users },
];

export function AppShell({
  children,
  title,
  subtitle,
  actions,
}: {
  children: React.ReactNode;
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
}) {
  const path = useRouterState({ select: (s) => s.location.pathname });
  const [open, setOpen] = useState(false);
  const [roleMenu, setRoleMenu] = useState(false);
  const { role, persona, isPlatformAdmin, estate, profile, signOut, loading } = useAuth();
  const navigate = useNavigate();
  const branding = parseEstateBranding(estate?.branding);
  const appTitle = branding.display_name || "ThumbIt";

  const activePersona: AppPersona = persona ?? (role ?? "resident");
  const nav = activePersona === "platform_admin" ? platformAdminNav : navByRole[activePersona as Role];

  const handleSignOut = async () => {
    await signOut();
    setRoleMenu(false);
    navigate({ to: "/login" });
  };

  return (
    <div className="min-h-screen">
      <aside
        className={
          "fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-border bg-card/80 backdrop-blur-xl transition-transform lg:translate-x-0 " +
          (open ? "translate-x-0" : "-translate-x-full")
        }
      >
        <div className="flex h-16 items-center gap-2 border-b border-border px-5">
          {branding.logo_url ? (
            <img src={branding.logo_url} alt="" className="h-8 w-8 rounded-lg object-cover" />
          ) : (
            <div className="grid h-8 w-8 place-items-center rounded-lg bg-gold-gradient text-primary-foreground shadow-glow">
              <KeyRound className="h-4 w-4" strokeWidth={2.5} />
            </div>
          )}
          <Link to="/" className="text-lg font-semibold tracking-tight truncate">
            {branding.display_name ? (
              appTitle
            ) : (
              <>
                Thumb<span className="text-gold">It</span>
              </>
            )}
          </Link>
        </div>

        <nav className="space-y-1 p-3">
          {nav.map((n) => {
            const active =
              path === n.to ||
              (activePersona !== "platform_admin" && n.to !== `/app/${activePersona}` && path.startsWith(n.to)) ||
              (activePersona === "platform_admin" && path.startsWith("/app/admin"));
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

        {!isPlatformAdmin && (
          <>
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
          </>
        )}

        <div className="mt-auto p-4">
          <div className="relative">
            {roleMenu && (
              <div className="absolute bottom-full left-0 right-0 mb-2 overflow-hidden rounded-xl hairline bg-background/95 shadow-card backdrop-blur-xl">
                {role && (
                  <div className="border-b border-border px-3 py-2.5 text-xs text-muted-foreground">
                    Signed in as {profile?.full_name ?? profile?.id?.slice(0, 8)}
                  </div>
                )}
                <button
                  onClick={handleSignOut}
                  className="flex w-full items-center gap-2 px-3 py-2.5 text-left text-sm text-muted-foreground hover:bg-card"
                >
                  <LogOut className="h-3.5 w-3.5" /> Sign out
                </button>
              </div>
            )}
            <button
              onClick={() => setRoleMenu((o) => !o)}
              className="flex w-full items-center gap-2 rounded-xl hairline bg-background/60 p-3 text-left text-xs transition hover:bg-background/80"
            >
              <div className="grid h-8 w-8 place-items-center rounded-lg bg-primary/15 text-gold">
                {activePersona === "platform_admin" ? (
                  <Shield className="h-4 w-4" />
                ) : activePersona === "guard" ? (
                  <ShieldCheck className="h-4 w-4" />
                ) : activePersona === "manager" ? (
                  <Building2 className="h-4 w-4" />
                ) : (
                  <Users className="h-4 w-4" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="truncate font-medium text-foreground">
                  {loading ? "…" : roleMeta(activePersona).label}
                </div>
                <div className="truncate text-muted-foreground">
                  {activePersona === "platform_admin" ? "All estates" : (estate?.name ?? "No estate")}
                </div>
              </div>
              <ChevronsUpDown className="h-3.5 w-3.5 text-muted-foreground" />
            </button>
          </div>
        </div>
      </aside>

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
