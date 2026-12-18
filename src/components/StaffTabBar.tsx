import { Link, useRouterState } from "@tanstack/react-router";
import {
  ClipboardList,
  LayoutDashboard,
  Menu,
  ScanLine,
  Shield,
  Users,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { useIncidents } from "@/hooks/useIncidents";

type Tab = {
  to: string;
  label: string;
  icon: LucideIcon;
  match: (p: string) => boolean;
  alerts?: boolean;
};

const exact = (to: string) => (p: string) => p === to || p === `${to}/`;

const TABS: Record<"guard" | "manager", Tab[]> = {
  guard: [
    {
      to: "/app/guard",
      label: "Home",
      icon: LayoutDashboard,
      match: exact("/app/guard"),
      alerts: true,
    },
    {
      to: "/app/security",
      label: "Scan",
      icon: ScanLine,
      match: (p) => p.startsWith("/app/security"),
    },
    {
      to: "/app/visitors",
      label: "Visitors",
      icon: ClipboardList,
      match: (p) => p.startsWith("/app/visitors"),
    },
  ],
  manager: [
    { to: "/app/manager", label: "Home", icon: LayoutDashboard, match: exact("/app/manager") },
    {
      to: "/app/manager/people",
      label: "People",
      icon: Users,
      match: (p) => p.startsWith("/app/manager/people"),
    },
    {
      to: "/app/manager/operations",
      label: "Security",
      icon: Shield,
      match: (p) => p.startsWith("/app/manager/operations") || p.startsWith("/app/security"),
      alerts: true,
    },
    {
      to: "/app/manager/levies",
      label: "Levies",
      icon: Wallet,
      match: (p) =>
        p.startsWith("/app/manager/levies") || p.startsWith("/app/manager/reconciliation"),
    },
  ],
};

/** Phone navigation for guards and estate managers; the last tab opens the full menu. */
export function StaffTabBar({ role, onMenu }: { role: "guard" | "manager"; onMenu: () => void }) {
  const path = useRouterState({ select: (s) => s.location.pathname });
  const { data: incidents = [] } = useIncidents();
  const openAlerts = incidents.filter((i) => i.status === "open").length;
  const tabs = TABS[role];
  const inTabs = tabs.some((t) => t.match(path));

  const item = (active: boolean, icon: LucideIcon, label: string, badge = 0) => {
    const Icon = icon;
    return (
      <>
        <span
          className={
            "relative grid h-10 w-10 place-items-center rounded-2xl transition " +
            (active
              ? "bg-accent-gradient text-accent-foreground shadow-glow"
              : "text-muted-foreground")
          }
        >
          <Icon className="h-[22px] w-[22px]" strokeWidth={active ? 2.5 : 2} />
          {badge > 0 && (
            <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-destructive px-1 text-[11px] font-bold text-destructive-foreground ring-2 ring-card">
              {badge > 9 ? "9+" : badge}
            </span>
          )}
        </span>
        <span className="leading-none">{label}</span>
      </>
    );
  };

  return (
    <nav
      className="fixed bottom-0 left-0 right-0 z-20 resident-tab-bar backdrop-blur-xl md:hidden"
      aria-label="Main navigation"
    >
      <div className="mx-auto flex max-w-lg items-stretch justify-around px-2 pt-1">
        {tabs.map((tab) => {
          const active = tab.match(path);
          return (
            <Link
              key={tab.to}
              to={tab.to}
              aria-current={active ? "page" : undefined}
              className={
                "flex min-h-[4rem] flex-1 flex-col items-center justify-center gap-1 rounded-2xl py-1.5 text-xs font-semibold transition active:scale-95 " +
                (active ? "text-[var(--brand-green)]" : "text-muted-foreground")
              }
            >
              {item(active, tab.icon, tab.label, tab.alerts ? openAlerts : 0)}
            </Link>
          );
        })}
        <button
          type="button"
          onClick={onMenu}
          className={
            "flex min-h-[4rem] flex-1 flex-col items-center justify-center gap-1 rounded-2xl py-1.5 text-xs font-semibold transition active:scale-95 " +
            (!inTabs ? "text-[var(--brand-green)]" : "text-muted-foreground")
          }
        >
          {item(!inTabs, Menu, "More")}
        </button>
      </div>
    </nav>
  );
}
