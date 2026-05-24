import { J as jsxRuntimeExports } from "./server-73-WOzMN.mjs";
import { L as Link } from "./router-Cl2LaYqZ.mjs";
import { A as AppShell, C as Card } from "./AppShell-C8IX03L8.mjs";
import { B as Building2, U as Users } from "./wrench-CoHNa1B8.mjs";
import { A as ArrowRight } from "./arrow-right-RlvZGqy8.mjs";
import "node:async_hooks";
import "node:stream";
import "node:stream/web";
import "util";
import "crypto";
import "async_hooks";
import "stream";
function RolePicker() {
  return /* @__PURE__ */ jsxRuntimeExports.jsx(AppShell, { title: "Choose your workspace", subtitle: "Complete onboarding or join an estate to access your dashboard.", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mx-auto max-w-lg text-center", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs(Card, { className: "!p-8", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-sm text-muted-foreground", children: "Your account is not linked to an estate yet. Set up a new estate as a manager, or join an existing one as a resident." }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mt-6 grid gap-3", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs(Link, { to: "/onboarding/estate", className: "flex items-center gap-3 rounded-xl hairline bg-background/60 p-4 transition hover:-translate-y-0.5", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "grid h-10 w-10 place-items-center rounded-lg bg-gold-gradient text-primary-foreground shadow-glow", children: /* @__PURE__ */ jsxRuntimeExports.jsx(Building2, { className: "h-4 w-4" }) }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex-1 text-left text-sm font-medium", children: "Set up estate (manager)" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(ArrowRight, { className: "h-4 w-4 text-muted-foreground" })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs(Link, { to: "/onboarding/resident", className: "flex items-center gap-3 rounded-xl hairline bg-background/60 p-4 transition hover:-translate-y-0.5", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "grid h-10 w-10 place-items-center rounded-lg bg-primary/15 text-gold", children: /* @__PURE__ */ jsxRuntimeExports.jsx(Users, { className: "h-4 w-4" }) }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex-1 text-left text-sm font-medium", children: "Join as resident" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(ArrowRight, { className: "h-4 w-4 text-muted-foreground" })
        ] })
      ] })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "mt-6 text-xs text-muted-foreground", children: [
      "Demo estate slug: ",
      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "font-mono text-gold", children: "verdant-heights" })
    ] })
  ] }) });
}
export {
  RolePicker as component
};
