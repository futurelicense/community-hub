import { J as jsxRuntimeExports } from "./server-73-WOzMN.mjs";
import { L as Link } from "./router-Cl2LaYqZ.mjs";
import { c as LogOut, A as AppShell, C as Card, B as Badge, b as ClipboardList, a as Button } from "./AppShell-C8IX03L8.mjs";
import { t as timeAgo } from "./format-CahzpFx_.mjs";
import { b as useVisitors } from "./useVisitors-QX7K3Iyn.mjs";
import { u as useEntries } from "./useEntries-htGq5d9C.mjs";
import { a as useIncidents } from "./useIncidents-6O1qRuTV.mjs";
import { L as LogIn, a as ShieldAlert, S as ScanLine } from "./shield-alert-BRESpcuS.mjs";
import { U as Users } from "./wrench-CoHNa1B8.mjs";
import { A as ArrowRight } from "./arrow-right-RlvZGqy8.mjs";
import "node:async_hooks";
import "node:stream";
import "node:stream/web";
import "util";
import "crypto";
import "async_hooks";
import "stream";
import "./useMutation-C5bwjhcQ.mjs";
function GuardHome() {
  const {
    data: visitors = []
  } = useVisitors();
  const {
    data: entries = []
  } = useEntries();
  const {
    data: incidents = []
  } = useIncidents();
  const openIncidents = incidents.filter((i) => i.status === "open").length;
  const today = /* @__PURE__ */ new Date();
  today.setHours(0, 0, 0, 0);
  const todayMs = today.getTime();
  const todayEntries = entries.filter((e) => e.at >= todayMs);
  const ins = todayEntries.filter((e) => e.direction === "in").length;
  const outs = todayEntries.filter((e) => e.direction === "out").length;
  const pendingVisitors = visitors.filter((v) => v.status === "pending");
  const stats = [{
    label: "Entries today",
    value: ins.toString(),
    icon: LogIn
  }, {
    label: "Exits today",
    value: outs.toString(),
    icon: LogOut
  }, {
    label: "Pending visitors",
    value: pendingVisitors.length.toString(),
    icon: Users
  }, {
    label: "Open incidents",
    value: openIncidents.toString(),
    icon: ShieldAlert
  }];
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(AppShell, { title: "Gatehouse · Gate 1", subtitle: "Security dashboard", actions: /* @__PURE__ */ jsxRuntimeExports.jsx(Link, { to: "/app/security", children: /* @__PURE__ */ jsxRuntimeExports.jsxs(Button, { children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx(ScanLine, { className: "h-4 w-4" }),
    " Open scanner"
  ] }) }), children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "grid gap-4 sm:grid-cols-2 lg:grid-cols-4", children: stats.map((s) => /* @__PURE__ */ jsxRuntimeExports.jsxs(Card, { className: "!p-5", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "grid h-9 w-9 place-items-center rounded-lg bg-primary/15 text-gold", children: /* @__PURE__ */ jsxRuntimeExports.jsx(s.icon, { className: "h-4 w-4" }) }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mt-4 font-display text-3xl", children: s.value }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mt-1 text-xs uppercase tracking-wider text-muted-foreground", children: s.label })
    ] }, s.label)) }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mt-6 grid gap-4 lg:grid-cols-3", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs(Card, { className: "lg:col-span-2", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mb-4 flex items-center justify-between", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { className: "text-lg", children: "Expected visitors" }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs(Link, { to: "/app/visitors", className: "inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-gold", children: [
            "View log ",
            /* @__PURE__ */ jsxRuntimeExports.jsx(ArrowRight, { className: "h-3 w-3" })
          ] })
        ] }),
        pendingVisitors.length === 0 ? /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "rounded-xl bg-background/50 p-6 text-center text-sm text-muted-foreground", children: "No pending visitor codes. Open the scanner to verify arrivals." }) : /* @__PURE__ */ jsxRuntimeExports.jsx("ul", { className: "space-y-3", children: pendingVisitors.slice(0, 6).map((v) => /* @__PURE__ */ jsxRuntimeExports.jsxs("li", { className: "flex items-center gap-3 rounded-xl bg-background/50 p-3", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "grid h-9 w-9 place-items-center rounded-lg bg-primary/15 text-gold", children: /* @__PURE__ */ jsxRuntimeExports.jsx(Users, { className: "h-4 w-4" }) }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0 flex-1", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "truncate text-sm font-medium", children: v.name }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "text-xs text-muted-foreground", children: [
              v.host_unit,
              " · code ",
              v.code
            ] })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(Badge, { tone: "gold", children: "Pending" })
        ] }, v.id)) })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs(Card, { children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { className: "text-lg", children: "Quick actions" }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mt-4 space-y-2", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs(Link, { to: "/app/security", className: "flex items-center gap-3 rounded-xl hairline bg-background/60 p-3 transition hover:-translate-y-0.5", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "grid h-9 w-9 place-items-center rounded-lg bg-gold-gradient text-primary-foreground shadow-glow", children: /* @__PURE__ */ jsxRuntimeExports.jsx(ScanLine, { className: "h-4 w-4" }) }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex-1 text-sm font-medium", children: "Scan QR" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx(ArrowRight, { className: "h-4 w-4 text-muted-foreground" })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs(Link, { to: "/app/visitors", className: "flex items-center gap-3 rounded-xl hairline bg-background/60 p-3 transition hover:-translate-y-0.5", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "grid h-9 w-9 place-items-center rounded-lg bg-primary/15 text-gold", children: /* @__PURE__ */ jsxRuntimeExports.jsx(ClipboardList, { className: "h-4 w-4" }) }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex-1 text-sm font-medium", children: "Visitor log" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx(ArrowRight, { className: "h-4 w-4 text-muted-foreground" })
          ] })
        ] })
      ] })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs(Card, { className: "mt-6", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mb-4 flex items-center justify-between", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { className: "text-lg", children: "Today’s gate movements" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(Badge, { tone: "success", children: "Live" })
      ] }),
      todayEntries.length === 0 ? /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "rounded-xl bg-background/50 p-6 text-center text-sm text-muted-foreground", children: "No movements yet today." }) : /* @__PURE__ */ jsxRuntimeExports.jsx("ul", { className: "divide-y divide-border", children: todayEntries.map((e) => /* @__PURE__ */ jsxRuntimeExports.jsxs("li", { className: "flex items-center gap-3 py-3", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(Badge, { tone: e.direction === "in" ? "success" : "muted", children: e.direction === "in" ? "IN" : "OUT" }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0 flex-1", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "truncate text-sm", children: e.who }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "text-xs text-muted-foreground", children: [
            e.unit,
            " · ",
            e.entry_type
          ] })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-xs text-muted-foreground", children: timeAgo(e.at) })
      ] }, e.id)) })
    ] })
  ] });
}
export {
  GuardHome as component
};
