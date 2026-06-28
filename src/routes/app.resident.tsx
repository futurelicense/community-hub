import { createFileRoute, Link } from "@tanstack/react-router";
import { AppShell, Badge } from "@/components/AppShell";
import { MobileCard, SectionTitle } from "@/components/resident/MobileCard";
import { ResidentQuickActions } from "@/components/resident/ResidentQuickActions";
import { formatNaira, timeAgo } from "@/lib/format";
import {
  QrCode,
  Wallet,
  ShoppingBag,
  Wrench,
  Megaphone,
  AlertTriangle,
  LogIn,
  LogOut,
  Calendar,
  ChevronRight,
  Bell,
  Users,
  Receipt,
  Sparkles,
  MessageCircle,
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
import { useWallet, useLevies } from "@/hooks/useWallet";
import { useVisitors } from "@/hooks/useVisitors";
import { useBookings } from "@/hooks/useArtisans";
import { useCart } from "@/hooks/useMarketplace";
import { useEntries } from "@/hooks/useEntries";
import { useNotifications } from "@/hooks/useNotifications";

export const Route = createFileRoute("/app/resident")({
  beforeLoad: () => requireRole("resident"),
  component: ResidentHome,
});

function ResidentHome() {
  const { membership } = useAuth();
  const modules = useEstateModules();
  const reportIncident = useReportIncident();
  const [panicOpen, setPanicOpen] = useState(false);
  const [panicSent, setPanicSent] = useState(false);

  const { data: wallet, isLoading: walletLoading } = useWallet();
  const { levies, paidLevyIds } = useLevies();
  const { data: visitors = [] } = useVisitors();
  const { data: bookings = [] } = useBookings();
  const { data: cart = [] } = useCart();
  const { data: entries = [] } = useEntries(6);
  const { data: meetings = [] } = useMeetings();
  const { data: notifications = [] } = useNotifications(5);

  const activeVisitors = visitors.filter((v) => v.status !== "exited").length;
  const openBookings = bookings.filter((b) => b.status !== "completed").length;
  const cartCount = cart.reduce((s, i) => s + i.qty, 0);
  const unpaidLevies = levies.data?.filter((l) => !paidLevyIds.has(l.id)).length ?? 0;
  const unreadNotifications = notifications.filter((n) => !n.read_at);

  const nextMeeting = isModuleEnabled(modules, "governance")
    ? meetings
        .filter((m) => m.status === "scheduled" && new Date(m.scheduled_at) >= new Date())
        .sort((a, b) => new Date(a.scheduled_at).getTime() - new Date(b.scheduled_at).getTime())[0]
    : undefined;

  const quickActions = [
    {
      to: "/app/wallet",
      icon: Wallet,
      label: "Pay my bill",
      desc:
        unpaidLevies > 0
          ? `${unpaidLevies} payment${unpaidLevies > 1 ? "s" : ""} waiting`
          : "View wallet & levies",
    },
    {
      to: "/app/visitors",
      icon: Users,
      label: "My guests",
      desc:
        activeVisitors > 0
          ? `${activeVisitors} guest${activeVisitors > 1 ? "s" : ""} at the gate now`
          : "See who you invited",
    },
    ...(isModuleEnabled(modules, "marketplace")
      ? [
          {
            to: "/app/marketplace",
            icon: ShoppingBag,
            label: "Estate shop",
            desc:
              cartCount > 0
                ? `${cartCount} item${cartCount > 1 ? "s" : ""} in your cart`
                : "Order from your estate store",
          },
        ]
      : []),
    ...(isModuleEnabled(modules, "artisans")
      ? [
          {
            to: "/app/artisans",
            icon: Wrench,
            label: "Book a handyman",
            desc:
              openBookings > 0
                ? `${openBookings} open request${openBookings > 1 ? "s" : ""}`
                : "Plumber, electrician & more",
          },
        ]
      : []),
    {
      to: "/app/complaints",
      icon: Megaphone,
      label: "Send a complaint",
      desc: "Tell management about an issue",
    },
    ...(isModuleEnabled(modules, "discussions")
      ? [
          {
            to: "/app/discussions",
            icon: MessageCircle,
            label: "Estate discussions",
            desc: "Official news & neighbour chat",
          },
        ]
      : []),
  ];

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
    setPanicSent(true);
    setTimeout(() => setPanicSent(false), 5000);
  };

  return (
    <AppShell title="Home" actions={null}>
      {/* Primary CTA — guest invite */}
      <div className="md:grid md:grid-cols-2 md:gap-4">
        <Link to="/app/visitors/new" className="block">
          <div className="resident-hero-cta relative overflow-hidden bg-accent-gradient text-accent-foreground shadow-glow active:scale-[0.99] transition">
            <div className="pointer-events-none absolute -right-8 -top-8 h-32 w-32 rounded-full bg-white/12 blur-2xl" />
            <div className="relative flex items-center gap-4">
              <div className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl bg-black/15">
                <QrCode className="h-8 w-8" strokeWidth={2} />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold opacity-95">Most used · Gate pass</p>
                <p className="mt-0.5 font-display text-2xl leading-tight">Invite a guest</p>
                <p className="mt-1.5 text-base leading-snug opacity-95">
                  Tap here to let someone in at the gate
                </p>
              </div>
              <ChevronRight className="h-7 w-7 shrink-0 opacity-90" strokeWidth={2.5} />
            </div>
          </div>
        </Link>

        {/* Wallet snapshot */}
        <Link to="/app/wallet" className="mt-4 block md:mt-0">
          <div className="resident-wallet-card resident-hero-cta relative overflow-hidden active:scale-[0.99] transition">
            <div className="pointer-events-none absolute -right-6 top-0 h-32 w-32 rounded-full bg-white/35 blur-2xl" />
            <div className="relative flex items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold uppercase tracking-wide text-[#3d2e0a]/80">
                  Your wallet
                </p>
                {walletLoading ? (
                  <div className="mt-3 h-12 w-44 animate-pulse rounded-xl bg-[#3d2e0a]/15" />
                ) : (
                  <p className="mt-1 font-display text-4xl font-bold tracking-tight text-[#1a1208]">
                    {formatNaira(wallet?.balance ?? 0)}
                  </p>
                )}
                <p className="mt-2 text-base font-medium text-[#3d2e0a]">
                  {unpaidLevies > 0
                    ? `${unpaidLevies} bill${unpaidLevies > 1 ? "s" : ""} to pay`
                    : "All bills paid — well done!"}
                </p>
              </div>
              <div className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-[#1a1208]/12 text-[#1a1208]">
                <Wallet className="h-7 w-7" strokeWidth={2.5} />
              </div>
            </div>
            <div className="relative mt-4 flex flex-wrap gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#1a1208]/15 bg-white/55 px-4 py-2 text-sm font-semibold text-[#1a1208]">
                <Receipt className="h-4 w-4" />
                Tap to pay or top up
              </span>
            </div>
          </div>
        </Link>
      </div>

      {/* Live stats */}
      <SectionTitle className="mt-6">At a glance</SectionTitle>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
        {[
          {
            label: "Guests",
            value: String(activeVisitors),
            to: "/app/visitors",
            icon: Users,
            show: true,
          },
          {
            label: "Jobs",
            value: String(openBookings),
            to: "/app/artisans",
            icon: Wrench,
            show: isModuleEnabled(modules, "artisans"),
          },
          {
            label: "Cart",
            value: String(cartCount),
            to: "/app/marketplace",
            icon: ShoppingBag,
            show: isModuleEnabled(modules, "marketplace"),
          },
        ]
          .filter((s) => s.show)
          .map((s) => (
            <Link key={s.label} to={s.to}>
              <MobileCard className="resident-stat !p-3 text-center active:scale-[0.98]">
                <s.icon className="mx-auto h-6 w-6 text-gold" />
                <div className="mt-2 font-display text-3xl text-gold">{s.value}</div>
                <div className="mt-1 text-sm font-medium text-muted-foreground">{s.label}</div>
              </MobileCard>
            </Link>
          ))}
      </div>

      {/* Notifications preview */}
      {unreadNotifications.length > 0 && (
        <div className="mt-6">
          <SectionTitle
            action={
              <span className="rounded-full bg-primary/15 px-2.5 py-1 text-sm font-semibold text-gold">
                {unreadNotifications.length} new
              </span>
            }
          >
            News for you
          </SectionTitle>
          <div className="space-y-3">
            {unreadNotifications.slice(0, 2).map((n) => (
              <MobileCard key={n.id} className="flex items-start gap-4 !py-4">
                <div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-primary/15 text-gold">
                  <Bell className="h-5 w-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-base font-semibold">{n.title}</div>
                  <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-muted-foreground">
                    {n.body}
                  </p>
                  <p className="mt-1.5 text-sm text-muted-foreground">{timeAgo(n.created_at)}</p>
                </div>
              </MobileCard>
            ))}
          </div>
        </div>
      )}

      {/* Emergency */}
      <button
        type="button"
        onClick={() => setPanicOpen(true)}
        disabled={reportIncident.isPending}
        className="resident-panic mt-6 flex w-full items-center gap-4 px-5 py-4 text-left active:scale-[0.99] disabled:opacity-60"
      >
        <div className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-destructive/20 text-destructive">
          <AlertTriangle className="h-8 w-8" strokeWidth={2.5} />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-lg font-bold text-destructive">
            {panicSent ? "Help is on the way" : "Need help?"}
          </p>
          <p className="mt-0.5 text-sm leading-snug text-destructive/90">
            {panicSent
              ? "Security has been notified."
              : "Tap here for emergency — security will be alerted right away."}
          </p>
        </div>
      </button>

      <PanicAlertDialog
        open={panicOpen}
        onClose={() => setPanicOpen(false)}
        onSubmit={submitPanic}
        unitLabel={membership?.unit_label}
      />

      <SectionTitle className="mt-6">Quick links</SectionTitle>
      <ResidentQuickActions actions={quickActions} />

      {nextMeeting && (
        <Link
          to="/app/governance/meetings/$meetingId"
          params={{ meetingId: nextMeeting.id }}
          className="mt-6 block"
        >
          <MobileCard className="resident-menu-row flex items-center gap-4 !px-4">
            <div className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-primary/15 text-gold">
              <Calendar className="h-7 w-7" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-sm font-medium text-muted-foreground">Upcoming meeting</div>
              <div className="truncate text-lg font-semibold">{nextMeeting.title}</div>
              <div className="text-sm text-muted-foreground">
                {formatMeetingWhen(nextMeeting.scheduled_at)}
              </div>
            </div>
            <ChevronRight className="h-6 w-6 shrink-0 text-gold" />
          </MobileCard>
        </Link>
      )}

      <SectionTitle
        className="mt-8"
        action={
          <Link to="/app/visitors" className="text-sm font-semibold text-gold">
            See all
          </Link>
        }
      >
        Who came through the gate
      </SectionTitle>
      <div className="space-y-3">
        {entries.length === 0 ? (
          <MobileCard className="!py-10 text-center">
            <Sparkles className="mx-auto h-8 w-8 text-gold" />
            <p className="mt-3 text-base text-muted-foreground">
              No gate visits recorded yet today.
            </p>
          </MobileCard>
        ) : (
          entries.map((e) => (
            <MobileCard key={e.id} className="flex items-center gap-4 !py-4">
              <div
                className={
                  "grid h-12 w-12 shrink-0 place-items-center rounded-2xl " +
                  (e.direction === "in"
                    ? "bg-success/20 text-success"
                    : "bg-muted text-muted-foreground")
                }
              >
                {e.direction === "in" ? (
                  <LogIn className="h-5 w-5" strokeWidth={2.5} />
                ) : (
                  <LogOut className="h-5 w-5" strokeWidth={2.5} />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="truncate text-base font-semibold">{e.who}</div>
                <div className="text-sm text-muted-foreground">
                  {e.direction === "in" ? "Came in" : "Left"} · Unit {e.unit}
                </div>
              </div>
              <Badge tone={e.direction === "in" ? "success" : "muted"}>
                {e.direction === "in" ? "In" : "Out"}
              </Badge>
            </MobileCard>
          ))
        )}
      </div>
    </AppShell>
  );
}
