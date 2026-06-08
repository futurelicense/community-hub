import { createFileRoute, Link } from "@tanstack/react-router";
import { AppShell } from "@/components/AppShell";
import { MobileCard, SectionTitle } from "@/components/resident/MobileCard";
import { formatNaira, timeAgo } from "@/lib/format";
import {
  QrCode,
  Wallet,
  ShoppingBag,
  Wrench,
  Bell,
  Megaphone,
  AlertTriangle,
  LogIn,
  Calendar,
} from "lucide-react";
import { useState } from "react";
import { PanicAlertDialog } from "@/components/PanicAlertDialog";
import { useReportIncident } from "@/hooks/useIncidents";
import { requireRole } from "@/lib/guards";
import { useAuth } from "@/contexts/AuthContext";
import { useEstateModules } from "@/hooks/useEstateModules";
import { isModuleEnabled } from "@/lib/estate-modules";
import { useMeetings } from "@/hooks/useGovernance";
import { formatMeetingWhen } from "@/lib/governance";
import { useWallet } from "@/hooks/useWallet";
import { useVisitors } from "@/hooks/useVisitors";
import { useBookings } from "@/hooks/useArtisans";
import { useCart } from "@/hooks/useMarketplace";
import { useEntries } from "@/hooks/useEntries";

export const Route = createFileRoute("/app/resident")({
  beforeLoad: () => requireRole("resident"),
  component: ResidentHome,
});

const QUICK_ACTIONS = [
  { to: "/app/visitors/new", icon: QrCode, label: "Visitor QR", primary: true, module: null as null },
  { to: "/app/wallet", icon: Wallet, label: "Pay levy", primary: false, module: null },
  { to: "/app/marketplace", icon: ShoppingBag, label: "Shop", primary: false, module: "marketplace" as const },
  { to: "/app/artisans", icon: Wrench, label: "Artisan", primary: false, module: "artisans" as const },
  { to: "/app/complaints", icon: Megaphone, label: "Complaint", primary: false, module: null },
] as const;

function ResidentHome() {
  const { estate, membership } = useAuth();
  const modules = useEstateModules();
  const reportIncident = useReportIncident();
  const [panicOpen, setPanicOpen] = useState(false);
  const { data: wallet } = useWallet();
  const { data: visitors = [] } = useVisitors();
  const { data: bookings = [] } = useBookings();
  const { data: cart = [] } = useCart();
  const { data: entries = [] } = useEntries(6);
  const { data: meetings = [] } = useMeetings();

  const activeVisitors = visitors.filter((v) => v.status !== "exited").length;
  const openBookings = bookings.filter((b) => b.status !== "completed").length;
  const cartCount = cart.reduce((s, i) => s + i.qty, 0);
  const nextMeeting = isModuleEnabled(modules, "governance")
    ? meetings
        .filter((m) => m.status === "scheduled" && new Date(m.scheduled_at) >= new Date())
        .sort((a, b) => new Date(a.scheduled_at).getTime() - new Date(b.scheduled_at).getTime())[0]
    : undefined;

  const submitPanic = async (input: {
    reason: string;
    location: string;
    latitude: number;
    longitude: number;
  }) => {
    await reportIncident.mutateAsync({
      incidentType: "panic",
      title: "Resident PANIC",
      description: input.reason,
      location: input.location,
      latitude: input.latitude,
      longitude: input.longitude,
    });
    alert("Panic alert sent with your GPS location. Security has been notified.");
  };

  return (
    <AppShell title="Home" hideTitle actions={null}>
      {/* Wallet hero */}
      <Link to="/app/wallet" className="block">
        <div className="relative overflow-hidden rounded-3xl bg-hero-gradient p-5 text-primary-foreground shadow-glow active:scale-[0.99] transition">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-medium uppercase tracking-wider opacity-80">Wallet balance</p>
              <p className="mt-1 font-display text-4xl tracking-tight">{formatNaira(wallet?.balance ?? 0)}</p>
              <p className="mt-2 text-xs opacity-75">{estate?.name ?? "Your estate"}</p>
            </div>
            <div className="grid h-11 w-11 place-items-center rounded-2xl bg-black/15">
              <Wallet className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-4 flex gap-2">
            <span className="rounded-full bg-black/15 px-3 py-1 text-xs font-medium">Top up</span>
            <span className="rounded-full bg-black/15 px-3 py-1 text-xs font-medium">Pay levy</span>
          </div>
        </div>
      </Link>

      {/* Stats strip */}
      <div className={"mt-4 grid gap-2 " + (isModuleEnabled(modules, "marketplace") && isModuleEnabled(modules, "artisans") ? "grid-cols-3" : "grid-cols-2")}>
        {[
          { label: "Visitors", value: String(activeVisitors), to: "/app/visitors", show: true },
          { label: "Bookings", value: String(openBookings), to: "/app/artisans", show: isModuleEnabled(modules, "artisans") },
          { label: "Cart", value: String(cartCount), to: "/app/marketplace", show: isModuleEnabled(modules, "marketplace") },
        ]
          .filter((s) => s.show)
          .map((s) => (
          <Link key={s.label} to={s.to}>
            <MobileCard className="!p-3 text-center active:scale-[0.98]">
              <div className="font-display text-2xl text-gold">{s.value}</div>
              <div className="mt-0.5 text-[10px] uppercase tracking-wider text-muted-foreground">{s.label}</div>
            </MobileCard>
          </Link>
        ))}
      </div>

      {/* Quick actions — horizontal scroll */}
      <SectionTitle className="mt-6">Quick actions</SectionTitle>
      <div className="-mx-4 flex gap-3 overflow-x-auto px-4 pb-1 scrollbar-hide">
        {QUICK_ACTIONS.filter((a) => !a.module || isModuleEnabled(modules, a.module)).map((a) => (
          <Link key={a.to} to={a.to} className="shrink-0">
            <div
              className={
                "flex w-[88px] flex-col items-center gap-2 rounded-2xl p-3 transition active:scale-95 " +
                (a.primary ? "bg-gold-gradient text-primary-foreground shadow-glow" : "hairline bg-card")
              }
            >
              <div
                className={
                  "grid h-12 w-12 place-items-center rounded-xl " +
                  (a.primary ? "bg-black/15" : "bg-primary/15 text-gold")
                }
              >
                <a.icon className="h-6 w-6" />
              </div>
              <span className="text-center text-[11px] font-medium leading-tight">{a.label}</span>
            </div>
          </Link>
        ))}
      </div>

      {nextMeeting && (
        <Link to="/app/governance/meetings/$meetingId" params={{ meetingId: nextMeeting.id }} className="mt-6 block">
          <MobileCard className="flex items-center gap-4 !py-4">
            <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-primary/15 text-gold">
              <Calendar className="h-5 w-5" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">Next meeting</div>
              <div className="truncate font-medium">{nextMeeting.title}</div>
              <div className="text-xs text-muted-foreground">{formatMeetingWhen(nextMeeting.scheduled_at)}</div>
            </div>
          </MobileCard>
        </Link>
      )}

      {/* Panic */}
      <button
        type="button"
        onClick={() => setPanicOpen(true)}
        disabled={reportIncident.isPending}
        className="mt-6 flex w-full items-center justify-center gap-2 rounded-2xl border border-destructive/40 bg-destructive/10 py-3.5 text-sm font-medium text-destructive active:scale-[0.99]"
      >
        <AlertTriangle className="h-4 w-4" />
        Emergency panic
      </button>

      <PanicAlertDialog
        open={panicOpen}
        onClose={() => setPanicOpen(false)}
        onSubmit={submitPanic}
        unitLabel={membership?.unit_label}
      />

      {/* Gate activity */}
      <SectionTitle
        className="mt-8"
        action={
          <Link to="/app/visitors" className="text-xs font-medium text-gold">
            See all
          </Link>
        }
      >
        Gate activity
      </SectionTitle>
      <div className="space-y-2">
        {entries.length === 0 ? (
          <MobileCard className="!py-8 text-center text-sm text-muted-foreground">No gate entries yet today.</MobileCard>
        ) : (
          entries.map((e) => (
            <MobileCard key={e.id} className="flex items-center gap-3 !py-3">
              <div
                className={
                  "grid h-10 w-10 shrink-0 place-items-center rounded-xl " +
                  (e.direction === "in" ? "bg-success/15 text-success" : "bg-muted text-muted-foreground")
                }
              >
                {e.direction === "in" ? <LogIn className="h-4 w-4" /> : <Bell className="h-4 w-4" />}
              </div>
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-medium">{e.who}</div>
                <div className="text-xs text-muted-foreground capitalize">
                  {e.direction === "in" ? "Entered" : "Exited"} · {e.unit}
                </div>
              </div>
              <span className="shrink-0 text-xs text-muted-foreground">{timeAgo(e.at)}</span>
            </MobileCard>
          ))
        )}
      </div>
    </AppShell>
  );
}
