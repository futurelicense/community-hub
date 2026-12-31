import { createFileRoute, Link } from "@tanstack/react-router";
import { AppShell } from "@/components/AppShell";
import { MobileCard, SectionTitle } from "@/components/resident/MobileCard";
import { EstateInfo } from "@/components/resident/EstateInfo";
import { requireRole } from "@/lib/guards";
import { useAuth } from "@/contexts/AuthContext";
import { useLogout } from "@/hooks/useLogout";
import { useEstateModules } from "@/hooks/useEstateModules";
import { isModuleEnabled } from "@/lib/estate-modules";
import { useWallet } from "@/hooks/useWallet";
import { useVisitors } from "@/hooks/useVisitors";
import { formatNaira } from "@/lib/format";
import { ProfileAvatar } from "@/components/resident/ProfileAvatar";
import {
  Wrench,
  Megaphone,
  Package,
  Building2,
  LogOut,
  ChevronRight,
  User,
  Gavel,
  Wallet,
  Users,
  Settings,
  MessageCircle,
  Bike,
} from "lucide-react";

export const Route = createFileRoute("/app/resident/more")({
  beforeLoad: () => requireRole("resident"),
  component: ResidentMore,
});

const SERVICE_LINKS = [
  {
    to: "/app/artisans",
    icon: Wrench,
    label: "Book a handyman",
    desc: "Plumber, electrician, cleaning & more",
    module: "artisans" as const,
  },
  {
    to: "/app/orders",
    icon: Package,
    label: "My orders",
    desc: "Track marketplace deliveries",
    module: "marketplace" as const,
  },
  {
    to: "/app/riders",
    icon: Bike,
    label: "Bike riders",
    desc: "Registered riders for heavy loads",
    module: null as null,
    riders: true,
  },
  {
    to: "/app/complaints",
    icon: Megaphone,
    label: "Send a complaint",
    desc: "Report an issue to management",
    module: null as null,
  },
  {
    to: "/app/discussions",
    icon: MessageCircle,
    label: "Estate discussions",
    desc: "Announcements & neighbour chat (not WhatsApp)",
    module: "discussions" as const,
  },
  {
    to: "/app/governance",
    icon: Gavel,
    label: "Estate meetings",
    desc: "Meetings, roles & committee chat",
    module: "governance" as const,
  },
] as const;

function ResidentMore() {
  const { profile, estate, membership } = useAuth();
  const modules = useEstateModules();
  const logout = useLogout();
  const { data: wallet } = useWallet();
  const { data: visitors = [] } = useVisitors();
  const serviceLinks = SERVICE_LINKS.filter(
    (l) =>
      (!l.module || isModuleEnabled(modules, l.module)) &&
      (!("riders" in l) || Boolean(estate?.riders_enabled)),
  );
  const activeVisitors = visitors.filter((v) => v.status !== "exited").length;

  return (
    <AppShell title="More options" subtitle="Everything else in one place">
      <Link to="/app/settings">
        <MobileCard className="active:scale-[0.99]">
          <div className="flex items-center gap-4">
            <ProfileAvatar
              name={profile?.full_name ?? "Resident"}
              avatarUrl={profile?.avatar_url}
              size="lg"
            />
            <div className="min-w-0 flex-1">
              <div className="truncate text-xl font-bold">
                {profile?.full_name ?? "Your profile"}
              </div>
              <div className="mt-1 text-base text-muted-foreground">
                Unit {membership?.unit_label ?? "—"}
                {estate?.city ? ` · ${estate.city}` : ""}
              </div>
              <div className="mt-1 truncate text-sm text-gold">Tap to update photo & details</div>
            </div>
            <ChevronRight className="h-6 w-6 shrink-0 text-gold" />
          </div>
        </MobileCard>
      </Link>

      <div className="mt-4 grid grid-cols-2 gap-3">
        <Link to="/app/wallet">
          <MobileCard className="resident-stat !p-4 active:scale-[0.98]">
            <Wallet className="h-7 w-7 text-gold" />
            <div className="mt-2 font-display text-2xl leading-tight">
              {formatNaira(wallet?.balance ?? 0)}
            </div>
            <div className="mt-1 text-sm font-medium text-muted-foreground">Wallet balance</div>
          </MobileCard>
        </Link>
        <Link to="/app/visitors">
          <MobileCard className="resident-stat !p-4 active:scale-[0.98]">
            <Users className="h-7 w-7 text-gold" />
            <div className="mt-2 font-display text-2xl">{activeVisitors}</div>
            <div className="mt-1 text-sm font-medium text-muted-foreground">Guests at gate</div>
          </MobileCard>
        </Link>
      </div>

      <SectionTitle className="mt-6">Services</SectionTitle>
      <div className="space-y-3">
        {serviceLinks.map((item) => (
          <Link key={item.to} to={item.to}>
            <MobileCard className="resident-menu-row flex items-center gap-4 !px-4 active:scale-[0.99]">
              <div className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-primary/15 text-gold">
                <item.icon className="h-7 w-7" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-lg font-semibold">{item.label}</div>
                <div className="mt-0.5 text-sm leading-snug text-muted-foreground">{item.desc}</div>
              </div>
              <ChevronRight className="h-6 w-6 shrink-0 text-gold" />
            </MobileCard>
          </Link>
        ))}
      </div>

      <EstateInfo />

      <SectionTitle className="mt-6">Your account</SectionTitle>
      <Link to="/app/settings">
        <MobileCard className="resident-menu-row flex items-center gap-4 !px-4 active:scale-[0.99]">
          <div className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-primary/15 text-gold">
            <Settings className="h-7 w-7" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-lg font-semibold">Profile settings</div>
            <div className="text-sm text-muted-foreground">Photo, name & password</div>
          </div>
          <ChevronRight className="h-6 w-6 shrink-0 text-gold" />
        </MobileCard>
      </Link>
      <Link to="/onboarding/resident">
        <MobileCard className="resident-menu-row mt-3 flex items-center gap-4 !px-4 active:scale-[0.99]">
          <div className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-primary/15 text-gold">
            <Building2 className="h-7 w-7" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-lg font-semibold">Home details</div>
            <div className="text-sm text-muted-foreground">Unit, vehicles & household</div>
          </div>
          <ChevronRight className="h-6 w-6 shrink-0 text-gold" />
        </MobileCard>
      </Link>

      <button
        type="button"
        onClick={() => void logout()}
        className="mt-8 flex min-h-[3.5rem] w-full items-center justify-center gap-2 rounded-2xl border-2 border-destructive/35 bg-destructive/10 py-4 text-base font-semibold text-destructive active:scale-[0.99]"
      >
        <LogOut className="h-5 w-5" />
        Sign out
      </button>

      <p className="mt-8 flex items-center justify-center gap-2 text-center text-sm text-muted-foreground">
        <User className="h-4 w-4" />
        MyVila · {estate?.name ?? "Your estate"}
      </p>
    </AppShell>
  );
}
