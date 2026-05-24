import { S as reactExports, J as jsxRuntimeExports } from "./server-73-WOzMN.mjs";
import { A as AppShell, C as Card, B as Badge, a as Button, X, L as Label, I as Input } from "./AppShell-C8IX03L8.mjs";
import { f as formatNaira, t as timeAgo } from "./format-CahzpFx_.mjs";
import { u as useArtisans, a as useBookings, b as useCreateBooking } from "./useArtisans-BChH-vXs.mjs";
import { C as Check } from "./check-lu_dMkah.mjs";
import { b as Wrench, c as createLucideIcon } from "./wrench-CoHNa1B8.mjs";
import { C as Clock } from "./clock-C8yeFXrC.mjs";
import { M as MapPin } from "./map-pin-DM679Cd_.mjs";
import "node:async_hooks";
import "node:stream";
import "node:stream/web";
import "util";
import "crypto";
import "async_hooks";
import "stream";
import "./router-Cl2LaYqZ.mjs";
import "./useMutation-C5bwjhcQ.mjs";
const __iconNode$1 = [
  [
    "path",
    {
      d: "M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.123 2.123 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.123 2.123 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.122 2.122 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.122 2.122 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.122 2.122 0 0 0 1.597-1.16z",
      key: "r04s7s"
    }
  ]
];
const Star = createLucideIcon("star", __iconNode$1);
const __iconNode = [
  [
    "path",
    {
      d: "M4 14a1 1 0 0 1-.78-1.63l9.9-10.2a.5.5 0 0 1 .86.46l-1.92 6.02A1 1 0 0 0 13 10h7a1 1 0 0 1 .78 1.63l-9.9 10.2a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14z",
      key: "1xq2db"
    }
  ]
];
const Zap = createLucideIcon("zap", __iconNode);
const CATEGORIES = ["All", "Plumbing", "Electrical", "AC Repair", "Cleaning", "Carpentry", "Painting", "Locksmith"];
function ArtisansPage() {
  const {
    data: artisans = [],
    isLoading
  } = useArtisans();
  const {
    data: bookings = []
  } = useBookings();
  const createBooking = useCreateBooking();
  const [cat, setCat] = reactExports.useState("All");
  const [emergency, setEmergency] = reactExports.useState(false);
  const [selected, setSelected] = reactExports.useState(null);
  const [description, setDescription] = reactExports.useState("");
  const [when, setWhen] = reactExports.useState(new Date(Date.now() + 1e3 * 60 * 60 * 2).toISOString().slice(0, 16));
  const [success, setSuccess] = reactExports.useState(null);
  const filtered = artisans.filter((a) => (cat === "All" || a.category === cat) && (!emergency || a.emergency));
  const book = async () => {
    if (!selected) return;
    await createBooking.mutateAsync({
      artisanId: selected.id,
      description,
      scheduledFor: when
    });
    setSelected(null);
    setDescription("");
    setSuccess(`${selected.name} has been notified. ETA ${selected.eta ?? "soon"}.`);
    setTimeout(() => setSuccess(null), 4e3);
  };
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(AppShell, { title: "Verified artisans", subtitle: "Trusted plumbers, electricians, AC techs and more — booked in seconds.", children: [
    success && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mb-6 flex items-center gap-3 rounded-2xl bg-success/10 p-4 hairline border-success/30", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "grid h-9 w-9 place-items-center rounded-lg bg-success/20 text-success", children: /* @__PURE__ */ jsxRuntimeExports.jsx(Check, { className: "h-4 w-4" }) }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-sm", children: success })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mb-6 flex flex-wrap items-center gap-3", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex flex-wrap gap-2", children: CATEGORIES.map((c) => /* @__PURE__ */ jsxRuntimeExports.jsx("button", { onClick: () => setCat(c), className: "rounded-full px-4 py-1.5 text-sm transition " + (cat === c ? "bg-gold-gradient text-primary-foreground shadow-glow" : "hairline text-muted-foreground hover:text-foreground hover:bg-card"), children: c }, c)) }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("button", { onClick: () => setEmergency((v) => !v), className: "ml-auto inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-sm transition " + (emergency ? "bg-destructive text-destructive-foreground" : "hairline text-muted-foreground hover:text-foreground"), children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(Zap, { className: "h-3.5 w-3.5" }),
        " Emergency only"
      ] })
    ] }),
    isLoading ? /* @__PURE__ */ jsxRuntimeExports.jsx(Card, { className: "!p-12 text-center text-sm text-muted-foreground", children: "Loading artisans…" }) : /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "grid gap-4 sm:grid-cols-2 lg:grid-cols-3", children: filtered.map((a) => /* @__PURE__ */ jsxRuntimeExports.jsxs(Card, { className: "!p-5", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-start gap-3", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br from-primary/20 to-background text-3xl", children: a.emoji }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex-1", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "font-medium", children: a.name }),
            a.verified && /* @__PURE__ */ jsxRuntimeExports.jsx(Badge, { tone: "gold", children: "Verified" })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-xs text-muted-foreground", children: a.category }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mt-1 flex items-center gap-1 text-xs", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(Star, { className: "h-3 w-3 fill-current text-gold" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-foreground", children: a.rating }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "text-muted-foreground", children: [
              "· ",
              a.jobs_count,
              " jobs"
            ] })
          ] })
        ] })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mt-4 grid grid-cols-3 gap-2 rounded-xl bg-background/50 p-3 hairline text-center text-xs", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(Clock, { className: "mx-auto h-3.5 w-3.5 text-gold" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mt-1", children: a.eta })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(MapPin, { className: "mx-auto h-3.5 w-3.5 text-gold" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mt-1", children: a.distance })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "font-display text-sm text-gold", children: formatNaira(a.rate_from) }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mt-0.5 text-muted-foreground", children: "from" })
        ] })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mt-4 flex gap-2", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { className: "flex-1", onClick: () => setSelected(a), children: "Book" }),
        a.emergency && /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { variant: "outline", onClick: () => {
          setSelected(a);
          setDescription("EMERGENCY: urgent assistance required.");
        }, "aria-label": "Emergency book", children: /* @__PURE__ */ jsxRuntimeExports.jsx(Zap, { className: "h-3.5 w-3.5" }) })
      ] })
    ] }, a.id)) }),
    bookings.length > 0 && /* @__PURE__ */ jsxRuntimeExports.jsxs(Card, { className: "mt-8", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { className: "font-display text-2xl", children: "Your bookings" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("ul", { className: "mt-4 space-y-2", children: bookings.map((b) => /* @__PURE__ */ jsxRuntimeExports.jsxs("li", { className: "flex items-center gap-3 rounded-xl bg-background/50 p-3 hairline", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "grid h-10 w-10 place-items-center rounded-lg bg-primary/15 text-gold", children: /* @__PURE__ */ jsxRuntimeExports.jsx(Wrench, { className: "h-4 w-4" }) }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex-1", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "text-sm font-medium", children: [
            b.artisanName,
            " · ",
            b.category
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "text-xs text-muted-foreground", children: [
            b.description || "No description",
            " · ",
            timeAgo(b.createdAt)
          ] })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(Badge, { tone: b.status === "completed" ? "success" : "gold", children: b.status })
      ] }, b.id)) })
    ] }),
    selected && /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "fixed inset-0 z-50 grid place-items-center bg-background/70 backdrop-blur-sm p-4", onClick: () => setSelected(null), children: /* @__PURE__ */ jsxRuntimeExports.jsx(Card, { className: "w-full max-w-lg", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { onClick: (e) => e.stopPropagation(), children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-start justify-between", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-3", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br from-primary/20 to-background text-2xl", children: selected.emoji }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "font-display text-xl", children: selected.name }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "text-xs text-muted-foreground", children: [
              selected.category,
              " · ★ ",
              selected.rating
            ] })
          ] })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("button", { onClick: () => setSelected(null), className: "grid h-9 w-9 place-items-center rounded-lg hairline", children: /* @__PURE__ */ jsxRuntimeExports.jsx(X, { className: "h-4 w-4" }) })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mt-5 grid gap-4", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(Label, { children: "Describe the issue" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("textarea", { value: description, onChange: (e) => setDescription(e.target.value), rows: 3, placeholder: "e.g. AC unit in master bedroom not cooling, started yesterday.", className: "w-full rounded-xl border border-border bg-background/60 px-4 py-2.5 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30" })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(Label, { children: "Preferred time" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(Input, { type: "datetime-local", value: when, onChange: (e) => setWhen(e.target.value) })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "rounded-xl bg-primary/10 p-4 hairline text-sm", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex justify-between", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-muted-foreground", children: "Service fee (from)" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "font-display text-gold", children: formatNaira(selected.rate_from) })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mt-1 flex justify-between", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-muted-foreground", children: "Estate access" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-success", children: "Auto-generated" })
          ] })
        ] })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mt-5 flex justify-end gap-2", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { variant: "ghost", onClick: () => setSelected(null), children: "Cancel" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { onClick: book, disabled: createBooking.isPending, children: "Confirm booking" })
      ] })
    ] }) }) })
  ] });
}
export {
  ArtisansPage as component
};
