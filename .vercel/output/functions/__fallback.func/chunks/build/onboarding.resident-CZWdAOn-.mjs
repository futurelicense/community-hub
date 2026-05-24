import { S as reactExports, J as jsxRuntimeExports } from "./server-73-WOzMN.mjs";
import { e as useNavigate, u as useAuth, L as Link, d as supabase, m as membershipHome } from "./router-Cl2LaYqZ.mjs";
import { A as AppShell, C as Card, L as Label, I as Input, a as Button, B as Badge } from "./AppShell-C8IX03L8.mjs";
import { s as slugify } from "./format-CahzpFx_.mjs";
import { H as House } from "./house-CFxOiT3T.mjs";
import { U as Users, c as createLucideIcon } from "./wrench-CoHNa1B8.mjs";
import { C as Car } from "./car-CgMdsjgv.mjs";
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
      d: "M3.85 8.62a4 4 0 0 1 4.78-4.77 4 4 0 0 1 6.74 0 4 4 0 0 1 4.78 4.78 4 4 0 0 1 0 6.74 4 4 0 0 1-4.77 4.78 4 4 0 0 1-6.75 0 4 4 0 0 1-4.78-4.77 4 4 0 0 1 0-6.76Z",
      key: "3c2336"
    }
  ],
  ["path", { d: "m9 12 2 2 4-4", key: "dzmm74" }]
];
const BadgeCheck = createLucideIcon("badge-check", __iconNode);
const steps = [{
  key: "estate",
  label: "Find your estate",
  icon: House
}, {
  key: "household",
  label: "Household",
  icon: Users
}, {
  key: "vehicles",
  label: "Vehicles & staff",
  icon: Car
}, {
  key: "review",
  label: "Review",
  icon: BadgeCheck
}];
function ResidentOnboarding() {
  const navigate = useNavigate();
  const {
    refreshMembership
  } = useAuth();
  const [step, setStep] = reactExports.useState(0);
  const [saving, setSaving] = reactExports.useState(false);
  const [error, setError] = reactExports.useState(null);
  const [d, setD] = reactExports.useState({
    estateSlug: "verdant-heights",
    joinRole: "resident",
    inviteCode: "VH-9421",
    phone: "",
    firstName: "",
    lastName: "",
    unit: "",
    household: [{
      name: "",
      relation: "Spouse"
    }],
    vehicles: [{
      plate: "",
      make: "",
      color: ""
    }],
    staff: [{
      name: "",
      role: "Domestic"
    }]
  });
  const next = () => setStep((s) => Math.min(s + 1, steps.length - 1));
  const back = () => setStep((s) => Math.max(s - 1, 0));
  const finish = async () => {
    setSaving(true);
    setError(null);
    try {
      const slug = slugify(d.estateSlug) || d.estateSlug;
      const unitLabel = d.unit || `Block · ${d.inviteCode}`;
      const {
        error: rpcError
      } = await supabase.rpc("join_estate", {
        p_slug: slug,
        p_unit_label: unitLabel,
        p_household: {
          firstName: d.firstName,
          lastName: d.lastName,
          phone: d.phone,
          household: d.household,
          vehicles: d.vehicles,
          staff: d.staff
        },
        p_role: d.joinRole,
        p_invite_code: d.inviteCode.trim()
      });
      if (rpcError) throw rpcError;
      await supabase.from("profiles").update({
        full_name: `${d.firstName} ${d.lastName}`.trim(),
        phone: d.phone || null
      }).eq("id", (await supabase.auth.getUser()).data.user.id);
      await refreshMembership();
      navigate({
        to: membershipHome(d.joinRole)
      });
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  };
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(AppShell, { title: "Welcome to ThumbIt", subtitle: "Set up your resident profile", actions: /* @__PURE__ */ jsxRuntimeExports.jsx(Link, { to: "/", className: "text-xs text-muted-foreground hover:text-foreground", children: "Exit" }), children: [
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
        /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { className: "font-display text-2xl", children: "Verify your identity" }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "grid gap-4 sm:grid-cols-2", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(Label, { children: "Estate slug" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx(Input, { value: d.estateSlug, onChange: (e) => setD({
              ...d,
              estateSlug: e.target.value
            }), placeholder: "verdant-heights" })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(Label, { children: "Join as" }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("select", { value: d.joinRole, onChange: (e) => setD({
              ...d,
              joinRole: e.target.value
            }), className: "w-full rounded-xl border border-border bg-background/60 px-3 py-2.5 text-sm", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("option", { value: "resident", children: "Resident" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("option", { value: "guard", children: "Security / Guard" })
            ] })
          ] })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(Label, { hint: "Optional reference", children: "Invite code" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(Input, { value: d.inviteCode, onChange: (e) => setD({
            ...d,
            inviteCode: e.target.value
          }) })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(Label, { children: "Phone (for OTP)" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(Input, { placeholder: "+234...", value: d.phone, onChange: (e) => setD({
            ...d,
            phone: e.target.value
          }) })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "rounded-xl bg-primary/10 p-4 text-sm text-muted-foreground hairline", children: [
          "Demo estate: use slug ",
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "font-mono text-gold", children: "verdant-heights" }),
          ". Phone is stored on your profile."
        ] })
      ] }),
      step === 1 && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "grid gap-4", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { className: "font-display text-2xl", children: "Your household" }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "grid gap-4 sm:grid-cols-2", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(Label, { children: "First name" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx(Input, { value: d.firstName, onChange: (e) => setD({
              ...d,
              firstName: e.target.value
            }) })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(Label, { children: "Last name" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx(Input, { value: d.lastName, onChange: (e) => setD({
              ...d,
              lastName: e.target.value
            }) })
          ] })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(Label, { children: "Unit / Apartment number" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(Input, { placeholder: "e.g. Block C, 14B", value: d.unit, onChange: (e) => setD({
            ...d,
            unit: e.target.value
          }) })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mt-2 flex items-center justify-between", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(Label, { children: "Household members" }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs(Button, { variant: "outline", onClick: () => setD({
            ...d,
            household: [...d.household, {
              name: "",
              relation: "Child"
            }]
          }), children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(Plus, { className: "h-3.5 w-3.5" }),
            " Add"
          ] })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "space-y-2", children: d.household.map((h, i) => /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "grid items-end gap-2 sm:grid-cols-[1fr_180px_40px]", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(Input, { placeholder: "Full name", value: h.name, onChange: (e) => {
            const n = [...d.household];
            n[i] = {
              ...n[i],
              name: e.target.value
            };
            setD({
              ...d,
              household: n
            });
          } }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("select", { value: h.relation, onChange: (e) => {
            const n = [...d.household];
            n[i] = {
              ...n[i],
              relation: e.target.value
            };
            setD({
              ...d,
              household: n
            });
          }, className: "rounded-xl border border-border bg-background/60 px-3 py-2.5 text-sm", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("option", { children: "Spouse" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("option", { children: "Child" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("option", { children: "Parent" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("option", { children: "Sibling" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("option", { children: "Other" })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("button", { onClick: () => setD({
            ...d,
            household: d.household.filter((_, idx) => idx !== i)
          }), className: "grid h-10 w-10 place-items-center rounded-xl text-muted-foreground hover:text-destructive", children: /* @__PURE__ */ jsxRuntimeExports.jsx(Trash2, { className: "h-4 w-4" }) })
        ] }, i)) })
      ] }),
      step === 2 && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "grid gap-6", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mb-2 flex items-center justify-between", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { className: "font-display text-2xl", children: "Vehicles" }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs(Button, { variant: "outline", onClick: () => setD({
              ...d,
              vehicles: [...d.vehicles, {
                plate: "",
                make: "",
                color: ""
              }]
            }), children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(Plus, { className: "h-3.5 w-3.5" }),
              " Add"
            ] })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "space-y-2", children: d.vehicles.map((v, i) => /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "grid gap-2 sm:grid-cols-[1fr_1fr_120px_40px]", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(Input, { placeholder: "Plate · ABC-123-DE", value: v.plate, onChange: (e) => {
              const n = [...d.vehicles];
              n[i] = {
                ...n[i],
                plate: e.target.value.toUpperCase()
              };
              setD({
                ...d,
                vehicles: n
              });
            } }),
            /* @__PURE__ */ jsxRuntimeExports.jsx(Input, { placeholder: "Make / Model", value: v.make, onChange: (e) => {
              const n = [...d.vehicles];
              n[i] = {
                ...n[i],
                make: e.target.value
              };
              setD({
                ...d,
                vehicles: n
              });
            } }),
            /* @__PURE__ */ jsxRuntimeExports.jsx(Input, { placeholder: "Colour", value: v.color, onChange: (e) => {
              const n = [...d.vehicles];
              n[i] = {
                ...n[i],
                color: e.target.value
              };
              setD({
                ...d,
                vehicles: n
              });
            } }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("button", { onClick: () => setD({
              ...d,
              vehicles: d.vehicles.filter((_, idx) => idx !== i)
            }), className: "grid h-10 w-10 place-items-center rounded-xl text-muted-foreground hover:text-destructive", children: /* @__PURE__ */ jsxRuntimeExports.jsx(Trash2, { className: "h-4 w-4" }) })
          ] }, i)) })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mb-2 flex items-center justify-between", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { className: "font-display text-2xl", children: "Domestic staff" }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs(Button, { variant: "outline", onClick: () => setD({
              ...d,
              staff: [...d.staff, {
                name: "",
                role: "Domestic"
              }]
            }), children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(Plus, { className: "h-3.5 w-3.5" }),
              " Add"
            ] })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "space-y-2", children: d.staff.map((s, i) => /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "grid gap-2 sm:grid-cols-[1fr_180px_40px]", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(Input, { placeholder: "Full name", value: s.name, onChange: (e) => {
              const n = [...d.staff];
              n[i] = {
                ...n[i],
                name: e.target.value
              };
              setD({
                ...d,
                staff: n
              });
            } }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("select", { value: s.role, onChange: (e) => {
              const n = [...d.staff];
              n[i] = {
                ...n[i],
                role: e.target.value
              };
              setD({
                ...d,
                staff: n
              });
            }, className: "rounded-xl border border-border bg-background/60 px-3 py-2.5 text-sm", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("option", { children: "Domestic" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("option", { children: "Driver" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("option", { children: "Nanny" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("option", { children: "Cook" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("option", { children: "Gardener" })
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("button", { onClick: () => setD({
              ...d,
              staff: d.staff.filter((_, idx) => idx !== i)
            }), className: "grid h-10 w-10 place-items-center rounded-xl text-muted-foreground hover:text-destructive", children: /* @__PURE__ */ jsxRuntimeExports.jsx(Trash2, { className: "h-4 w-4" }) })
          ] }, i)) })
        ] })
      ] }),
      step === 3 && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "grid gap-4", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { className: "font-display text-2xl", children: "Review & submit" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-sm text-muted-foreground", children: "Your estate admin will approve your profile. You'll get a notification when access is granted." }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "grid gap-3 sm:grid-cols-2", children: [{
          k: "Estate slug",
          v: d.estateSlug
        }, {
          k: "Role",
          v: d.joinRole
        }, {
          k: "Unit",
          v: d.unit || "—"
        }, {
          k: "Name",
          v: `${d.firstName} ${d.lastName}`.trim() || "—"
        }, {
          k: "Phone",
          v: d.phone || "—"
        }, {
          k: "Household members",
          v: d.household.filter((h) => h.name).length.toString()
        }, {
          k: "Vehicles",
          v: d.vehicles.filter((v) => v.plate).length.toString()
        }].map((r) => /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "rounded-xl bg-background/50 p-3 hairline", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-xs uppercase tracking-wider text-muted-foreground", children: r.k }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mt-1 text-sm", children: r.v })
        ] }, r.k)) })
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
        ] }) : /* @__PURE__ */ jsxRuntimeExports.jsxs(Button, { onClick: finish, disabled: saving || !d.estateSlug, children: [
          saving ? "Joining…" : "Join estate",
          " ",
          /* @__PURE__ */ jsxRuntimeExports.jsx(Check, { className: "h-4 w-4" })
        ] })
      ] })
    ] }),
    error && /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "mt-4 max-w-3xl text-sm text-destructive", children: error }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mt-6 max-w-3xl", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(Badge, { tone: "gold", children: "Supabase" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "ml-2 text-xs text-muted-foreground", children: "Membership and wallet are created in Postgres." })
    ] })
  ] });
}
export {
  ResidentOnboarding as component
};
