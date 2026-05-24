import { S as reactExports, J as jsxRuntimeExports } from "./server-73-WOzMN.mjs";
import { A as AppShell, C as Card, I as Input, a as Button, X, B as Badge, c as LogOut, L as Label } from "./AppShell-C8IX03L8.mjs";
import { c as createLucideIcon } from "./wrench-CoHNa1B8.mjs";
import { t as timeAgo } from "./format-CahzpFx_.mjs";
import { b as useVisitors, a as useVerifyVisitor } from "./useVisitors-QX7K3Iyn.mjs";
import { u as useEntries } from "./useEntries-htGq5d9C.mjs";
import { a as useIncidents, b as useReportIncident, u as useAcknowledgeIncident } from "./useIncidents-6O1qRuTV.mjs";
import { u as useAuth, i as useQueryClient, d as supabase, q as queryKeys } from "./router-Cl2LaYqZ.mjs";
import { S as ScanLine, L as LogIn, a as ShieldAlert } from "./shield-alert-BRESpcuS.mjs";
import { C as Check } from "./check-lu_dMkah.mjs";
import { T as TriangleAlert } from "./triangle-alert-DxUO4u6f.mjs";
import "node:async_hooks";
import "node:stream";
import "node:stream/web";
import "util";
import "crypto";
import "async_hooks";
import "stream";
import "./useMutation-C5bwjhcQ.mjs";
const __iconNode$2 = [
  ["path", { d: "M14.564 14.558a3 3 0 1 1-4.122-4.121", key: "1rnrzw" }],
  ["path", { d: "m2 2 20 20", key: "1ooewy" }],
  [
    "path",
    { d: "M20 20H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2h1.997a2 2 0 0 0 .819-.175", key: "1x3arw" }
  ],
  [
    "path",
    {
      d: "M9.695 4.024A2 2 0 0 1 10.004 4h3.993a2 2 0 0 1 1.76 1.05l.486.9A2 2 0 0 0 18.003 7H20a2 2 0 0 1 2 2v7.344",
      key: "1i84u0"
    }
  ]
];
const CameraOff = createLucideIcon("camera-off", __iconNode$2);
const __iconNode$1 = [
  [
    "path",
    {
      d: "M13.997 4a2 2 0 0 1 1.76 1.05l.486.9A2 2 0 0 0 18.003 7H20a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2h1.997a2 2 0 0 0 1.759-1.048l.489-.904A2 2 0 0 1 10.004 4z",
      key: "18u6gg"
    }
  ],
  ["circle", { cx: "12", cy: "13", r: "3", key: "1vg3eu" }]
];
const Camera = createLucideIcon("camera", __iconNode$1);
const __iconNode = [
  ["path", { d: "M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2", key: "wrbu53" }],
  ["path", { d: "M15 18H9", key: "1lyqi6" }],
  [
    "path",
    {
      d: "M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14",
      key: "lysw3i"
    }
  ],
  ["circle", { cx: "17", cy: "18", r: "2", key: "332jqn" }],
  ["circle", { cx: "7", cy: "18", r: "2", key: "19iecd" }]
];
const Truck = createLucideIcon("truck", __iconNode);
const SCANNER_ID = "thumbit-qr-scanner";
function QrScanner({ onCode, paused = false, className = "" }) {
  const onCodeRef = reactExports.useRef(onCode);
  reactExports.useRef(null);
  reactExports.useRef("");
  const [status, setStatus] = reactExports.useState("idle");
  const [errorMsg, setErrorMsg] = reactExports.useState(null);
  onCodeRef.current = onCode;
  reactExports.useEffect(() => {
    return;
  }, [paused]);
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "relative overflow-hidden rounded-2xl border border-border bg-black " + className, children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx("div", { id: SCANNER_ID, className: "min-h-[280px] w-full [&_video]:!object-cover" }),
    status === "starting" && /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "absolute inset-0 grid place-items-center bg-background/80 backdrop-blur-sm", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "text-center text-sm text-muted-foreground", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(Camera, { className: "mx-auto mb-2 h-8 w-8 animate-pulse text-gold" }),
      "Starting camera…"
    ] }) }),
    status === "error" && /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "absolute inset-0 grid place-items-center bg-background/95 p-6", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "text-center", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(CameraOff, { className: "mx-auto mb-3 h-10 w-10 text-destructive" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-sm text-muted-foreground", children: errorMsg }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "mt-2 text-xs text-muted-foreground", children: "Tip: use HTTPS or localhost, and grant camera permission when prompted." })
    ] }) }),
    status === "active" && /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent px-4 py-3", children: /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-center text-xs text-white/90", children: "Point at visitor QR code" }) })
  ] });
}
function Security() {
  const {
    data: entries = []
  } = useEntries();
  const {
    data: visitors = []
  } = useVisitors();
  const {
    data: incidents = []
  } = useIncidents();
  const verifyMutation = useVerifyVisitor();
  const reportIncident = useReportIncident();
  const acknowledgeIncident = useAcknowledgeIncident();
  const [scanCode, setScanCode] = reactExports.useState("");
  const [result, setResult] = reactExports.useState(null);
  const [incidentOpen, setIncidentOpen] = reactExports.useState(false);
  const [incidentDesc, setIncidentDesc] = reactExports.useState("");
  const [incidentLocation, setIncidentLocation] = reactExports.useState("Gate 1");
  const [actionMsg, setActionMsg] = reactExports.useState(null);
  const [deliveryOpen, setDeliveryOpen] = reactExports.useState(false);
  const [deliveryWho, setDeliveryWho] = reactExports.useState("");
  const [deliveryUnit, setDeliveryUnit] = reactExports.useState("");
  const {
    membership
  } = useAuth();
  const qc = useQueryClient();
  const openIncidents = incidents.filter((i) => i.status === "open");
  const [cameraOn, setCameraOn] = reactExports.useState(true);
  const [scanPaused, setScanPaused] = reactExports.useState(false);
  const runVerify = reactExports.useCallback(async (rawCode) => {
    const code = rawCode.trim().toUpperCase();
    if (!code) return;
    setScanCode(code);
    try {
      const data = await verifyMutation.mutateAsync(code);
      setResult({
        status: data.status === "ok" ? "ok" : "denied",
        message: data.message,
        visitor: data.visitor
      });
      if (data.status === "ok") {
        setScanCode("");
        setScanPaused(true);
        setTimeout(() => setScanPaused(false), 2500);
      }
    } catch (e) {
      setResult({
        status: "denied",
        message: e.message
      });
    }
  }, [verifyMutation]);
  const verify = () => runVerify(scanCode);
  const onQrScanned = reactExports.useCallback((code) => {
    void runVerify(code);
  }, [runVerify]);
  const submitIncident = async () => {
    try {
      await reportIncident.mutateAsync({
        incidentType: "incident",
        title: "Security incident",
        description: incidentDesc,
        location: incidentLocation
      });
      setIncidentOpen(false);
      setIncidentDesc("");
      setActionMsg("Incident reported. Estate security has been notified.");
      setTimeout(() => setActionMsg(null), 4e3);
    } catch (e) {
      setActionMsg(e.message);
    }
  };
  const logDelivery = async () => {
    try {
      const {
        error
      } = await supabase.rpc("log_gate_entry", {
        p_who: deliveryWho,
        p_unit_label: deliveryUnit,
        p_entry_type: "delivery",
        p_direction: "in"
      });
      if (error) throw error;
      setDeliveryOpen(false);
      setDeliveryWho("");
      setDeliveryUnit("");
      if (membership) {
        qc.invalidateQueries({
          queryKey: queryKeys.entries(membership.estate_id)
        });
      }
      setActionMsg("Delivery logged at gate.");
      setTimeout(() => setActionMsg(null), 3e3);
    } catch (e) {
      setActionMsg(e.message);
    }
  };
  const triggerPanic = async () => {
    if (!confirm("Send PANIC alert to estate security and management?")) return;
    try {
      await reportIncident.mutateAsync({
        incidentType: "panic",
        title: "PANIC ALERT",
        description: "Emergency panic button activated at the gate.",
        location: incidentLocation
      });
      setActionMsg("PANIC alert sent. All guards and managers are notified.");
      setTimeout(() => setActionMsg(null), 5e3);
    } catch (e) {
      setActionMsg(e.message);
    }
  };
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(AppShell, { title: "Security dashboard", subtitle: "Scan visitor codes and log gate activity.", children: [
    actionMsg && /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mb-4 rounded-2xl bg-primary/10 p-4 text-sm hairline border-primary/30", children: actionMsg }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "grid gap-6 lg:grid-cols-[1fr_1.2fr]", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs(Card, { children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(ScanLine, { className: "h-5 w-5 text-gold" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { className: "font-display text-2xl", children: "Scanner" })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mt-5", children: [
          cameraOn ? /* @__PURE__ */ jsxRuntimeExports.jsx(QrScanner, { onCode: onQrScanned, paused: scanPaused || verifyMutation.isPending, className: "aspect-square" }) : /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "grid aspect-square place-items-center rounded-2xl border border-dashed border-border bg-background/50 text-sm text-muted-foreground", children: "Camera off · use manual code entry below" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mt-2 flex justify-end", children: /* @__PURE__ */ jsxRuntimeExports.jsx("button", { type: "button", onClick: () => setCameraOn((v) => !v), className: "text-xs text-gold hover:underline", children: cameraOn ? "Turn camera off" : "Turn camera on" }) })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mt-5", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-xs uppercase tracking-wider text-muted-foreground", children: "Enter code manually" }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mt-2 flex gap-2", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(Input, { placeholder: "6-character code", value: scanCode, onChange: (e) => setScanCode(e.target.value.toUpperCase()), className: "font-mono tracking-[0.3em] uppercase", onKeyDown: (e) => e.key === "Enter" && verify() }),
            /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { onClick: verify, disabled: verifyMutation.isPending, children: verifyMutation.isPending ? "…" : "Verify" })
          ] })
        ] }),
        result && /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mt-5 rounded-2xl p-4 hairline " + (result.status === "ok" ? "bg-success/10 border-success/30" : "bg-destructive/10 border-destructive/30"), children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-start gap-3", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "grid h-9 w-9 place-items-center rounded-lg " + (result.status === "ok" ? "bg-success/20 text-success" : "bg-destructive/20 text-destructive"), children: result.status === "ok" ? /* @__PURE__ */ jsxRuntimeExports.jsx(Check, { className: "h-4 w-4" }) : /* @__PURE__ */ jsxRuntimeExports.jsx(X, { className: "h-4 w-4" }) }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex-1", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-sm font-medium", children: result.message }),
            result.visitor && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mt-1 text-xs text-muted-foreground", children: [
              result.visitor.name,
              " · Host ",
              result.visitor.host_unit ?? "—"
            ] })
          ] })
        ] }) }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mt-5 grid grid-cols-2 gap-2", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs(Button, { variant: "outline", onClick: () => setIncidentOpen(true), children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(TriangleAlert, { className: "h-4 w-4" }),
            " Report incident"
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs(Button, { variant: "danger", onClick: triggerPanic, disabled: reportIncident.isPending, children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(TriangleAlert, { className: "h-4 w-4" }),
            " Panic alert"
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs(Button, { variant: "outline", className: "col-span-2", onClick: () => setDeliveryOpen(true), children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(Truck, { className: "h-4 w-4" }),
            " Log delivery / rider entry"
          ] })
        ] })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-6", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs(Card, { children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { className: "font-display text-2xl", children: "Entry & exit log" }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs(Badge, { tone: "success", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "h-1.5 w-1.5 animate-pulse rounded-full bg-success" }),
              " Live"
            ] })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("ul", { className: "mt-5 max-h-80 space-y-2 overflow-y-auto", children: entries.map((e) => /* @__PURE__ */ jsxRuntimeExports.jsxs("li", { className: "flex items-center gap-3 rounded-xl bg-background/50 p-3 hairline", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "grid h-10 w-10 place-items-center rounded-lg " + (e.direction === "in" ? "bg-success/15 text-success" : "bg-muted text-muted-foreground"), children: e.direction === "in" ? /* @__PURE__ */ jsxRuntimeExports.jsx(LogIn, { className: "h-4 w-4" }) : /* @__PURE__ */ jsxRuntimeExports.jsx(LogOut, { className: "h-4 w-4" }) }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex-1", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-sm", children: e.who }),
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "text-xs text-muted-foreground capitalize", children: [
                e.entry_type,
                " · ",
                e.unit
              ] })
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "text-right", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-xs text-muted-foreground", children: timeAgo(e.at) }),
              e.code && /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "font-mono text-xs text-gold/80", children: e.code })
            ] })
          ] }, e.id)) })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs(Card, { children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { className: "font-display text-xl", children: "Incidents" }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs(Badge, { tone: openIncidents.length > 0 ? "danger" : "muted", children: [
              openIncidents.length,
              " open"
            ] })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("ul", { className: "mt-4 max-h-48 space-y-2 overflow-y-auto", children: incidents.length === 0 ? /* @__PURE__ */ jsxRuntimeExports.jsx("li", { className: "text-sm text-muted-foreground", children: "No incidents reported." }) : incidents.slice(0, 8).map((inc) => /* @__PURE__ */ jsxRuntimeExports.jsxs("li", { className: "rounded-xl bg-background/50 p-3 hairline", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-start gap-2", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(ShieldAlert, { className: "mt-0.5 h-4 w-4 shrink-0 " + (inc.incident_type === "panic" ? "text-destructive" : "text-gold") }),
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0 flex-1", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-sm font-medium", children: inc.title }),
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "text-xs text-muted-foreground", children: [
                  inc.location ?? "—",
                  " · ",
                  timeAgo(inc.created_at)
                ] })
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsx(Badge, { tone: inc.status === "open" ? "danger" : inc.status === "acknowledged" ? "gold" : "success", children: inc.status })
            ] }),
            inc.status === "open" && /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { variant: "outline", className: "mt-2 w-full text-xs", onClick: () => acknowledgeIncident.mutate(inc.id), disabled: acknowledgeIncident.isPending, children: "Acknowledge" })
          ] }, inc.id)) })
        ] })
      ] })
    ] }),
    visitors.length > 0 && /* @__PURE__ */ jsxRuntimeExports.jsxs(Card, { className: "mt-6", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-xs uppercase tracking-wider text-muted-foreground", children: "Quick test · click a code to verify" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mt-3 flex flex-wrap gap-2", children: visitors.filter((v) => v.status !== "exited").map((v) => /* @__PURE__ */ jsxRuntimeExports.jsx("button", { onClick: () => setScanCode(v.code), className: "rounded-full bg-background/60 px-3 py-1.5 font-mono text-xs tracking-[0.3em] text-gold hairline hover:bg-card", children: v.code }, v.id)) })
    ] }),
    deliveryOpen && /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "fixed inset-0 z-50 grid place-items-center bg-background/70 backdrop-blur-sm p-4", onClick: () => setDeliveryOpen(false), children: /* @__PURE__ */ jsxRuntimeExports.jsx(Card, { className: "w-full max-w-md", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { onClick: (e) => e.stopPropagation(), children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("h3", { className: "font-display text-2xl", children: "Log delivery entry" }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mt-4 grid gap-4", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(Label, { children: "Rider / company name" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(Input, { value: deliveryWho, onChange: (e) => setDeliveryWho(e.target.value), placeholder: "e.g. MarketGo Rider #284" })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(Label, { children: "Delivering to unit" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(Input, { value: deliveryUnit, onChange: (e) => setDeliveryUnit(e.target.value), placeholder: "e.g. Unit 7A" })
        ] })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mt-5 flex justify-end gap-2", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { variant: "ghost", onClick: () => setDeliveryOpen(false), children: "Cancel" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { onClick: logDelivery, disabled: !deliveryWho.trim() || !deliveryUnit.trim(), children: "Log entry" })
      ] })
    ] }) }) }),
    incidentOpen && /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "fixed inset-0 z-50 grid place-items-center bg-background/70 backdrop-blur-sm p-4", onClick: () => setIncidentOpen(false), children: /* @__PURE__ */ jsxRuntimeExports.jsx(Card, { className: "w-full max-w-md", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { onClick: (e) => e.stopPropagation(), children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("h3", { className: "font-display text-2xl", children: "Report incident" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "mt-1 text-sm text-muted-foreground", children: "Describe what happened. Guards and managers will see this immediately." }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mt-5 grid gap-4", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(Label, { children: "Location" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(Input, { value: incidentLocation, onChange: (e) => setIncidentLocation(e.target.value), placeholder: "Gate 1" })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(Label, { children: "Description" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("textarea", { value: incidentDesc, onChange: (e) => setIncidentDesc(e.target.value), rows: 4, placeholder: "e.g. Unknown vehicle at main gate, resident assistance needed…", className: "w-full rounded-xl border border-border bg-background/60 px-4 py-2.5 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30" })
        ] })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mt-5 flex justify-end gap-2", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { variant: "ghost", onClick: () => setIncidentOpen(false), children: "Cancel" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { onClick: submitIncident, disabled: !incidentDesc.trim() || reportIncident.isPending, children: "Submit report" })
      ] })
    ] }) }) })
  ] });
}
export {
  Security as component
};
