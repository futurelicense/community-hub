import { S as reactExports, J as jsxRuntimeExports } from "./server-73-WOzMN.mjs";
import { A as AppShell, C as Card, a as Button, B as Badge, I as Input, L as Label } from "./AppShell-C8IX03L8.mjs";
import { f as formatNaira, t as timeAgo } from "./format-CahzpFx_.mjs";
import { b as useWallet, u as useLevies, d as useWalletTopup, e as useWalletTopupPaystack, a as usePayLevy, c as useWalletSend } from "./useWallet-CP-cRLj2.mjs";
import { u as useAuth, f as useQuery, d as supabase } from "./router-Cl2LaYqZ.mjs";
import { W as Wallet, c as createLucideIcon } from "./wrench-CoHNa1B8.mjs";
import { P as Plus } from "./plus-DAZmOqIB.mjs";
import { R as Receipt } from "./receipt-D7J2dfx9.mjs";
import { C as Check } from "./check-lu_dMkah.mjs";
import "node:async_hooks";
import "node:stream";
import "node:stream/web";
import "util";
import "crypto";
import "async_hooks";
import "stream";
import "./useMutation-C5bwjhcQ.mjs";
const __iconNode$1 = [
  ["path", { d: "M17 7 7 17", key: "15tmo1" }],
  ["path", { d: "M17 17H7V7", key: "1org7z" }]
];
const ArrowDownLeft = createLucideIcon("arrow-down-left", __iconNode$1);
const __iconNode = [
  ["path", { d: "M7 7h10v10", key: "1tivn9" }],
  ["path", { d: "M7 17 17 7", key: "1vkiza" }]
];
const ArrowUpRight = createLucideIcon("arrow-up-right", __iconNode);
function useEstateMembers(excludeSelf = true) {
  const { membership } = useAuth();
  const estateId = membership?.estate_id;
  return useQuery({
    queryKey: ["estate-members", estateId, excludeSelf],
    enabled: Boolean(estateId),
    queryFn: async () => {
      const { data, error } = await supabase.from("estate_members").select("id, unit_label, role, profiles(full_name)").eq("estate_id", estateId).eq("status", "active").order("unit_label");
      if (error) throw error;
      return (data ?? []).filter((m) => !excludeSelf || m.id !== membership?.id).map((m) => {
        const profile = m.profiles;
        return {
          id: m.id,
          unit_label: m.unit_label,
          role: m.role,
          full_name: profile?.full_name ?? null
        };
      });
    }
  });
}
function getPaystackPublicKey() {
  return "pk_live_5b62176d288ab7a67ff3dc95659e145bfd8e63c3";
}
function isPaystackConfigured() {
  const key = getPaystackPublicKey();
  return Boolean(key.startsWith("pk_"));
}
function loadPaystackScript() {
  return Promise.reject(new Error("Paystack requires a browser"));
}
async function openPaystackTopup(options) {
  const key = getPaystackPublicKey();
  await loadPaystackScript();
  if (!window.PaystackPop) throw new Error("Paystack failed to initialize");
  const ref = `thumbit_${crypto.randomUUID().replace(/-/g, "").slice(0, 16)}`;
  const amountKobo = Math.round(options.amountNaira * 100);
  const handler = window.PaystackPop.setup({
    key,
    email: options.email,
    amount: amountKobo,
    currency: "NGN",
    ref,
    label: "ThumbIt wallet",
    onClose: () => options.onClose?.(),
    callback: (response) => {
      void Promise.resolve(options.onSuccess(response.reference));
    }
  });
  handler.openIframe();
}
function allowDemoWalletTopup() {
  return false;
}
function WalletPage() {
  const {
    membership,
    estate,
    user
  } = useAuth();
  const {
    data: wallet,
    isLoading
  } = useWallet();
  const {
    levies,
    paidLevyIds
  } = useLevies();
  const {
    data: members = []
  } = useEstateMembers();
  const topupMutation = useWalletTopup();
  const topupPaystackMutation = useWalletTopupPaystack();
  const payLevyMutation = usePayLevy();
  const sendMutation = useWalletSend();
  const [topupOpen, setTopupOpen] = reactExports.useState(false);
  const [sendOpen, setSendOpen] = reactExports.useState(false);
  const [topupAmt, setTopupAmt] = reactExports.useState("20000");
  const demoTopupAllowed = allowDemoWalletTopup();
  const [topupMode, setTopupMode] = reactExports.useState(isPaystackConfigured() ? "paystack" : "paystack");
  const [sendTo, setSendTo] = reactExports.useState("");
  const [sendAmt, setSendAmt] = reactExports.useState("");
  const [sendNote, setSendNote] = reactExports.useState("");
  const [payError, setPayError] = reactExports.useState(null);
  const [successMsg, setSuccessMsg] = reactExports.useState(null);
  const topupDemo = async () => {
    const amt = Number(topupAmt);
    if (!amt || amt <= 0) return;
    await topupMutation.mutateAsync(amt);
    setTopupOpen(false);
    setSuccessMsg("Wallet funded successfully.");
    setTimeout(() => setSuccessMsg(null), 3e3);
  };
  const topupPaystack = async () => {
    const amt = Number(topupAmt);
    if (!amt || amt <= 0) return;
    if (!user?.email) {
      setPayError("Your account needs an email for Paystack payments.");
      return;
    }
    setPayError(null);
    try {
      await openPaystackTopup({
        email: user.email,
        amountNaira: amt,
        onSuccess: async (reference) => {
          await topupPaystackMutation.mutateAsync({
            reference,
            amount: amt
          });
          setTopupOpen(false);
          setSuccessMsg("Paystack payment successful. Wallet credited.");
          setTimeout(() => setSuccessMsg(null), 4e3);
        }
      });
    } catch (e) {
      setPayError(e.message);
    }
  };
  const payLevy = async (levyId) => {
    setPayError(null);
    try {
      await payLevyMutation.mutateAsync(levyId);
      setSuccessMsg("Levy paid.");
      setTimeout(() => setSuccessMsg(null), 3e3);
    } catch (e) {
      const msg = e.message;
      setPayError(msg.includes("Insufficient") ? "Insufficient balance. Top up your wallet first." : msg);
    }
  };
  const sendMoney = async () => {
    setPayError(null);
    const amt = Number(sendAmt);
    if (!sendTo || !amt || amt <= 0) return;
    try {
      await sendMutation.mutateAsync({
        toMemberId: sendTo,
        amount: amt,
        note: sendNote
      });
      setSendOpen(false);
      setSendTo("");
      setSendAmt("");
      setSendNote("");
      setSuccessMsg("Transfer sent.");
      setTimeout(() => setSuccessMsg(null), 3e3);
    } catch (e) {
      setPayError(e.message);
    }
  };
  const balance = wallet?.balance ?? 0;
  const transactions = wallet?.transactions ?? [];
  const levyList = levies.data ?? [];
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(AppShell, { title: "Wallet & levies", subtitle: "Fund your wallet, pay estate levies, and view receipts.", actions: /* @__PURE__ */ jsxRuntimeExports.jsxs(Button, { onClick: () => setTopupOpen(true), children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx(Plus, { className: "h-4 w-4" }),
    " Fund wallet"
  ] }), children: [
    successMsg && /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mb-4 rounded-2xl bg-success/10 p-4 text-sm hairline border-success/30", children: successMsg }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs(Card, { className: "!p-8 relative overflow-hidden", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "absolute -right-20 -top-20 h-64 w-64 rounded-full bg-primary/10 blur-3xl" }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "relative flex flex-wrap items-end justify-between gap-6", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2 text-xs uppercase tracking-wider text-gold", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(Wallet, { className: "h-3.5 w-3.5" }),
            " Resident wallet"
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mt-2 font-display text-5xl text-gold-gradient", children: isLoading ? "…" : formatNaira(balance) }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mt-1 text-xs text-muted-foreground", children: [
            "Available · ",
            estate?.name ?? "Estate",
            " · ",
            membership?.unit_label ?? "—"
          ] })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex gap-2", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs(Button, { onClick: () => setTopupOpen(true), children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(Plus, { className: "h-4 w-4" }),
            " Top up"
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs(Button, { variant: "outline", onClick: () => setSendOpen(true), children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(ArrowUpRight, { className: "h-4 w-4" }),
            " Send"
          ] })
        ] })
      ] })
    ] }),
    payError && /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "mt-4 text-sm text-destructive", children: payError }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mt-6 grid gap-6 lg:grid-cols-[1.2fr_1fr]", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs(Card, { children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mb-5 flex items-center justify-between", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { className: "font-display text-2xl", children: "Outstanding levies" }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs(Badge, { tone: "gold", children: [
            levyList.filter((l) => !paidLevyIds.has(l.id)).length,
            " due"
          ] })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "space-y-3", children: levyList.map((l) => {
          const isPaid = paidLevyIds.has(l.id);
          const dueLabel = l.due_at ? `Due ${new Date(l.due_at).toLocaleDateString("en-NG", {
            month: "short",
            day: "numeric"
          })}` : l.period ?? "";
          return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-wrap items-center gap-3 rounded-xl bg-background/50 p-4 hairline", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "grid h-10 w-10 place-items-center rounded-lg bg-primary/15 text-gold", children: /* @__PURE__ */ jsxRuntimeExports.jsx(Receipt, { className: "h-4 w-4" }) }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex-1", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-sm font-medium", children: l.name }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-xs text-muted-foreground", children: isPaid ? "Paid · receipt ready" : dueLabel })
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-right", children: /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "font-display text-lg", children: formatNaira(l.amount) }) }),
            isPaid ? /* @__PURE__ */ jsxRuntimeExports.jsxs(Badge, { tone: "success", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(Check, { className: "h-3 w-3" }),
              " Paid"
            ] }) : /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { onClick: () => payLevy(l.id), disabled: payLevyMutation.isPending, children: "Pay" })
          ] }, l.id);
        }) })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs(Card, { children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { className: "font-display text-2xl", children: "Recent transactions" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("ul", { className: "mt-5 divide-y divide-border", children: transactions.map((t) => /* @__PURE__ */ jsxRuntimeExports.jsxs("li", { className: "flex items-center gap-3 py-3", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "grid h-9 w-9 place-items-center rounded-lg " + (t.amount > 0 ? "bg-success/15 text-success" : "bg-muted text-muted-foreground"), children: t.amount > 0 ? /* @__PURE__ */ jsxRuntimeExports.jsx(ArrowDownLeft, { className: "h-4 w-4" }) : /* @__PURE__ */ jsxRuntimeExports.jsx(ArrowUpRight, { className: "h-4 w-4" }) }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex-1", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-sm", children: t.label }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "text-xs text-muted-foreground capitalize", children: [
              t.kind,
              " · ",
              timeAgo(t.at)
            ] })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "font-display text-sm " + (t.amount > 0 ? "text-success" : ""), children: [
            t.amount > 0 ? "+" : "",
            formatNaira(t.amount)
          ] })
        ] }, t.id)) })
      ] })
    ] }),
    topupOpen && /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "fixed inset-0 z-50 grid place-items-center bg-background/70 backdrop-blur-sm p-4", onClick: () => setTopupOpen(false), children: /* @__PURE__ */ jsxRuntimeExports.jsx(Card, { className: "w-full max-w-md", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { onClick: (e) => e.stopPropagation(), children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("h3", { className: "font-display text-2xl", children: "Fund wallet" }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mt-4 flex gap-2", children: [
        isPaystackConfigured() && /* @__PURE__ */ jsxRuntimeExports.jsx("button", { type: "button", onClick: () => setTopupMode("paystack"), className: "flex-1 rounded-full px-3 py-2 text-sm transition " + (topupMode === "paystack" ? "bg-gold-gradient text-primary-foreground" : "hairline text-muted-foreground"), children: "Paystack" }),
        demoTopupAllowed
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "mt-2 text-sm text-muted-foreground", children: topupMode === "paystack" ? "Pay with card, bank, or USSD via Paystack." : "Development-only instant credit." }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mt-5 grid grid-cols-3 gap-2", children: [5e3, 1e4, 2e4, 5e4, 1e5, 2e5].map((amt) => /* @__PURE__ */ jsxRuntimeExports.jsx("button", { onClick: () => setTopupAmt(amt.toString()), className: "rounded-xl px-3 py-2.5 text-sm hairline transition " + (topupAmt === amt.toString() ? "bg-primary/15 text-gold" : "bg-background/50 hover:bg-card"), children: formatNaira(amt) }, amt)) }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mt-4", children: /* @__PURE__ */ jsxRuntimeExports.jsx(Input, { type: "number", value: topupAmt, onChange: (e) => setTopupAmt(e.target.value), placeholder: "Amount" }) }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mt-5 flex justify-end gap-2", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { variant: "ghost", onClick: () => setTopupOpen(false), children: "Cancel" }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs(Button, { onClick: topupMode === "paystack" ? topupPaystack : topupDemo, disabled: topupMutation.isPending || topupPaystackMutation.isPending, children: [
          "Fund ",
          formatNaira(Number(topupAmt) || 0)
        ] })
      ] })
    ] }) }) }),
    sendOpen && /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "fixed inset-0 z-50 grid place-items-center bg-background/70 backdrop-blur-sm p-4", onClick: () => setSendOpen(false), children: /* @__PURE__ */ jsxRuntimeExports.jsx(Card, { className: "w-full max-w-md", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { onClick: (e) => e.stopPropagation(), children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("h3", { className: "font-display text-2xl", children: "Send money" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "mt-1 text-sm text-muted-foreground", children: "Transfer to another resident in your estate." }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mt-5 grid gap-4", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(Label, { children: "Recipient" }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("select", { value: sendTo, onChange: (e) => setSendTo(e.target.value), className: "w-full rounded-xl border border-border bg-background/60 px-3 py-2.5 text-sm", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("option", { value: "", children: "Select unit…" }),
            members.map((m) => /* @__PURE__ */ jsxRuntimeExports.jsxs("option", { value: m.id, children: [
              m.unit_label ?? "Unit",
              " · ",
              m.full_name ?? m.role
            ] }, m.id))
          ] })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(Label, { children: "Amount (₦)" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(Input, { type: "number", value: sendAmt, onChange: (e) => setSendAmt(e.target.value), placeholder: "0" })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(Label, { hint: "Optional", children: "Note" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(Input, { value: sendNote, onChange: (e) => setSendNote(e.target.value), placeholder: "e.g. Shared diesel" })
        ] })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mt-5 flex justify-end gap-2", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(Button, { variant: "ghost", onClick: () => setSendOpen(false), children: "Cancel" }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs(Button, { onClick: sendMoney, disabled: sendMutation.isPending || !sendTo, children: [
          "Send ",
          formatNaira(Number(sendAmt) || 0)
        ] })
      ] })
    ] }) }) })
  ] });
}
export {
  WalletPage as component
};
