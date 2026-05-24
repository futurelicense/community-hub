import { J as jsxRuntimeExports } from "./server-73-WOzMN.mjs";
import { L as Link } from "./router-Cl2LaYqZ.mjs";
import { A as ArrowRight } from "./arrow-right-RlvZGqy8.mjs";
import { B as Building2, S as ShieldCheck, a as ShoppingBag, b as Wrench, W as Wallet, U as Users, K as KeyRound, c as createLucideIcon } from "./wrench-CoHNa1B8.mjs";
import { Q as QrCode } from "./qr-code-DB84WfKX.mjs";
import { H as House } from "./house-CFxOiT3T.mjs";
import { B as Bell } from "./bell-BgZefhuw.mjs";
import "node:async_hooks";
import "node:stream";
import "node:stream/web";
import "util";
import "crypto";
import "async_hooks";
import "stream";
const __iconNode$4 = [
  [
    "path",
    {
      d: "M22 12h-2.48a2 2 0 0 0-1.93 1.46l-2.35 8.36a.25.25 0 0 1-.48 0L9.24 2.18a.25.25 0 0 0-.48 0l-2.35 8.36A2 2 0 0 1 4.49 12H2",
      key: "169zse"
    }
  ]
];
const Activity = createLucideIcon("activity", __iconNode$4);
const __iconNode$3 = [
  ["circle", { cx: "18.5", cy: "17.5", r: "3.5", key: "15x4ox" }],
  ["circle", { cx: "5.5", cy: "17.5", r: "3.5", key: "1noe27" }],
  ["circle", { cx: "15", cy: "5", r: "1", key: "19l28e" }],
  ["path", { d: "M12 17.5V14l-3-3 4-3 2 3h2", key: "1npguv" }]
];
const Bike = createLucideIcon("bike", __iconNode$3);
const __iconNode$2 = [
  ["path", { d: "M3 3v16a2 2 0 0 0 2 2h16", key: "c24i48" }],
  ["path", { d: "m19 9-5 5-4-4-3 3", key: "2osh9i" }]
];
const ChartLine = createLucideIcon("chart-line", __iconNode$2);
const __iconNode$1 = [
  ["circle", { cx: "12", cy: "12", r: "10", key: "1mglay" }],
  ["path", { d: "m9 12 2 2 4-4", key: "dzmm74" }]
];
const CircleCheck = createLucideIcon("circle-check", __iconNode$1);
const __iconNode = [
  [
    "path",
    {
      d: "M11.017 2.814a1 1 0 0 1 1.966 0l1.051 5.558a2 2 0 0 0 1.594 1.594l5.558 1.051a1 1 0 0 1 0 1.966l-5.558 1.051a2 2 0 0 0-1.594 1.594l-1.051 5.558a1 1 0 0 1-1.966 0l-1.051-5.558a2 2 0 0 0-1.594-1.594l-5.558-1.051a1 1 0 0 1 0-1.966l5.558-1.051a2 2 0 0 0 1.594-1.594z",
      key: "1s2grr"
    }
  ],
  ["path", { d: "M20 2v4", key: "1rf3ol" }],
  ["path", { d: "M22 4h-4", key: "gwowj6" }],
  ["circle", { cx: "4", cy: "20", r: "2", key: "6kqj1y" }]
];
const Sparkles = createLucideIcon("sparkles", __iconNode);
const heroImage = "/assets/hero-estate-DyyTS55n.jpg";
const modules = [
  { icon: Building2, name: "Estate Operations", desc: "Digitize admin, levies, complaints, notices, and facility workflows." },
  { icon: House, name: "Resident Experience", desc: "One home for visitors, deliveries, payments, services and alerts." },
  { icon: ShieldCheck, name: "Security & Access", desc: "QR access, vehicle logs, panic alerts and full traceability." },
  { icon: ShoppingBag, name: "Community Commerce", desc: "Estate-native marketplace for groceries, gas, food, essentials." },
  { icon: Bike, name: "Private Delivery", desc: "Verified riders with controlled gate access and live tracking." },
  { icon: Wrench, name: "Verified Artisans", desc: "Trusted plumbers, electricians, AC techs — booked in seconds." },
  { icon: Wallet, name: "Payments & Wallet", desc: "Levies, marketplace, artisans and settlements, all in one wallet." },
  { icon: ChartLine, name: "Real Estate Intelligence", desc: "Housing advisory, affordability and investment insights." }
];
const workflows = [
  { step: "01", title: "Resident invited", body: "Estate sends a secure invite. OTP verify, add household, vehicles and staff." },
  { step: "02", title: "Visitor arrives", body: "Resident generates a QR. Security scans at the gate. Entry is logged in real time." },
  { step: "03", title: "Order is placed", body: "Marketplace dispatches a verified rider with a temporary estate access pass." },
  { step: "04", title: "Issue resolved", body: "Complaints routed to staff or artisans, tracked end-to-end with receipts." }
];
const dashboards = [
  { label: "Resident", items: ["Visitors", "Deliveries", "Marketplace", "Wallet", "Panic"] },
  { label: "Estate Admin", items: ["Residents", "Levies", "Security", "Complaints", "Analytics"] },
  { label: "Security", items: ["QR Scanner", "Visitor Log", "Delivery Access", "Incidents", "Panic"] },
  { label: "Vendor", items: ["Products", "Orders", "Revenue", "Inventory", "Settlements"] },
  { label: "Artisan", items: ["Jobs", "Bookings", "Ratings", "Earnings", "Access Pass"] },
  { label: "Delivery", items: ["Assigned", "Pickups", "Access", "Completion", "Earnings"] }
];
function Logo() {
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "grid h-8 w-8 place-items-center rounded-lg bg-gold-gradient text-primary-foreground shadow-glow", children: /* @__PURE__ */ jsxRuntimeExports.jsx(KeyRound, { className: "h-4 w-4", strokeWidth: 2.5 }) }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "text-lg font-semibold tracking-tight", children: [
      "Thumb",
      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-gold", children: "It" })
    ] })
  ] });
}
function Nav() {
  return /* @__PURE__ */ jsxRuntimeExports.jsx("header", { className: "fixed top-0 left-0 right-0 z-50", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mx-auto mt-4 flex max-w-6xl items-center justify-between rounded-full glass px-5 py-2.5", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx(Logo, {}),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("nav", { className: "hidden items-center gap-7 text-sm text-muted-foreground md:flex", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("a", { href: "#modules", className: "hover:text-foreground transition", children: "Platform" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("a", { href: "#workflows", className: "hover:text-foreground transition", children: "Workflows" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("a", { href: "#dashboards", className: "hover:text-foreground transition", children: "Dashboards" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("a", { href: "#mvp", className: "hover:text-foreground transition", children: "MVP" })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs(
      Link,
      {
        to: "/login",
        className: "inline-flex items-center gap-1.5 rounded-full bg-gold-gradient px-4 py-2 text-sm font-medium text-primary-foreground shadow-glow hover:brightness-110 transition",
        children: [
          "Launch app ",
          /* @__PURE__ */ jsxRuntimeExports.jsx(ArrowRight, { className: "h-3.5 w-3.5" })
        ]
      }
    )
  ] }) });
}
function Hero() {
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("section", { className: "relative overflow-hidden pt-36 pb-24", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "pointer-events-none absolute inset-0 dot-grid opacity-20 [mask-image:radial-gradient(ellipse_at_top,black,transparent_70%)]" }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mx-auto grid max-w-6xl gap-12 px-6 lg:grid-cols-[1.1fr_1fr] lg:items-center", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "inline-flex items-center gap-2 rounded-full hairline bg-card/50 px-3 py-1 text-xs text-muted-foreground", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(Sparkles, { className: "h-3.5 w-3.5 text-gold" }),
          "The Operating System for Modern Residential Communities"
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("h1", { className: "mt-6 text-5xl leading-[1.05] sm:text-6xl lg:text-7xl", children: [
          "Connected living.",
          /* @__PURE__ */ jsxRuntimeExports.jsx("br", {}),
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-gold-gradient", children: "Smarter communities." })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "mt-6 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg", children: "ThumbIt unifies estate operations, resident life, secure access, community commerce, verified artisans, delivery fulfillment, payments and real estate intelligence — into one seamless ecosystem." }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mt-8 flex flex-wrap items-center gap-3", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs(
            Link,
            {
              to: "/login",
              className: "inline-flex items-center gap-2 rounded-full bg-gold-gradient px-5 py-3 text-sm font-medium text-primary-foreground shadow-glow hover:brightness-110 transition",
              children: [
                "Sign in ",
                /* @__PURE__ */ jsxRuntimeExports.jsx(ArrowRight, { className: "h-4 w-4" })
              ]
            }
          ),
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            Link,
            {
              to: "/onboarding/estate",
              className: "inline-flex items-center gap-2 rounded-full hairline px-5 py-3 text-sm text-foreground hover:bg-card transition",
              children: "Onboard your estate"
            }
          )
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mt-10 grid max-w-md grid-cols-3 gap-6", children: [
          { k: "8", v: "Core modules" },
          { k: "10+", v: "User types" },
          { k: "1", v: "Ecosystem" }
        ].map((s) => /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "font-display text-3xl text-gold", children: s.k }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-xs uppercase tracking-wider text-muted-foreground", children: s.v })
        ] }, s.v)) })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "relative", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "relative overflow-hidden rounded-3xl hairline shadow-card", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("img", { src: heroImage, alt: "Modern residential estate at dusk", className: "h-[520px] w-full object-cover" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "absolute inset-0 bg-gradient-to-t from-background via-background/30 to-transparent" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "absolute left-5 top-5 glass rounded-2xl p-3 shadow-card", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2.5", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "grid h-9 w-9 place-items-center rounded-lg bg-success/15 text-success", children: /* @__PURE__ */ jsxRuntimeExports.jsx(QrCode, { className: "h-4 w-4" }) }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-xs text-muted-foreground", children: "Visitor verified" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-sm font-medium", children: "Block C · Gate 1" })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "ml-2 inline-flex h-2 w-2 animate-pulse rounded-full bg-success" })
        ] }) }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "absolute right-5 top-28 glass rounded-2xl p-3 shadow-card", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2.5", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "grid h-9 w-9 place-items-center rounded-lg bg-primary/15 text-gold", children: /* @__PURE__ */ jsxRuntimeExports.jsx(Bike, { className: "h-4 w-4" }) }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-xs text-muted-foreground", children: "Delivery en route" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-sm font-medium", children: "ETA 4 min" })
          ] })
        ] }) }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "absolute bottom-5 left-5 right-5 glass rounded-2xl p-4 shadow-card", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-xs uppercase tracking-wider text-muted-foreground", children: "Estate wallet" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "font-display text-2xl text-foreground", children: "₦ 248,500.00" })
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "text-right", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-xs text-muted-foreground", children: "This month" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-sm font-medium text-success", children: "+ 12.4%" })
            ] })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mt-3 grid grid-cols-3 gap-2 text-xs", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "rounded-lg bg-background/60 px-2 py-1.5 text-center", children: "Levies" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "rounded-lg bg-background/60 px-2 py-1.5 text-center", children: "Marketplace" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "rounded-lg bg-background/60 px-2 py-1.5 text-center", children: "Artisans" })
          ] })
        ] })
      ] }) })
    ] })
  ] });
}
function Modules() {
  return /* @__PURE__ */ jsxRuntimeExports.jsx("section", { id: "modules", className: "relative py-24", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mx-auto max-w-6xl px-6", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-end justify-between gap-6", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-xs uppercase tracking-[0.2em] text-gold", children: "The platform" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { className: "mt-3 text-4xl sm:text-5xl", children: "One ecosystem. Every workflow." })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "hidden max-w-sm text-sm text-muted-foreground md:block", children: "Eight purpose-built modules that turn fragmented estate life into a single, intelligent operating system." })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4", children: modules.map(({ icon: Icon, name, desc }) => /* @__PURE__ */ jsxRuntimeExports.jsxs(
      "div",
      {
        className: "group relative overflow-hidden rounded-2xl hairline bg-card p-5 transition hover:-translate-y-0.5 hover:shadow-card",
        children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "absolute -right-8 -top-8 h-24 w-24 rounded-full bg-primary/10 blur-2xl transition group-hover:bg-primary/20" }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "relative", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "grid h-10 w-10 place-items-center rounded-xl bg-gold-gradient text-primary-foreground shadow-glow", children: /* @__PURE__ */ jsxRuntimeExports.jsx(Icon, { className: "h-5 w-5", strokeWidth: 2.2 }) }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("h3", { className: "mt-4 text-lg text-foreground", children: name }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "mt-1.5 text-sm leading-relaxed text-muted-foreground", children: desc })
          ] })
        ]
      },
      name
    )) })
  ] }) });
}
function Workflows() {
  return /* @__PURE__ */ jsxRuntimeExports.jsx("section", { id: "workflows", className: "relative py-24", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mx-auto max-w-6xl px-6", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "max-w-2xl", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-xs uppercase tracking-[0.2em] text-gold", children: "End-to-end workflows" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { className: "mt-3 text-4xl sm:text-5xl", children: "From the gate to the wallet." }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "mt-4 text-muted-foreground", children: "Every resident, admin, security officer, vendor, artisan and rider operates on the same connected rails — with receipts, audit logs and live status at every step." })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mt-12 grid gap-4 md:grid-cols-2 lg:grid-cols-4", children: workflows.map((w) => /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "rounded-2xl hairline bg-card p-6", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "font-display text-3xl text-gold", children: w.step }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mt-3 text-lg", children: w.title }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "mt-2 text-sm text-muted-foreground", children: w.body })
    ] }, w.step)) }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mt-10 grid gap-6 rounded-3xl hairline bg-card p-6 lg:grid-cols-[1fr_1.2fr] lg:p-10", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "inline-flex items-center gap-2 rounded-full bg-primary/15 px-3 py-1 text-xs text-gold", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(Activity, { className: "h-3.5 w-3.5" }),
          " Live workflow"
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("h3", { className: "mt-4 text-3xl", children: "Visitor access in under 8 seconds" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "mt-3 text-muted-foreground", children: "Residents invite. ThumbIt issues a single-use QR. Security scans. The entry logs itself — and the resident gets pinged the moment their guest arrives." }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mt-6 space-y-2.5", children: [
          "Invite generated with name, vehicle & time window",
          "Single-use QR delivered via SMS / WhatsApp",
          "Security scans at the gate — instant verify",
          "Resident receives arrival ping with timestamp",
          "Exit auto-logged. Audit trail stored."
        ].map((t) => /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-start gap-2.5 text-sm", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(CircleCheck, { className: "mt-0.5 h-4 w-4 shrink-0 text-success" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-muted-foreground", children: t })
        ] }, t)) })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "rounded-2xl bg-background/50 p-5 hairline", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between border-b border-border pb-3", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2 text-sm", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "inline-flex h-2 w-2 animate-pulse rounded-full bg-success" }),
            "Live activity · Gate 1"
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(Bell, { className: "h-4 w-4 text-muted-foreground" })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("ul", { className: "mt-4 space-y-3", children: [
          { icon: QrCode, t: "Visitor verified · Adaeze J.", s: "Block C · 14:02", c: "success" },
          { icon: Bike, t: "Rider entered · MarketGo #284", s: "Order #91823 · 13:58", c: "gold" },
          { icon: Wrench, t: "Artisan dispatched · AC repair", s: "Unit 14B · ETA 22 min", c: "gold" },
          { icon: ShieldCheck, t: "Vehicle logged · LSR-442-XY", s: "Resident · 13:41", c: "muted" },
          { icon: Users, t: "Household member added", s: "Unit 7A · 13:30", c: "muted" }
        ].map((row, i) => /* @__PURE__ */ jsxRuntimeExports.jsxs("li", { className: "flex items-center gap-3 rounded-xl bg-card/60 p-3", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            "div",
            {
              className: "grid h-9 w-9 place-items-center rounded-lg " + (row.c === "success" ? "bg-success/15 text-success" : row.c === "gold" ? "bg-primary/15 text-gold" : "bg-muted text-muted-foreground"),
              children: /* @__PURE__ */ jsxRuntimeExports.jsx(row.icon, { className: "h-4 w-4" })
            }
          ),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex-1", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-sm", children: row.t }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-xs text-muted-foreground", children: row.s })
          ] })
        ] }, i)) })
      ] })
    ] })
  ] }) });
}
function Dashboards() {
  return /* @__PURE__ */ jsxRuntimeExports.jsx("section", { id: "dashboards", className: "relative py-24", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mx-auto max-w-6xl px-6", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-xs uppercase tracking-[0.2em] text-gold", children: "Built for everyone in the estate" }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { className: "mt-3 max-w-2xl text-4xl sm:text-5xl", children: "A dashboard for every role." }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3", children: dashboards.map((d) => /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "rounded-2xl hairline bg-card p-6", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-lg", children: d.label }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-xs text-muted-foreground", children: "Dashboard" })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("ul", { className: "mt-4 space-y-2", children: d.items.map((i) => /* @__PURE__ */ jsxRuntimeExports.jsxs("li", { className: "flex items-center justify-between rounded-lg bg-background/60 px-3 py-2 text-sm", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-muted-foreground", children: i }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(ArrowRight, { className: "h-3.5 w-3.5 text-gold/70" })
      ] }, i)) })
    ] }, d.label)) })
  ] }) });
}
function MVP() {
  const items = [
    "Estate onboarding",
    "Resident onboarding",
    "Visitor access",
    "Levy payments",
    "Complaint management",
    "Marketplace orders",
    "Artisan booking",
    "Delivery access"
  ];
  return /* @__PURE__ */ jsxRuntimeExports.jsx("section", { id: "mvp", className: "relative py-24", children: /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mx-auto max-w-6xl px-6", children: /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "overflow-hidden rounded-3xl hairline bg-card p-10 shadow-card", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "grid gap-10 lg:grid-cols-[1fr_1.2fr]", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-xs uppercase tracking-[0.2em] text-gold", children: "MVP scope" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { className: "mt-3 text-4xl", children: "Launch-ready, day one." }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "mt-4 text-muted-foreground", children: "Eight production-ready flows that turn any estate into a fully operational digital community." }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs(
        Link,
        {
          to: "/onboarding/estate",
          className: "mt-6 inline-flex items-center gap-2 rounded-full bg-gold-gradient px-5 py-3 text-sm font-medium text-primary-foreground shadow-glow hover:brightness-110 transition",
          children: [
            "Onboard your estate ",
            /* @__PURE__ */ jsxRuntimeExports.jsx(ArrowRight, { className: "h-4 w-4" })
          ]
        }
      )
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "grid grid-cols-2 gap-3 sm:grid-cols-2", children: items.map((it, i) => /* @__PURE__ */ jsxRuntimeExports.jsxs(
      "div",
      {
        className: "flex items-center gap-3 rounded-xl bg-background/60 p-3 hairline",
        children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "grid h-8 w-8 place-items-center rounded-lg bg-primary/15 text-gold font-display", children: String(i + 1).padStart(2, "0") }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-sm", children: it })
        ]
      },
      it
    )) })
  ] }) }) }) });
}
function Footer() {
  return /* @__PURE__ */ jsxRuntimeExports.jsx("footer", { className: "border-t border-border/60 py-10", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 px-6 sm:flex-row sm:items-center", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-3", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(Logo, {}),
      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-sm text-muted-foreground", children: "· Connected living. Smarter communities." })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "text-xs text-muted-foreground", children: [
      "© ",
      (/* @__PURE__ */ new Date()).getFullYear(),
      " ThumbIt. All rights reserved."
    ] })
  ] }) });
}
function ThumbItLanding() {
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("main", { className: "min-h-screen", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx(Nav, {}),
    /* @__PURE__ */ jsxRuntimeExports.jsx(Hero, {}),
    /* @__PURE__ */ jsxRuntimeExports.jsx(Modules, {}),
    /* @__PURE__ */ jsxRuntimeExports.jsx(Workflows, {}),
    /* @__PURE__ */ jsxRuntimeExports.jsx(Dashboards, {}),
    /* @__PURE__ */ jsxRuntimeExports.jsx(MVP, {}),
    /* @__PURE__ */ jsxRuntimeExports.jsx(Footer, {})
  ] });
}
const SplitComponent = ThumbItLanding;
export {
  SplitComponent as component
};
