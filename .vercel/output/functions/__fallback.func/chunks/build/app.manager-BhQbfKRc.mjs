import { J as jsxRuntimeExports } from "./server-73-WOzMN.mjs";
import { u as useAuth, f as useQuery, d as supabase, L as Link } from "./router-Cl2LaYqZ.mjs";
import { M as Megaphone, A as AppShell, C as Card, B as Badge } from "./AppShell-C8IX03L8.mjs";
import { f as formatNaira, t as timeAgo } from "./format-CahzpFx_.mjs";
import { a as useBookings } from "./useArtisans-BChH-vXs.mjs";
import { u as useEntries } from "./useEntries-htGq5d9C.mjs";
import { b as useVisitors } from "./useVisitors-QX7K3Iyn.mjs";
import { U as Users, W as Wallet, b as Wrench, c as createLucideIcon } from "./wrench-CoHNa1B8.mjs";
import { A as ArrowRight } from "./arrow-right-RlvZGqy8.mjs";
import "node:async_hooks";
import "node:stream";
import "node:stream/web";
import "util";
import "crypto";
import "async_hooks";
import "stream";
import "./useMutation-C5bwjhcQ.mjs";
const __iconNode = [
  ["path", { d: "M16 7h6v6", key: "box55l" }],
  ["path", { d: "m22 7-8.5 8.5-5-5L2 17", key: "1t1m79" }]
];
const TrendingUp = createLucideIcon("trending-up", __iconNode);
function ManagerHome() {
  const {
    estate
  } = useAuth();
  const {
    data: bookings = []
  } = useBookings();
  const {
    data: entries = []
  } = useEntries(8);
  const {
    data: visitors = []
  } = useVisitors();
  const {
    data: memberCount = 0
  } = useQuery({
    queryKey: ["member-count", estate?.id],
    enabled: Boolean(estate?.id),
    queryFn: async () => {
      const {
        count,
        error
      } = await supabase.from("estate_members").select("*", {
        count: "exact",
        head: true
      }).eq("estate_id", estate.id).eq("status", "active");
      if (error) throw error;
      return count ?? 0;
    }
  });
  const {
    data: levySummary = []
  } = useQuery({
    queryKey: ["levy-summary", estate?.id],
    enabled: Boolean(estate?.id),
    queryFn: async () => {
      const {
        data,
        error
      } = await supabase.rpc("estate_levy_collection_summary");
      if (error) throw error;
      return data ?? [];
    }
  });
  const stats = [{
    label: "Members",
    value: memberCount.toString(),
    icon: Users,
    trend: "Active"
  }, {
    label: "Levies collected",
    value: formatNaira(levySummary.reduce((s, l) => s + Number(l.collected), 0)),
    icon: Wallet,
    trend: `${levySummary.reduce((s, l) => s + l.payment_count, 0)} payments`
  }, {
    label: "Visitors (all)",
    value: visitors.length.toString(),
    icon: Megaphone,
    trend: "Estate"
  }, {
    label: "Artisan jobs",
    value: bookings.length.toString(),
    icon: Wrench,
    trend: "Live"
  }];
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(AppShell, { title: "Estate operations", subtitle: `${estate?.name ?? "Estate"} · ${estate?.city ?? ""}`, children: [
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
          /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { className: "text-lg", children: "Configured levies" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(TrendingUp, { className: "h-4 w-4 text-gold" })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "space-y-3", children: levySummary.length === 0 ? /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-sm text-muted-foreground", children: "No levies configured for this estate yet." }) : levySummary.map((l) => {
          const target = Number(l.target);
          const collected = Number(l.collected);
          const pct = target > 0 ? Math.min(100, Math.round(collected / target * 100)) : 0;
          return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "rounded-xl bg-background/50 p-4 hairline", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between text-sm", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "font-medium", children: l.name }),
              /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "text-muted-foreground", children: [
                pct,
                "%"
              ] })
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mt-2 h-1.5 overflow-hidden rounded-full bg-muted", children: /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "h-full rounded-full bg-gold-gradient", style: {
              width: `${pct}%`
            } }) }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mt-2 flex justify-between text-xs text-muted-foreground", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { children: [
                formatNaira(collected),
                " collected · ",
                l.payment_count,
                " paid"
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { children: [
                formatNaira(target),
                " target"
              ] })
            ] })
          ] }, l.id);
        }) })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs(Card, { children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { className: "text-lg", children: "Quick links" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mt-4 space-y-2", children: [{
          to: "/app/visitors",
          label: "Access log"
        }, {
          to: "/app/security",
          label: "Gate scanner"
        }, {
          to: "/app/wallet",
          label: "Levies overview"
        }].map((l) => /* @__PURE__ */ jsxRuntimeExports.jsxs(Link, { to: l.to, className: "flex items-center gap-3 rounded-xl hairline bg-background/60 p-3 text-sm hover:text-gold", children: [
          l.label,
          /* @__PURE__ */ jsxRuntimeExports.jsx(ArrowRight, { className: "ml-auto h-3 w-3" })
        ] }, l.to)) })
      ] })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs(Card, { className: "mt-6", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { className: "text-lg", children: "Recent gate activity" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("ul", { className: "mt-4 divide-y divide-border", children: entries.map((e) => /* @__PURE__ */ jsxRuntimeExports.jsxs("li", { className: "flex items-center gap-3 py-3", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(Badge, { tone: e.direction === "in" ? "success" : "muted", children: e.direction.toUpperCase() }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex-1 text-sm", children: e.who }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-xs text-muted-foreground", children: timeAgo(e.at) })
      ] }, e.id)) })
    ] })
  ] });
}
export {
  ManagerHome as component
};
