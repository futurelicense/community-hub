import { J as jsxRuntimeExports, S as reactExports, a4 as useRouter } from "./server-73-WOzMN.mjs";
import { u as useAuth, e as useNavigate, L as Link, r as roleMeta } from "./router-Cl2LaYqZ.mjs";
import { K as KeyRound, W as Wallet, b as Wrench, a as ShoppingBag, S as ShieldCheck, U as Users, B as Building2, c as createLucideIcon } from "./wrench-CoHNa1B8.mjs";
function useRouterState(opts) {
  const contextRouter = useRouter({ warn: opts?.router === void 0 });
  const router = opts?.router || contextRouter;
  {
    const state = router.stores.__store.get();
    return opts?.select ? opts.select(state) : state;
  }
}
const __iconNode$7 = [
  ["path", { d: "m7 15 5 5 5-5", key: "1hf1tw" }],
  ["path", { d: "m7 9 5-5 5 5", key: "sgt6xg" }]
];
const ChevronsUpDown = createLucideIcon("chevrons-up-down", __iconNode$7);
const __iconNode$6 = [
  ["rect", { width: "8", height: "4", x: "8", y: "2", rx: "1", ry: "1", key: "tgr4d6" }],
  [
    "path",
    {
      d: "M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2",
      key: "116196"
    }
  ],
  ["path", { d: "M12 11h4", key: "1jrz19" }],
  ["path", { d: "M12 16h4", key: "n85exb" }],
  ["path", { d: "M8 11h.01", key: "1dfujw" }],
  ["path", { d: "M8 16h.01", key: "18s6g9" }]
];
const ClipboardList = createLucideIcon("clipboard-list", __iconNode$6);
const __iconNode$5 = [
  ["rect", { width: "7", height: "9", x: "3", y: "3", rx: "1", key: "10lvy0" }],
  ["rect", { width: "7", height: "5", x: "14", y: "3", rx: "1", key: "16une8" }],
  ["rect", { width: "7", height: "9", x: "14", y: "12", rx: "1", key: "1hutg5" }],
  ["rect", { width: "7", height: "5", x: "3", y: "16", rx: "1", key: "ldoo1y" }]
];
const LayoutDashboard = createLucideIcon("layout-dashboard", __iconNode$5);
const __iconNode$4 = [
  ["path", { d: "m16 17 5-5-5-5", key: "1bji2h" }],
  ["path", { d: "M21 12H9", key: "dn1m92" }],
  ["path", { d: "M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4", key: "1uf3rs" }]
];
const LogOut = createLucideIcon("log-out", __iconNode$4);
const __iconNode$3 = [
  [
    "path",
    {
      d: "M11 6a13 13 0 0 0 8.4-2.8A1 1 0 0 1 21 4v12a1 1 0 0 1-1.6.8A13 13 0 0 0 11 14H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2z",
      key: "q8bfy3"
    }
  ],
  ["path", { d: "M6 14a12 12 0 0 0 2.4 7.2 2 2 0 0 0 3.2-2.4A8 8 0 0 1 10 14", key: "1853fq" }],
  ["path", { d: "M8 6v8", key: "15ugcq" }]
];
const Megaphone = createLucideIcon("megaphone", __iconNode$3);
const __iconNode$2 = [
  ["path", { d: "M4 5h16", key: "1tepv9" }],
  ["path", { d: "M4 12h16", key: "1lakjw" }],
  ["path", { d: "M4 19h16", key: "1djgab" }]
];
const Menu = createLucideIcon("menu", __iconNode$2);
const __iconNode$1 = [
  [
    "path",
    {
      d: "M11 21.73a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73z",
      key: "1a0edw"
    }
  ],
  ["path", { d: "M12 22V12", key: "d0xqtd" }],
  ["polyline", { points: "3.29 7 12 12 20.71 7", key: "ousv84" }],
  ["path", { d: "m7.5 4.27 9 5.15", key: "1c824w" }]
];
const Package = createLucideIcon("package", __iconNode$1);
const __iconNode = [
  ["path", { d: "M18 6 6 18", key: "1bl5f8" }],
  ["path", { d: "m6 6 12 12", key: "d8bk6v" }]
];
const X = createLucideIcon("x", __iconNode);
const navByRole = {
  resident: [
    { to: "/app/resident", label: "Overview", icon: LayoutDashboard },
    { to: "/app/visitors", label: "Visitors", icon: Users },
    { to: "/app/wallet", label: "Wallet & Levies", icon: Wallet },
    { to: "/app/marketplace", label: "Marketplace", icon: ShoppingBag },
    { to: "/app/orders", label: "Orders", icon: Package },
    { to: "/app/artisans", label: "Artisans", icon: Wrench },
    { to: "/app/complaints", label: "Complaints", icon: Megaphone }
  ],
  guard: [
    { to: "/app/guard", label: "Overview", icon: LayoutDashboard },
    { to: "/app/security", label: "Scanner", icon: ShieldCheck },
    { to: "/app/visitors", label: "Visitor Log", icon: ClipboardList }
  ],
  manager: [
    { to: "/app/manager", label: "Overview", icon: LayoutDashboard },
    { to: "/app/wallet", label: "Levies", icon: Wallet },
    { to: "/app/complaints", label: "Complaints", icon: Megaphone },
    { to: "/app/visitors", label: "Access Log", icon: ClipboardList },
    { to: "/app/artisans", label: "Artisan Network", icon: Wrench },
    { to: "/app/marketplace", label: "Marketplace", icon: ShoppingBag }
  ]
};
const onboardingLinks = [
  { to: "/onboarding/estate", label: "Estate setup", icon: Building2 },
  { to: "/onboarding/resident", label: "Resident setup", icon: Users }
];
function AppShell({
  children,
  title,
  subtitle,
  actions
}) {
  const path = useRouterState({ select: (s) => s.location.pathname });
  const [open, setOpen] = reactExports.useState(false);
  const [roleMenu, setRoleMenu] = reactExports.useState(false);
  const { role, estate, profile, signOut, loading } = useAuth();
  const navigate = useNavigate();
  const activeRole = role ?? "resident";
  const nav = navByRole[activeRole];
  const handleSignOut = async () => {
    await signOut();
    setRoleMenu(false);
    navigate({ to: "/login" });
  };
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-h-screen", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs(
      "aside",
      {
        className: "fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-border bg-card/80 backdrop-blur-xl transition-transform lg:translate-x-0 " + (open ? "translate-x-0" : "-translate-x-full"),
        children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex h-16 items-center gap-2 border-b border-border px-5", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "grid h-8 w-8 place-items-center rounded-lg bg-gold-gradient text-primary-foreground shadow-glow", children: /* @__PURE__ */ jsxRuntimeExports.jsx(KeyRound, { className: "h-4 w-4", strokeWidth: 2.5 }) }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs(Link, { to: "/", className: "text-lg font-semibold tracking-tight", children: [
              "Thumb",
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-gold", children: "It" })
            ] })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("nav", { className: "space-y-1 p-3", children: nav.map((n) => {
            const active = path === n.to || n.to !== `/app/${activeRole}` && path.startsWith(n.to);
            return /* @__PURE__ */ jsxRuntimeExports.jsxs(
              Link,
              {
                to: n.to,
                onClick: () => setOpen(false),
                className: "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition " + (active ? "bg-primary/15 text-foreground" : "text-muted-foreground hover:bg-card hover:text-foreground"),
                children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(n.icon, { className: "h-4 w-4 " + (active ? "text-gold" : "") }),
                  n.label,
                  active && /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "ml-auto h-1.5 w-1.5 rounded-full bg-gold" })
                ]
              },
              n.to
            );
          }) }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "px-5 pt-4 text-xs uppercase tracking-wider text-muted-foreground", children: "Onboarding" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("nav", { className: "space-y-1 p-3", children: onboardingLinks.map((n) => /* @__PURE__ */ jsxRuntimeExports.jsxs(
            Link,
            {
              to: n.to,
              onClick: () => setOpen(false),
              className: "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-muted-foreground transition hover:bg-card hover:text-foreground",
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(n.icon, { className: "h-4 w-4" }),
                n.label
              ]
            },
            n.to
          )) }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mt-auto p-4", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "relative", children: [
            roleMenu && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "absolute bottom-full left-0 right-0 mb-2 overflow-hidden rounded-xl hairline bg-background/95 shadow-card backdrop-blur-xl", children: [
              role && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "border-b border-border px-3 py-2.5 text-xs text-muted-foreground", children: [
                "Signed in as ",
                profile?.full_name ?? profile?.id?.slice(0, 8)
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsxs(
                "button",
                {
                  onClick: handleSignOut,
                  className: "flex w-full items-center gap-2 px-3 py-2.5 text-left text-sm text-muted-foreground hover:bg-card",
                  children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx(LogOut, { className: "h-3.5 w-3.5" }),
                    " Sign out"
                  ]
                }
              )
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs(
              "button",
              {
                onClick: () => setRoleMenu((o) => !o),
                className: "flex w-full items-center gap-2 rounded-xl hairline bg-background/60 p-3 text-left text-xs transition hover:bg-background/80",
                children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "grid h-8 w-8 place-items-center rounded-lg bg-primary/15 text-gold", children: activeRole === "guard" ? /* @__PURE__ */ jsxRuntimeExports.jsx(ShieldCheck, { className: "h-4 w-4" }) : activeRole === "manager" ? /* @__PURE__ */ jsxRuntimeExports.jsx(Building2, { className: "h-4 w-4" }) : /* @__PURE__ */ jsxRuntimeExports.jsx(Users, { className: "h-4 w-4" }) }),
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0 flex-1", children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "truncate font-medium text-foreground", children: loading ? "…" : roleMeta(activeRole).label }),
                    /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "truncate text-muted-foreground", children: estate?.name ?? "No estate" })
                  ] }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx(ChevronsUpDown, { className: "h-3.5 w-3.5 text-muted-foreground" })
                ]
              }
            )
          ] }) })
        ]
      }
    ),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "lg:pl-64", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("header", { className: "sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-border bg-background/80 px-4 backdrop-blur-xl sm:px-8", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "button",
          {
            onClick: () => setOpen((o) => !o),
            className: "grid h-9 w-9 place-items-center rounded-lg hairline lg:hidden",
            "aria-label": "Toggle menu",
            children: open ? /* @__PURE__ */ jsxRuntimeExports.jsx(X, { className: "h-4 w-4" }) : /* @__PURE__ */ jsxRuntimeExports.jsx(Menu, { className: "h-4 w-4" })
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex-1", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("h1", { className: "font-display text-xl leading-none sm:text-2xl", children: title }),
          subtitle && /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "mt-1 text-xs text-muted-foreground sm:text-sm", children: subtitle })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex items-center gap-2", children: actions })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("main", { className: "p-4 sm:p-8", children })
    ] }),
    open && /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "fixed inset-0 z-30 bg-background/60 backdrop-blur-sm lg:hidden", onClick: () => setOpen(false) })
  ] });
}
function Card({ children, className = "" }) {
  return /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "rounded-2xl hairline bg-card p-6 " + className, children });
}
function Button({
  children,
  variant = "primary",
  className = "",
  ...props
}) {
  const styles = {
    primary: "bg-gold-gradient text-primary-foreground shadow-glow hover:brightness-110",
    ghost: "text-muted-foreground hover:bg-card hover:text-foreground",
    outline: "hairline hover:bg-card",
    danger: "bg-destructive text-destructive-foreground hover:brightness-110"
  }[variant];
  return /* @__PURE__ */ jsxRuntimeExports.jsx(
    "button",
    {
      ...props,
      className: "inline-flex items-center justify-center gap-1.5 rounded-full px-4 py-2 text-sm font-medium transition disabled:opacity-50 disabled:pointer-events-none " + styles + " " + className,
      children
    }
  );
}
function Input(props) {
  return /* @__PURE__ */ jsxRuntimeExports.jsx(
    "input",
    {
      ...props,
      className: "w-full rounded-xl border border-border bg-background/60 px-4 py-2.5 text-sm text-foreground placeholder:text-muted-foreground/60 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30 " + (props.className || "")
    }
  );
}
function Label({ children, hint }) {
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mb-1.5 flex items-baseline justify-between", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx("label", { className: "text-xs font-medium uppercase tracking-wider text-muted-foreground", children }),
    hint && /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-xs text-muted-foreground/60", children: hint })
  ] });
}
function Badge({ children, tone = "muted" }) {
  const t = {
    muted: "bg-muted text-muted-foreground",
    gold: "bg-primary/15 text-gold",
    success: "bg-success/15 text-success",
    danger: "bg-destructive/15 text-destructive"
  }[tone];
  return /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium " + t, children });
}
export {
  AppShell as A,
  Badge as B,
  Card as C,
  Input as I,
  Label as L,
  Megaphone as M,
  X,
  Button as a,
  ClipboardList as b,
  LogOut as c
};
