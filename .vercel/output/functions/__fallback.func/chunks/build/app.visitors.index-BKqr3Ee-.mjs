import { J as jsxRuntimeExports } from "./server-73-WOzMN.mjs";
import { u as useAuth, L as Link } from "./router-Cl2LaYqZ.mjs";
import { A as AppShell, C as Card, a as Button, B as Badge } from "./AppShell-C8IX03L8.mjs";
import { t as timeAgo } from "./format-CahzpFx_.mjs";
import { b as useVisitors } from "./useVisitors-QX7K3Iyn.mjs";
import { Q as QrCode } from "./qr-code-DB84WfKX.mjs";
import { P as Plus } from "./plus-DAZmOqIB.mjs";
import { c as createLucideIcon } from "./wrench-CoHNa1B8.mjs";
import { C as Car } from "./car-CgMdsjgv.mjs";
import { C as Clock } from "./clock-C8yeFXrC.mjs";
import "node:async_hooks";
import "node:stream";
import "node:stream/web";
import "util";
import "crypto";
import "async_hooks";
import "stream";
import "./useMutation-C5bwjhcQ.mjs";
const __iconNode = [
  [
    "path",
    {
      d: "M13.832 16.568a1 1 0 0 0 1.213-.303l.355-.465A2 2 0 0 1 17 15h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2A18 18 0 0 1 2 4a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2v3a2 2 0 0 1-.8 1.6l-.468.351a1 1 0 0 0-.292 1.233 14 14 0 0 0 6.392 6.384",
      key: "9njp5v"
    }
  ]
];
const Phone = createLucideIcon("phone", __iconNode);
function VisitorsList() {
  const {
    data: visitors = [],
    isLoading
  } = useVisitors();
  const {
    role
  } = useAuth();
  return /* @__PURE__ */ jsxRuntimeExports.jsx(AppShell, { title: "Visitors", subtitle: "Invite visitors and track gate activity in real time.", actions: role === "resident" ? /* @__PURE__ */ jsxRuntimeExports.jsx(Link, { to: "/app/visitors/new", children: /* @__PURE__ */ jsxRuntimeExports.jsxs(Button, { children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx(Plus, { className: "h-4 w-4" }),
    " New visitor"
  ] }) }) : null, children: isLoading ? /* @__PURE__ */ jsxRuntimeExports.jsx(Card, { className: "!p-12 text-center text-sm text-muted-foreground", children: "Loading visitors…" }) : visitors.length === 0 ? /* @__PURE__ */ jsxRuntimeExports.jsxs(Card, { className: "!p-12 text-center", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-primary/15 text-gold", children: /* @__PURE__ */ jsxRuntimeExports.jsx(QrCode, { className: "h-6 w-6" }) }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { className: "mt-4 font-display text-2xl", children: "No visitor invites yet" }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "mt-2 text-sm text-muted-foreground", children: "Generate a one-time QR code that security scans at the gate." }),
    role === "resident" && /* @__PURE__ */ jsxRuntimeExports.jsx(Link, { to: "/app/visitors/new", children: /* @__PURE__ */ jsxRuntimeExports.jsxs(Button, { className: "mt-6", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(Plus, { className: "h-4 w-4" }),
      " Create invite"
    ] }) })
  ] }) : /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "grid gap-3", children: visitors.map((v) => /* @__PURE__ */ jsxRuntimeExports.jsx(Card, { className: "!p-4", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-wrap items-center gap-4", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "grid h-12 w-12 place-items-center rounded-xl bg-primary/15 text-gold", children: /* @__PURE__ */ jsxRuntimeExports.jsx(QrCode, { className: "h-5 w-5" }) }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex-1", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "font-medium", children: v.name }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(Badge, { tone: v.status === "arrived" ? "success" : v.status === "exited" ? "muted" : "gold", children: v.status === "pending" ? "Awaiting arrival" : v.status === "arrived" ? "On premises" : "Exited" })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mt-1 flex flex-wrap gap-3 text-xs text-muted-foreground", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "inline-flex items-center gap-1", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(Phone, { className: "h-3 w-3" }),
          " ",
          v.phone
        ] }),
        v.vehicle && /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "inline-flex items-center gap-1", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(Car, { className: "h-3 w-3" }),
          " ",
          v.vehicle
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "inline-flex items-center gap-1", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(Clock, { className: "h-3 w-3" }),
          " Created ",
          timeAgo(v.created_at)
        ] })
      ] })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "text-right", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "font-mono text-lg tracking-[0.3em] text-gold", children: v.code }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "text-xs text-muted-foreground", children: [
        "Host · ",
        v.host_unit
      ] })
    ] })
  ] }) }, v.id)) }) });
}
export {
  VisitorsList as component
};
