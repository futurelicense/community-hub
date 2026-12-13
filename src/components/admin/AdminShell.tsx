import { Link, useRouterState } from "@tanstack/react-router";
import {
  LayoutDashboard,
  Building2,
  Users,
  Shield,
  Wallet,
  Ticket,
  UserCog,
  ScrollText,
  Activity,
  Map,
  LogOut,
  Menu,
  X,
  ChevronRight,
} from "lucide-react";
import { useState, type ReactNode } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useLogout } from "@/hooks/useLogout";
import { MyVilaLogo, MyVilaWordmark } from "@/components/MyVilaBrand";

const NAV = [
  { to: "/app/admin", label: "Overview", icon: LayoutDashboard, end: true },
  { to: "/app/admin/map", label: "God-eye map", icon: Map },
  { to: "/app/admin/estates", label: "Estates", icon: Building2 },
  { to: "/app/admin/users", label: "Users", icon: Users },
  { to: "/app/admin/security", label: "Security", icon: Shield },
  { to: "/app/admin/finance", label: "Finance", icon: Wallet },
  { to: "/app/admin/operations", label: "Operations", icon: Activity },
  { to: "/app/admin/invites", label: "Invites", icon: Ticket },
  { to: "/app/admin/team", label: "Platform team", icon: UserCog },
  { to: "/app/admin/audit", label: "Audit log", icon: ScrollText },
] as const;

export function AdminShell({
  title,
  subtitle,
  breadcrumbs,
  actions,
  children,
}: {
  title: string;
  subtitle?: string;
  breadcrumbs?: { label: string; to?: string }[];
  actions?: ReactNode;
  children: ReactNode;
}) {
  const path = useRouterState({ select: (s) => s.location.pathname });
  const [open, setOpen] = useState(false);
  const { profile } = useAuth();
  const logout = useLogout();

  return (
    <div className="min-h-screen bg-background">
      <aside
        className={
          "fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-border bg-card/95 backdrop-blur-xl transition-transform md:translate-x-0 " +
          (open ? "translate-x-0" : "-translate-x-full")
        }
      >
        <div className="flex h-16 items-center gap-2 border-b border-border px-5">
          <MyVilaLogo className="h-8 w-8 object-contain" />
          <div>
            <MyVilaWordmark className="text-sm font-semibold" />
            <div className="text-[10px] uppercase tracking-wider text-muted-foreground">
              Platform admin
            </div>
          </div>
        </div>

        <nav className="flex-1 space-y-0.5 overflow-y-auto p-3">
          {NAV.map((n) => {
            const active =
              "end" in n && n.end ? path === n.to || path === n.to + "/" : path.startsWith(n.to);
            return (
              <Link
                key={n.to}
                to={n.to}
                onClick={() => setOpen(false)}
                className={
                  "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition " +
                  (active
                    ? "bg-primary/20 font-medium text-foreground shadow-[inset_0_0_20px_-8px] shadow-primary/40"
                    : "text-muted-foreground hover:bg-secondary/50 hover:text-foreground")
                }
              >
                <n.icon className={"h-4 w-4 " + (active ? "text-gold" : "")} />
                {n.label}
                {active && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-gold" />}
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-border p-4">
          <div className="mb-3 truncate text-xs text-muted-foreground">
            {profile?.full_name ?? "Admin"}
          </div>
          <button
            type="button"
            onClick={() => void logout()}
            className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm text-muted-foreground hover:bg-background/60 hover:text-foreground"
          >
            <LogOut className="h-4 w-4" /> Sign out
          </button>
        </div>
      </aside>

      <div className="md:pl-64">
        <header className="sticky top-0 z-30 border-b border-border bg-background/85 backdrop-blur-xl">
          <div className="flex h-16 items-center gap-3 px-4 sm:px-6 md:px-8">
            <button
              type="button"
              onClick={() => setOpen((o) => !o)}
              className="grid h-9 w-9 place-items-center rounded-lg hairline md:hidden"
              aria-label="Menu"
            >
              {open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
            <div className="min-w-0 flex-1">
              {breadcrumbs && breadcrumbs.length > 0 && (
                <div className="mb-0.5 flex flex-wrap items-center gap-1 text-xs text-muted-foreground">
                  {breadcrumbs.map((b, i) => (
                    <span key={i} className="flex items-center gap-1">
                      {i > 0 && <ChevronRight className="h-3 w-3" />}
                      {b.to ? (
                        <Link to={b.to} className="hover:text-gold">
                          {b.label}
                        </Link>
                      ) : (
                        <span>{b.label}</span>
                      )}
                    </span>
                  ))}
                </div>
              )}
              <h1 className="truncate font-display text-xl sm:text-2xl">{title}</h1>
              {subtitle && (
                <p className="truncate text-xs text-muted-foreground sm:text-sm">{subtitle}</p>
              )}
            </div>
            {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
          </div>
        </header>
        <main className="mx-auto w-full max-w-7xl p-4 sm:p-6 md:p-8">{children}</main>
      </div>

      {open && (
        <div
          className="fixed inset-0 z-30 bg-background/60 backdrop-blur-sm md:hidden"
          onClick={() => setOpen(false)}
        />
      )}
    </div>
  );
}

export function AdminCard({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={"rounded-2xl hairline bg-card p-6 shadow-card " + className}>{children}</div>
  );
}

export function AdminStat({
  label,
  value,
  hint,
}: {
  label: string;
  value: string | number;
  hint?: string;
}) {
  return (
    <AdminCard className="!p-5">
      <div className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
        {label}
      </div>
      <div className="mt-1 font-display text-3xl">{value}</div>
      {hint && <div className="mt-1 text-xs text-muted-foreground">{hint}</div>}
    </AdminCard>
  );
}

export function AdminTable({ children }: { children: ReactNode }) {
  return (
    <div className="overflow-x-auto rounded-xl hairline">
      <table className="w-full min-w-[640px] text-left text-sm">{children}</table>
    </div>
  );
}
