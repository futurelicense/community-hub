import { S as reactExports, J as jsxRuntimeExports } from "./server-73-WOzMN.mjs";
import { e as useNavigate, u as useAuth, L as Link, d as supabase, m as membershipHome } from "./router-Cl2LaYqZ.mjs";
import { A as AppShell, C as Card, L as Label, I as Input, a as Button, B as Badge } from "./AppShell-C8IX03L8.mjs";
import { s as slugify } from "./format-CahzpFx_.mjs";
import { B as Building2, c as createLucideIcon } from "./wrench-CoHNa1B8.mjs";
import { M as MapPin } from "./map-pin-DM679Cd_.mjs";
import { R as Receipt } from "./receipt-D7J2dfx9.mjs";
import { C as Check } from "./check-lu_dMkah.mjs";
import { P as Plus } from "./plus-DAZmOqIB.mjs";
import { T as Trash2 } from "./trash-2-BP9RvxL7.mjs";
import { C as ChevronLeft, a as ChevronRight } from "./chevron-right-CfXdFKbF.mjs";
import "node:async_hooks";
import "node:stream";
import "node:stream/web";
import "util";
import "crypto";
import "async_hooks";
import "stream";
const __iconNode = [
  [
    "path",
    {
      d: "M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z",
      key: "oel41y"
    }
  ]
];
const Shield = createLucideIcon("shield", __iconNode);
const steps = [{
  key: "profile",
  label: "Estate profile",
  icon: Building2
}, {
  key: "location",
  label: "Blocks & units",
  icon: MapPin
}, {
  key: "rules",
  label: "Security & rules",
  icon: Shield
}, {
  key: "levies",
  label: "Levies",
  icon: Receipt
}];
function EstateOnboarding() {
  const navigate = useNavigate();
  const {
    refreshMembership
  } = useAuth();
  const [step, setStep] = reactExports.useState(0);
  const [saving, setSaving] = reactExports.useState(false);
  const [error, setError] = reactExports.useState(null);
  const [data, setData] = reactExports.useState({
    name: "",
    address: "",
    city: "Lagos",
    units: "120",
    blocks: "4",
    contact: "",
    rules: "No unregistered visitors after 10 PM. Speed limit 20km/h.",
    securityTeam: "8",
    levies: [{
      name: "Monthly service charge",
      amount: "25000",
      frequency: "Monthly"
    }, {
      name: "Security levy",
      amount: "18000",
      frequency: "Quarterly"
    }]
  });
  const set = (k, v) => setData((d) => ({
    ...d,
    [k]: v
  }));
  const next = () => setStep((s) => Math.min(s + 1, steps.length - 1));
  const back = () => setStep((s) => Math.max(s - 1, 0));
  const finish = async () => {
    setSaving(true);
    setError(null);
    try {
      const slug = slugify(data.name) || "my-estate";
      const {
        data: estateId,
        error: rpcError
      } = await supabase.rpc("create_estate_with_manager", {
        p_name: data.name,
        p_slug: slug,
        p_city: data.city,
        p_address: data.address,
        p_layout: {
          blocks: Number(data.blocks),
          units: Number(data.units)
        },
        p_security_rules: {
          rules: data.rules,
          securityTeam: data.securityTeam
        },
        p_levy_config: {
          levies: data.levies
        }
      });
      if (rpcError) throw rpcError;
      for (const l of data.levies) {
        if (!l.name || !l.amount) continue;
        await supabase.from("levies").insert({
          estate_id: estateId,
          name: l.name,
          amount: Number(l.amount),
          period: l.frequency
        });
      }
      await refreshMembership();
      navigate({
        to: membershipHome("manager")
      });
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  };
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(AppShell, { title: "Set up your estate", subtitle: "Configure ThumbIt for your community in 4 steps.", actions: /* @__PURE__ */ jsxRuntimeExports.jsx(Link, { to: "/", className: "text-xs text-muted-foreground hover:text-foreground", children: "Exit" }), children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mb-8 grid gap-2 sm:grid-cols-4", children: steps.map((s, i) => {
      const done = i < step;
      const active = i === step;
      return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-3 rounded-2xl border p-3 transition " + (active ? "border-primary/50 bg-primary/5" : done ? "border-border bg-card" : "border-border bg-card/40 opacity-60"), children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "grid h-9 w-9 place-items-center rounded-lg " + (done ? "bg-success/15 text-success" : active ? "bg-gold-gradient text-primary-foreground shadow-glow" : "bg-muted text-muted-foreground"), children: done ? /* @__PURE__ */ jsxRuntimeExports.jsx(Check, { className: "h-4 w-4" }) : /* @__PURE__ */ jsxRuntimeExports.jsx(s.icon, { className: "h-4 w-4" }) }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "text-xs uppercase tracking-wider text-muted-foreground", children: [
            "Step ",
            i + 1
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-sm font-medium", children: s.label })
        ] })
      ] }, s.key);
    }) }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs(Card, { className: "max-w-3xl", children: [
      step === 0 && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "grid gap-4", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { className: "font-display text-2xl", children: "Tell us about your estate" }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(Label, { children: "Estate name" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(Input, { placeholder: "e.g. Verdant Heights", value: data.name, onChange: (e) => set("name", e.target.value) })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(Label, { children: "Address" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(Input, { placeholder: "Street, neighbourhood", value: data.address, onChange: (e) => set("address", e.target.value) })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "grid gap-4 sm:grid-cols-2", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(Label, { children: "City" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx(Input, { value: data.city, onChange: (e) => set("city", e.target.value) })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(Label, { children: "Admin contact" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx(Input, { placeholder: "+234...", value: data.contact, onChange: (e) => set("contact", e.target.value) })
          ] })
        ] })
      ] }),
      step === 1 && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "grid gap-4", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { className: "font-display text-2xl", children: "Layout & capacity" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-sm text-muted-foreground", children: "We'll use this to organise residents, visitors, and security routes." }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "grid gap-4 sm:grid-cols-2", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(Label, { children: "Number of blocks / streets" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx(Input, { type: "number", value: data.blocks, onChange: (e) => set("blocks", e.target.value) })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(Label, { children: "Total units" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx(Input, { type: "number", value: data.units, onChange: (e) => set("units", e.target.value) })
          ] })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "rounded-xl bg-primary/10 p-4 hairline text-sm text-muted-foreground", children: "You'll be able to add individual unit numbers, residents, and household members after onboarding." })
      ] }),
      step === 2 && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "grid gap-4", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { className: "font-display text-2xl", children: "Security & house rules" }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(Label, { children: "Security team size" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(Input, { type: "number", value: data.securityTeam, onChange: (e) => set("securityTeam", e.target.value) })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(Label, { children: "Estate rules (visible to residents)" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("textarea", { value: data.rules, onChange: (e) => set("rules", e.target.value), rows: 5, className: "w-full rounded-xl border border-border bg-background/60 px-4 py-2.5 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30" })
        ] })
      ] }),
      step === 3 && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "grid gap-4", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { className: "font-display text-2xl", children: "Levies & fees" }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs(Button, { variant: "outline", onClick: () => set("levies", [...data.levies, {
            name: "",
            amount: "",
            frequency: "Monthly"
          }]), children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(Plus, { className: "h-3.5 w-3.5" }),
            " Add"
          ] })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "space-y-3", children: data.levies.map((l, i) => /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "grid items-end gap-3 rounded-xl hairline bg-background/50 p-3 sm:grid-cols-[1fr_140px_140px_40px]", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(Label, { children: "Name" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx(Input, { value: l.name, onChange: (e) => {
              const next2 = [...data.levies];
              next2[i] = {
                ...next2[i],
                name: e.target.value
              };
              set("levies", next2);
            } })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(Label, { children: "Amount (₦)" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx(Input, { type: "number", value: l.amount, onChange: (e) => {
              const next2 = [...data.levies];
              next2[i] = {
                ...next2[i],
                amount: e.target.value
              };
              set("levies", next2);
            } })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(Label, { children: "Frequency" }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("select", { value: l.frequency, onChange: (e) => {
              const next2 = [...data.levies];
              next2[i] = {
                ...next2[i],
                frequency: e.target.value
              };
              set("levies", next2);
            }, className: "w-full rounded-xl border border-border bg-background/60 px-3 py-2.5 text-sm", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("option", { children: "Monthly" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("option", { children: "Quarterly" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("option", { children: "Annually" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("option", { children: "One-off" })
            ] })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("button", { onClick: () => set("levies", data.levies.filter((_, idx) => idx !== i)), className: "grid h-10 w-10 place-items-center rounded-xl text-muted-foreground hover:bg-destructive/10 hover:text-destructive", "aria-label": "Remove", children: /* @__PURE__ */ jsxRuntimeExports.jsx(Trash2, { className: "h-4 w-4" }) })
        ] }, i)) })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mt-8 flex items-center justify-between border-t border-border pt-5", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs(Button, { variant: "ghost", onClick: back, disabled: step === 0, children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(ChevronLeft, { className: "h-4 w-4" }),
          " Back"
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "text-xs text-muted-foreground", children: [
          "Step ",
          step + 1,
          " of ",
          steps.length
        ] }),
        step < steps.length - 1 ? /* @__PURE__ */ jsxRuntimeExports.jsxs(Button, { onClick: next, children: [
          "Continue ",
          /* @__PURE__ */ jsxRuntimeExports.jsx(ChevronRight, { className: "h-4 w-4" })
        ] }) : /* @__PURE__ */ jsxRuntimeExports.jsxs(Button, { onClick: finish, disabled: saving || !data.name, children: [
          saving ? "Activating…" : "Activate estate",
          " ",
          /* @__PURE__ */ jsxRuntimeExports.jsx(Check, { className: "h-4 w-4" })
        ] })
      ] })
    ] }),
    error && /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "mt-4 max-w-3xl text-sm text-destructive", children: error }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mt-6 max-w-3xl", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(Badge, { tone: "gold", children: "Supabase" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "ml-2 text-xs text-muted-foreground", children: "Estate and manager membership are saved to your project database." })
    ] })
  ] });
}
export {
  EstateOnboarding as component
};
