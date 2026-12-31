import { cn } from "@/lib/utils";
import { Link, useRouterState, useNavigate, useCanGoBack, useRouter } from "@tanstack/react-router";
import {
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
  ChevronLeft,
  Gavel,
  Map,
  Car,
  MessageCircle,
  Scale,
  ChevronDown,
  SlidersHorizontal,
  Bike,
} from "lucide-react";
import { useMemo, useState } from "react";
import { useIsMobile } from "@/hooks/use-mobile";
import { useEstateModules } from "@/hooks/useEstateModules";
import { isModuleEnabled } from "@/lib/estate-modules";
import { roleMeta, type AppPersona, type Role } from "@/lib/role";
import { useAuth } from "@/contexts/AuthContext";
import { useLogout } from "@/hooks/useLogout";
import { parseEstateBranding } from "@/lib/estate-branding";
import { ResidentTabBar } from "@/components/resident/ResidentTabBar";
import { StaffTabBar } from "@/components/StaffTabBar";
import { ProfileAvatar } from "@/components/resident/ProfileAvatar";
import { NotificationBell } from "@/components/NotificationBell";
import { MyVilaLogo, MyVilaWordmark } from "@/components/MyVilaBrand";
import myvilaLogo from "@/assets/myvila-logo.png";

type NavItem = {
  to: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  /** Items with the same section are grouped under a small heading in the sidebar. */
  section?: string;
};

const navByRole: Record<Role, NavItem[]> = {
  resident: [
    { to: "/app/resident", label: "Overview", icon: LayoutDashboard },
    { to: "/app/visitors", label: "Visitors", icon: Users },
    { to: "/app/riders", label: "Bike riders", icon: Bike },
    { to: "/app/wallet", label: "Wallet & Levies", icon: Wallet },
    { to: "/app/marketplace", label: "Marketplace", icon: ShoppingBag },
    { to: "/app/orders", label: "Orders", icon: Package },
    { to: "/app/artisans", label: "Artisans", icon: Wrench },
    { to: "/app/complaints", label: "Complaints", icon: Megaphone },
    { to: "/app/discussions", label: "Discussions", icon: MessageCircle },
    { to: "/app/governance", label: "Governance", icon: Gavel },
  ],
  guard: [
    { to: "/app/guard", label: "Overview", icon: LayoutDashboard },
    { to: "/app/security", label: "Scanner", icon: ShieldCheck },
    { to: "/app/visitors", label: "Visitor log", icon: ClipboardList },
  ],
  manager: [
    { to: "/app/manager", label: "Overview", icon: LayoutDashboard },
    { to: "/app/manager/settings", label: "Estate settings", icon: SlidersHorizontal },
    { to: "/app/manager/people", label: "Residents & guards", icon: Users, section: "Community" },
    { to: "/app/manager/units", label: "Units", icon: Building2, section: "Community" },
    { to: "/app/complaints", label: "Complaints", icon: Megaphone, section: "Community" },
    { to: "/app/discussions", label: "Discussions", icon: MessageCircle, section: "Community" },
    { to: "/app/governance", label: "Governance", icon: Gavel, section: "Community" },
    {
      to: "/app/manager/operations",
      label: "Panic & incidents",
      icon: Shield,
      section: "Security",
    },
    { to: "/app/visitors", label: "Access log", icon: ClipboardList, section: "Security" },
    { to: "/app/security", label: "Gate scanner", icon: ShieldCheck, section: "Security" },
    { to: "/app/manager/map", label: "Live map", icon: Map, section: "Security" },
    {
      to: "/app/manager/vehicle-stickers",
      label: "Vehicle stickers",
      icon: Car,
      section: "Security",
    },
    { to: "/app/manager/riders", label: "Bike riders", icon: Bike, section: "Security" },
    { to: "/app/manager/levies", label: "Levies", icon: Wallet, section: "Money" },
    { to: "/app/manager/reconciliation", label: "Reconciliation", icon: Scale, section: "Money" },
    { to: "/app/artisans", label: "Artisan network", icon: Wrench, section: "Services" },
    { to: "/app/marketplace", label: "Marketplace", icon: ShoppingBag, section: "Services" },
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
  hideTitle,
}: {
  children: React.ReactNode;
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  hideTitle?: boolean;
}) {
  const path = useRouterState({ select: (s) => s.location.pathname });
  const [open, setOpen] = useState(false);
  const [roleMenu, setRoleMenu] = useState(false);
  const { role, persona, isPlatformAdmin, estate, profile, membership, loading } = useAuth();
  const navigate = useNavigate();
  const router = useRouter();
  const canGoBack = useCanGoBack();
  const logout = useLogout();
  const branding = parseEstateBranding(estate?.branding);
  const appTitle = branding.display_name || "MyVila";

  const activePersona: AppPersona = persona ?? role ?? "resident";
  const isMobile = useIsMobile();
  const isResidentOnPhone = role === "resident" && !isPlatformAdmin && isMobile;
  // Guards and managers get a bottom tab bar on phones; the full menu opens from "More".
  const staffRole = !isPlatformAdmin && (role === "guard" || role === "manager") ? role : null;
  const isSubPage =
    isResidentOnPhone &&
    (path.includes("/new") ||
      path.includes("/checkout") ||
      path === "/app/settings" ||
      (path.startsWith("/app/governance/") &&
        path !== "/app/governance" &&
        path !== "/app/governance/") ||
      path.startsWith("/app/discussions/") ||
      (path.startsWith("/app/marketplace/") &&
        path !== "/app/marketplace" &&
        path !== "/app/marketplace/") ||
      (path !== "/app/resident" &&
        path !== "/app/resident/" &&
        path !== "/app/resident/more" &&
        path.split("/").filter(Boolean).length > 2));
  const modules = useEstateModules();
  const nav = useMemo(() => {
    const base =
      activePersona === "platform_admin" ? platformAdminNav : navByRole[activePersona as Role];
    if (activePersona === "resident" || activePersona === "manager") {
      return base.filter((n) => {
        if (n.to.startsWith("/app/marketplace") || n.to === "/app/orders")
          return isModuleEnabled(modules, "marketplace");
        if (n.to.startsWith("/app/artisans")) return isModuleEnabled(modules, "artisans");
        if (n.to.startsWith("/app/governance")) return isModuleEnabled(modules, "governance");
        if (n.to.startsWith("/app/discussions")) return isModuleEnabled(modules, "discussions");
        if (n.to === "/app/riders") return Boolean(estate?.riders_enabled);
        return true;
      });
    }
    return base;
  }, [activePersona, modules, estate?.riders_enabled]);

  const handleSignOut = async () => {
    setRoleMenu(false);
    await logout();
  };

  if (isResidentOnPhone) {
    const firstName = profile?.full_name?.split(" ")[0] || "Welcome";
    // The home screen carries the greeting, avatar and sign-out; other pages keep the header
    // for their own title and actions (settings and sign-out stay reachable under More).
    const isResidentHome = path === "/app/resident" || path === "/app/resident/";
    return (
      <div className="resident-app mx-auto min-h-[100dvh] w-full max-w-lg md:max-w-none">
        <header className="sticky top-0 z-40 border-b-2 border-primary/15 bg-card/90 px-4 pb-4 pt-[max(0.875rem,env(safe-area-inset-top))] backdrop-blur-xl">
          <div className="flex items-center gap-3">
            {isSubPage && canGoBack ? (
              <button
                type="button"
                onClick={() => router.history.back()}
                className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl hairline active:scale-95"
                aria-label="Go back"
              >
                <ChevronLeft className="h-6 w-6" strokeWidth={2.5} />
              </button>
            ) : !isResidentHome ? null : (
              <Link to="/app/settings" className="shrink-0">
                <ProfileAvatar
                  name={profile?.full_name ?? firstName}
                  avatarUrl={profile?.avatar_url}
                  size="md"
                />
              </Link>
            )}
            <div className="min-w-0 flex-1">
              {/* Greeting on the home screen only; every other page shows its own title. */}
              {!isSubPage &&
              (hideTitle || path === "/app/resident" || path === "/app/resident/") ? (
                <>
                  <p className="text-sm font-medium text-gold">Good {getDayPart()}</p>
                  <h1 className="truncate font-display text-2xl leading-tight">{firstName}</h1>
                  {estate && (
                    <p className="truncate text-sm text-muted-foreground">
                      {estate.name}
                      {membership?.unit_label ? ` · Unit ${membership.unit_label}` : ""}
                    </p>
                  )}
                </>
              ) : (
                <>
                  <h1 className="truncate font-display text-xl leading-tight">{title}</h1>
                  {subtitle && (
                    <p className="truncate text-sm leading-snug text-muted-foreground">
                      {subtitle}
                    </p>
                  )}
                </>
              )}
            </div>
            <div className="flex shrink-0 items-center gap-2">
              {actions}
              <NotificationBell compact />
              {isResidentHome && (
                <button
                  type="button"
                  onClick={() => void logout()}
                  className="grid h-12 w-12 place-items-center rounded-2xl hairline text-muted-foreground transition hover:bg-destructive/15 hover:text-destructive active:scale-95"
                  aria-label="Sign out"
                  title="Sign out"
                >
                  <LogOut className="h-5 w-5" />
                </button>
              )}
            </div>
          </div>
        </header>

        <main className="resident-main px-4 pb-3 pt-5">{children}</main>
        <ResidentTabBar />
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <aside
        className={
          "fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-border bg-card/80 backdrop-blur-xl transition-transform md:translate-x-0 " +
          (open ? "translate-x-0" : "-translate-x-full")
        }
      >
        <div className="flex h-16 items-center gap-2 border-b border-border px-5">
          {branding.logo_url ? (
            <img src={branding.logo_url} alt="" className="h-8 w-8 rounded-lg object-cover" />
          ) : (
            <div className="grid h-8 w-8 place-items-center overflow-hidden rounded-lg bg-black/40 hairline">
              <MyVilaLogo className="h-7 w-7 object-contain" />
            </div>
          )}
          <Link to="/" className="truncate">
            {branding.display_name ? (
              <span className="text-lg font-semibold tracking-tight">{appTitle}</span>
            ) : (
              <MyVilaWordmark className="text-base font-semibold tracking-tight" />
            )}
          </Link>
        </div>

        <nav className="min-h-0 flex-1 space-y-1 overflow-y-auto p-3" aria-label="Main">
          {nav.map((n, i) => {
            const showSection = n.section && n.section !== nav[i - 1]?.section;
            const active =
              path === n.to ||
              (activePersona !== "platform_admin" &&
                n.to !== `/app/${activePersona}` &&
                path.startsWith(n.to)) ||
              (activePersona === "platform_admin" && path.startsWith("/app/admin"));
            return (
              <div key={n.to}>
                {showSection && (
                  <div className="px-3 pb-1 pt-3 text-xs font-medium uppercase tracking-wider text-muted-foreground/80">
                    {n.section}
                  </div>
                )}
                <Link
                  to={n.to}
                  onClick={() => setOpen(false)}
                  aria-current={active ? "page" : undefined}
                  className={
                    "flex items-center gap-3 rounded-xl px-3 py-2 text-sm transition " +
                    (active
                      ? "bg-primary/15 text-foreground"
                      : "text-muted-foreground hover:bg-card hover:text-foreground")
                  }
                >
                  <n.icon className={"h-4 w-4 " + (active ? "text-gold" : "")} />
                  {n.label}
                  {active && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-gold" />}
                </Link>
              </div>
            );
          })}
        </nav>

        {!isPlatformAdmin && !membership && (
          <>
            <div className="px-5 pt-4 text-xs uppercase tracking-wider text-muted-foreground">
              Get started
            </div>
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
                  {activePersona === "platform_admin"
                    ? "All estates"
                    : (estate?.name ?? "No estate")}
                </div>
              </div>
              <ChevronsUpDown className="h-3.5 w-3.5 text-muted-foreground" />
            </button>
          </div>
        </div>
      </aside>

      <div className="md:pl-64">
        <header className="sticky top-0 z-30 flex min-h-16 items-center gap-3 border-b border-border bg-background/80 px-4 py-2 backdrop-blur-xl sm:px-6 md:px-8">
          <button
            onClick={() => setOpen((o) => !o)}
            className={
              "grid h-9 w-9 place-items-center rounded-lg hairline md:hidden" +
              (staffRole ? " hidden" : "")
            }
            aria-label="Toggle menu"
          >
            {open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
          <div className="min-w-0 flex-1">
            <h1 className="truncate font-display text-xl leading-tight sm:text-2xl">{title}</h1>
            {subtitle && (
              <p className="mt-0.5 line-clamp-1 text-xs text-muted-foreground sm:text-sm">
                {subtitle}
              </p>
            )}
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <NotificationBell />
            {actions}
          </div>
        </header>
        <main
          className={
            "mx-auto w-full max-w-7xl p-4 sm:p-6 md:p-8" +
            (staffRole ? " pb-[calc(6rem+env(safe-area-inset-bottom,0px))] md:pb-8" : "")
          }
        >
          {children}
        </main>
      </div>

      {staffRole && <StaffTabBar role={staffRole} onMenu={() => setOpen(true)} />}

      {open && (
        <div
          className="fixed inset-0 z-30 bg-background/60 backdrop-blur-sm md:hidden"
          onClick={() => setOpen(false)}
        />
      )}
    </div>
  );
}

export function Card({
  children,
  className = "",
  compact,
}: {
  children: React.ReactNode;
  className?: string;
  /** Tighter padding for mobile lists */
  compact?: boolean;
}) {
  return (
    <div
      className={
        "rounded-2xl hairline bg-card shadow-card " + (compact ? "p-4 " : "p-6 ") + className
      }
    >
      {children}
    </div>
  );
}

export function Button({
  children,
  variant = "primary",
  className = "",
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "ghost" | "outline" | "danger";
}) {
  const styles = {
    primary:
      "bg-gold-gradient text-primary-foreground shadow-glow hover:brightness-110 hover:shadow-glow",
    ghost: "text-muted-foreground hover:bg-secondary/80 hover:text-foreground",
    outline: "hairline bg-card/50 hover:bg-secondary/60 hover:border-primary/40",
    danger:
      "bg-destructive text-destructive-foreground shadow-[0_0_20px_-4px] shadow-destructive/50 hover:brightness-110",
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

const fieldClass =
  "w-full rounded-xl border border-border bg-background/60 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30 disabled:opacity-60";

/** Native select (best on phones) styled to match Input. */
export function Select({
  className = "",
  selectClassName = "",
  children,
  ...props
}: React.SelectHTMLAttributes<HTMLSelectElement> & {
  /** Classes for the select itself; `className` positions the wrapper in its layout. */
  selectClassName?: string;
}) {
  return (
    <div className={cn("relative", className)}>
      <select
        {...props}
        className={cn(fieldClass, "appearance-none py-2.5 pl-4 pr-10", selectClassName)}
      >
        {children}
      </select>
      <ChevronDown
        aria-hidden
        className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
      />
    </div>
  );
}

export function Textarea({
  className = "",
  ...props
}: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      {...props}
      className={cn(fieldClass, "px-4 py-2.5 placeholder:text-muted-foreground/60", className)}
    />
  );
}

export function Label({
  children,
  hint,
  className,
}: {
  children: React.ReactNode;
  hint?: string;
  className?: string;
}) {
  return (
    <div className="mb-1.5 flex items-baseline justify-between">
      <label
        className={cn(
          "text-xs font-medium uppercase tracking-wider text-muted-foreground",
          className,
        )}
      >
        {children}
      </label>
      {hint && <span className="text-xs text-muted-foreground/60">{hint}</span>}
    </div>
  );
}

function getDayPart() {
  const h = new Date().getHours();
  if (h < 12) return "morning";
  if (h < 17) return "afternoon";
  return "evening";
}

export function Badge({
  children,
  tone = "muted",
}: {
  children: React.ReactNode;
  tone?: "muted" | "gold" | "success" | "danger";
}) {
  const t = {
    muted: "bg-muted text-muted-foreground",
    gold: "bg-primary/15 text-gold",
    success: "bg-success/15 text-success",
    danger: "bg-destructive/15 text-destructive",
  }[tone];
  return (
    <span
      className={"inline-flex items-center gap-1 rounded-full px-3 py-1 text-sm font-semibold " + t}
    >
      {children}
    </span>
  );
}
