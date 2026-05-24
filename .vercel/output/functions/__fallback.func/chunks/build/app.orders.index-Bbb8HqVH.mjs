import { J as jsxRuntimeExports } from "./server-73-WOzMN.mjs";
import { L as Link, u as useAuth, f as useQuery, d as supabase } from "./router-Cl2LaYqZ.mjs";
import { A as AppShell, C as Card, B as Badge } from "./AppShell-C8IX03L8.mjs";
import { t as timeAgo, f as formatNaira } from "./format-CahzpFx_.mjs";
import { a as ShoppingBag } from "./wrench-CoHNa1B8.mjs";
import { A as ArrowRight } from "./arrow-right-RlvZGqy8.mjs";
import "node:async_hooks";
import "node:stream";
import "node:stream/web";
import "util";
import "crypto";
import "async_hooks";
import "stream";
function useOrders() {
  const { membership } = useAuth();
  const memberId = membership?.id;
  return useQuery({
    queryKey: ["orders", memberId ?? ""],
    enabled: Boolean(memberId),
    queryFn: async () => {
      const { data, error } = await supabase.from("orders").select("*").eq("member_id", memberId).order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []).map((o) => ({ ...o, total: Number(o.total) }));
    }
  });
}
function OrdersPage() {
  const {
    data: orders = [],
    isLoading
  } = useOrders();
  return /* @__PURE__ */ jsxRuntimeExports.jsx(AppShell, { title: "My orders", subtitle: "Marketplace order history and delivery status.", actions: /* @__PURE__ */ jsxRuntimeExports.jsx(Link, { to: "/app/marketplace", children: /* @__PURE__ */ jsxRuntimeExports.jsxs(Badge, { tone: "gold", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx(ShoppingBag, { className: "mr-1 inline h-3 w-3" }),
    " Marketplace"
  ] }) }), children: isLoading ? /* @__PURE__ */ jsxRuntimeExports.jsx(Card, { className: "!p-8 text-center text-sm text-muted-foreground", children: "Loading orders…" }) : orders.length === 0 ? /* @__PURE__ */ jsxRuntimeExports.jsxs(Card, { className: "!p-12 text-center", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx(ShoppingBag, { className: "mx-auto h-10 w-10 text-gold" }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { className: "mt-4 font-display text-2xl", children: "No orders yet" }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs(Link, { to: "/app/marketplace", className: "mt-4 inline-flex items-center gap-1 text-sm text-gold hover:underline", children: [
      "Browse marketplace ",
      /* @__PURE__ */ jsxRuntimeExports.jsx(ArrowRight, { className: "h-3 w-3" })
    ] })
  ] }) : /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "space-y-3", children: orders.map((o) => /* @__PURE__ */ jsxRuntimeExports.jsx(Card, { className: "!p-4", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "font-medium", children: [
        "Order · ",
        o.id.slice(0, 8).toUpperCase()
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-xs text-muted-foreground", children: timeAgo(o.created_at) })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "text-right", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "font-display text-lg text-gold", children: formatNaira(o.total) }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(Badge, { tone: o.status === "placed" ? "gold" : "success", children: o.status })
    ] })
  ] }) }, o.id)) }) });
}
export {
  OrdersPage as component
};
