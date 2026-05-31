import { createFileRoute, Link } from "@tanstack/react-router";
import { AppShell } from "@/components/AppShell";
import { MobileCard } from "@/components/resident/MobileCard";
import { requireRole } from "@/lib/guards";
import { useAuth } from "@/contexts/AuthContext";
import { useLogout } from "@/hooks/useLogout";
import { useEstateModules } from "@/hooks/useEstateModules";
import { isModuleEnabled } from "@/lib/estate-modules";
import {
  Wrench,
  Megaphone,
  Package,
  Building2,
  LogOut,
  ChevronRight,
  User,
  Gavel,
} from "lucide-react";

export const Route = createFileRoute("/app/resident/more")({
  beforeLoad: () => requireRole("resident"),
  component: ResidentMore,
});

const LINKS = [
  { to: "/app/artisans", icon: Wrench, label: "Book artisan", desc: "Plumbing, electrical, cleaning", module: "artisans" as const },
  { to: "/app/orders", icon: Package, label: "My orders", desc: "Marketplace deliveries", module: "marketplace" as const },
  { to: "/app/complaints", icon: Megaphone, label: "Complaints", desc: "Report issues to management", module: null as null },
  { to: "/app/governance", icon: Gavel, label: "Governance", desc: "Meetings, roles & committee chat", module: "governance" as const },
  { to: "/onboarding/resident", icon: Building2, label: "Estate settings", desc: "Unit & household", module: null },
] as const;

function ResidentMore() {
  const { profile, estate, membership } = useAuth();
  const modules = useEstateModules();
  const logout = useLogout();
  const links = LINKS.filter((l) => !l.module || isModuleEnabled(modules, l.module));

  return (
    <AppShell title="More" subtitle={estate?.name ?? "Your estate"} hideTitle>
      <MobileCard className="!p-5">
        <div className="flex items-center gap-4">
          <div className="grid h-14 w-14 place-items-center rounded-2xl bg-gold-gradient text-lg font-semibold text-primary-foreground shadow-glow">
            {(profile?.full_name ?? "R").charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0 flex-1">
            <div className="truncate text-lg font-semibold">{profile?.full_name ?? "Resident"}</div>
            <div className="text-sm text-muted-foreground">
              Unit {membership?.unit_label ?? "—"} · {estate?.name ?? "Estate"}
            </div>
          </div>
        </div>
      </MobileCard>

      <div className="mt-6 space-y-2">
        {links.map((item) => (
          <Link key={item.to} to={item.to}>
            <MobileCard className="flex items-center gap-4 !py-4">
              <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-primary/15 text-gold">
                <item.icon className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="font-medium">{item.label}</div>
                <div className="text-xs text-muted-foreground">{item.desc}</div>
              </div>
              <ChevronRight className="h-5 w-5 shrink-0 text-muted-foreground" />
            </MobileCard>
          </Link>
        ))}
      </div>

      <button
        type="button"
        onClick={() => void logout()}
        className="mt-6 flex w-full items-center justify-center gap-2 rounded-2xl border border-destructive/30 bg-destructive/10 py-4 text-sm font-medium text-destructive active:scale-[0.99]"
      >
        <LogOut className="h-4 w-4" />
        Sign out
      </button>

      <p className="mt-8 flex items-center justify-center gap-1.5 text-center text-[10px] text-muted-foreground/70">
        <User className="h-3 w-3" />
        MyVila · VilaNow Intelligence · {estate?.slug ?? "community"}
      </p>
    </AppShell>
  );
}
