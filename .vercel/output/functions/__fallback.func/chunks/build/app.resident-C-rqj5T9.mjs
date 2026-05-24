import { J as jsxRuntimeExports } from "./server-73-WOzMN.mjs";
import { u as useAuth, L as Link } from "./router-Cl2LaYqZ.mjs";
import { A as AppShell, C as Card, B as Badge, M as Megaphone, a as Button } from "./AppShell-C8IX03L8.mjs";
import { f as formatNaira, t as timeAgo } from "./format-CahzpFx_.mjs";
import { b as useReportIncident } from "./useIncidents-6O1qRuTV.mjs";
import { b as useWallet } from "./useWallet-CP-cRLj2.mjs";
import { b as useVisitors } from "./useVisitors-QX7K3Iyn.mjs";
import { a as useBookings } from "./useArtisans-BChH-vXs.mjs";
import { u as useCart } from "./useMarketplace-LxSOhj-I.mjs";
import { u as useEntries } from "./useEntries-htGq5d9C.mjs";
import { W as Wallet, U as Users, b as Wrench, a as ShoppingBag } from "./wrench-CoHNa1B8.mjs";
import { Q as QrCode } from "./qr-code-DB84WfKX.mjs";
import { A as ArrowRight } from "./arrow-right-RlvZGqy8.mjs";
import { B as Bell } from "./bell-BgZefhuw.mjs";
import { T as TriangleAlert } from "./triangle-alert-DxUO4u6f.mjs";
import "node:async_hooks";
import "node:stream";
import "node:stream/web";
import "util";
import "crypto";
import "async_hooks";
import "stream";
import "./useMutation-C5bwjhcQ.mjs";
function ResidentHome() {
  const {
    profile,
    estate,
    membership
  } = useAuth();
  const reportIncident = useReportIncident();
  const {
    data: wallet
  } = useWallet();
  const {
    data: visitors = []
  } = useVisitors();
  const {
    data: bookings = []
  } = useBookings();
  const {
    data: cart = []
  } = useCart();
  const {
    data: entries = []
  } = useEntries(5);
  const name = profile?.full_name?.split(" ")[0] ?? "Resident";
  const stats = [{
    label: "Wallet balance",
    value: formatNaira(wallet?.balance ?? 0),
    icon: Wallet,
    trend: "Live"
  }, {
    label: "Active visitors",
    value: visitors.filter((v) => v.status !== "exited").length.toString(),
    icon: Users,
    trend: "Today"
  }, {
    label: "Open bookings",
    value: bookings.filter((b) => b.status !== "completed").length.toString(),
    icon: Wrench,
    trend: "Live"
  }, {
    label: "Cart items",
    value: cart.reduce((s, i) => s + i.qty, 0).toString(),
    icon: ShoppingBag,
    trend: "Marketplace"
  }];
  const quickActions = [{
    to: "/app/visitors/new",
    icon: QrCode,
    label: "New visitor QR",
    tone: "gold"
  }, {
    to: "/app/wallet",
    icon: Wallet,
    label: "Pay levy",
    tone: "muted"
  }, {
    to: "/app/marketplace",
    icon: ShoppingBag,
    label: "Order essentials",
    tone: "muted"
  }, {
    to: "/app/artisans",
    icon: Wrench,
    label: "Book artisan",
    tone: "muted"
  }, {
    to: "/app/complaints",
    icon: Megaphone,
    label: "File complaint",
    tone: "muted"
  }];
  const triggerPanic = async () => {
    if (!confirm("Send emergency PANIC alert to estate security?")) return;
    await reportIncident.mutateAsync({
      incidentType: "panic",
      title: "Resident PANIC",
      description: `Emergency alert from ${membership?.unit_label ?? "resident unit"}.`,
      location: membership?.unit_label ?? void 0
    });
    alert("Panic alert sent. Security has been notified.");
  };
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(AppShell, { title: `Welcome back, ${name}`, subtitle: `${membership?.unit_label ?? "—"} · ${estate?.name ?? "Estate"}`, actions: /* @__PURE__ */ jsxRuntimeExports.jsxs(Button, { variant: "danger", onClick: triggerPanic, disabled: reportIncident.isPending, children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx(TriangleAlert, { className: "h-4 w-4" }),
    " Panic"
  ] }), children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "grid gap-4 sm:grid-cols-2 lg:grid-cols-4", children: stats.map((s) => /* @__PURE__ */ jsxRuntimeExports.jsxs(Card, { className: "!p-5", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-start justify-between", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "grid h-9 w-9 place-items-center rounded-lg bg-primary/15 text-gold", children: /* @__PURE__ */ jsxRuntimeExports.jsx(s.icon, { className: "h-4 w-4" }) }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(Badge, { tone: "muted", children: s.trend })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mt-4 font-display text-3xl", children: s.value }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mt-1 text-xs uppercase tracking-wider text-muted-foreground", children: s.label })
    ] }, s.label)) }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mt-6 grid gap-4 lg:grid-cols-3", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs(Card, { className: "lg:col-span-2", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mb-4 flex items-center justify-between", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { className: "text-lg", children: "Quick actions" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-xs text-muted-foreground", children: "Most used" })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "grid gap-3 sm:grid-cols-2 lg:grid-cols-3", children: quickActions.map((a) => /* @__PURE__ */ jsxRuntimeExports.jsxs(Link, { to: a.to, className: "group flex items-center gap-3 rounded-xl hairline bg-background/60 p-4 transition hover:-translate-y-0.5 hover:shadow-card", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "grid h-10 w-10 place-items-center rounded-lg " + (a.tone === "gold" ? "bg-gold-gradient text-primary-foreground shadow-glow" : "bg-primary/15 text-gold"), children: /* @__PURE__ */ jsxRuntimeExports.jsx(a.icon, { className: "h-4 w-4" }) }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex-1 text-sm font-medium", children: a.label }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(ArrowRight, { className: "h-4 w-4 text-muted-foreground transition group-hover:translate-x-0.5 group-hover:text-gold" })
        ] }, a.to)) })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs(Card, { children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mb-4 flex items-center justify-between", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { className: "text-lg", children: "Live activity" }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "inline-flex items-center gap-1.5 text-xs text-muted-foreground", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "h-1.5 w-1.5 animate-pulse rounded-full bg-success" }),
            " Gate 1"
          ] })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("ul", { className: "space-y-3", children: entries.map((e) => /* @__PURE__ */ jsxRuntimeExports.jsxs("li", { className: "flex items-start gap-3 rounded-xl bg-background/50 p-3", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-primary/15 text-gold", children: /* @__PURE__ */ jsxRuntimeExports.jsx(Bell, { className: "h-4 w-4" }) }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0 flex-1", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "truncate text-sm", children: e.who }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "text-xs text-muted-foreground", children: [
              e.direction === "in" ? "Entered" : "Exited",
              " · ",
              e.unit
            ] })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-xs text-muted-foreground", children: timeAgo(e.at) })
        ] }, e.id)) }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(Link, { to: "/app/visitors", className: "mt-4 inline-flex items-center gap-1 text-xs text-gold hover:underline", children: "View all gate activity →" })
      ] })
    ] })
  ] });
}
export {
  ResidentHome as component
};
