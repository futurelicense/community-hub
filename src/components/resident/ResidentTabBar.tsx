import { Link, useRouterState } from "@tanstack/react-router";
import { Home, Users, Wallet, ShoppingBag, LayoutGrid } from "lucide-react";
import { useEstateModules } from "@/hooks/useEstateModules";
import { isModuleEnabled } from "@/lib/estate-modules";
import { useUnreadNotificationCount } from "@/hooks/useNotifications";

const ALL_TABS = [
  {
    to: "/app/resident",
    label: "Home",
    icon: Home,
    match: (p: string) => p === "/app/resident" || p === "/app/resident/",
    module: null as null,
  },
  {
    to: "/app/visitors",
    label: "Guests",
    icon: Users,
    match: (p: string) => p.startsWith("/app/visitors"),
    module: null,
  },
  {
    to: "/app/wallet",
    label: "Wallet",
    icon: Wallet,
    match: (p: string) => p.startsWith("/app/wallet"),
    module: null,
  },
  {
    to: "/app/marketplace",
    label: "Shop",
    icon: ShoppingBag,
    match: (p: string) => p.startsWith("/app/marketplace") || p.startsWith("/app/orders"),
    module: "marketplace" as const,
  },
  {
    to: "/app/resident/more",
    label: "More",
    icon: LayoutGrid,
    match: (p: string) =>
      p.startsWith("/app/resident/more") ||
      p.startsWith("/app/artisans") ||
      p.startsWith("/app/complaints") ||
      p.startsWith("/app/discussions") ||
      p.startsWith("/app/governance") ||
      p.startsWith("/app/settings"),
    module: null,
  },
] as const;

export function ResidentTabBar() {
  const path = useRouterState({ select: (s) => s.location.pathname });
  const modules = useEstateModules();
  const { data: unread = 0 } = useUnreadNotificationCount();
  const tabs = ALL_TABS.filter((t) => !t.module || isModuleEnabled(modules, t.module));

  return (
    <nav
      className="fixed bottom-0 left-0 right-0 z-50 bg-card/95 backdrop-blur-xl resident-tab-bar md:hidden"
      aria-label="Main navigation"
    >
      <div className="mx-auto flex max-w-lg items-stretch justify-around px-2 pt-1">
        {tabs.map((tab) => {
          const active = tab.match(path);
          return (
            <Link
              key={tab.to}
              to={tab.to}
              className={
                "flex min-h-[4.5rem] min-w-[3.5rem] flex-1 flex-col items-center justify-center gap-1 rounded-2xl py-2 text-sm font-semibold transition active:scale-95 " +
                (active ? "text-[var(--brand-green)]" : "text-muted-foreground")
              }
            >
              <span
                className={
                  "relative grid h-11 w-11 place-items-center rounded-2xl transition " +
                  (active
                    ? "bg-accent-gradient text-accent-foreground shadow-glow"
                    : "bg-muted/50 text-muted-foreground")
                }
              >
                <tab.icon className="h-6 w-6" strokeWidth={active ? 2.5 : 2} />
                {tab.label === "More" && unread > 0 && (
                  <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-destructive px-1 text-[11px] font-bold text-destructive-foreground ring-2 ring-card">
                    {unread > 9 ? "9+" : unread}
                  </span>
                )}
              </span>
              <span className="leading-none">{tab.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
