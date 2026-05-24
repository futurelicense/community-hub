import { S as reactExports, J as jsxRuntimeExports } from "./server-73-WOzMN.mjs";
import { L as Link } from "./router-Cl2LaYqZ.mjs";
import { A as AppShell, C as Card, B as Badge, X, a as Button } from "./AppShell-C8IX03L8.mjs";
import { f as formatNaira } from "./format-CahzpFx_.mjs";
import { b as useProducts, u as useCart, a as useCartMutations } from "./useMarketplace-LxSOhj-I.mjs";
import { b as useWallet } from "./useWallet-CP-cRLj2.mjs";
import { C as Check } from "./check-lu_dMkah.mjs";
import { a as ShoppingBag, c as createLucideIcon } from "./wrench-CoHNa1B8.mjs";
import { P as Plus } from "./plus-DAZmOqIB.mjs";
import { T as Trash2 } from "./trash-2-BP9RvxL7.mjs";
import "node:async_hooks";
import "node:stream";
import "node:stream/web";
import "util";
import "crypto";
import "async_hooks";
import "stream";
import "./useMutation-C5bwjhcQ.mjs";
const __iconNode$2 = [["path", { d: "M5 12h14", key: "1ays0h" }]];
const Minus = createLucideIcon("minus", __iconNode$2);
const __iconNode$1 = [
  ["path", { d: "m21 21-4.34-4.34", key: "14j7rj" }],
  ["circle", { cx: "11", cy: "11", r: "8", key: "4ej97u" }]
];
const Search = createLucideIcon("search", __iconNode$1);
const __iconNode = [
  ["circle", { cx: "8", cy: "21", r: "1", key: "jimo8o" }],
  ["circle", { cx: "19", cy: "21", r: "1", key: "13723u" }],
  [
    "path",
    {
      d: "M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12",
      key: "9zh506"
    }
  ]
];
const ShoppingCart = createLucideIcon("shopping-cart", __iconNode);
const CATS = ["All", "Groceries", "Gas", "Water", "Pharmacy", "Food", "Laundry", "Cleaning"];
function Marketplace() {
  const {
    data: products = [],
    isLoading
  } = useProducts();
  const {
    data: cart = []
  } = useCart();
  const {
    data: wallet
  } = useWallet();
  const {
    addToCart,
    changeQty,
    removeItem,
    checkout
  } = useCartMutations();
  const [cat, setCat] = reactExports.useState("All");
  const [query, setQuery] = reactExports.useState("");
  const [cartOpen, setCartOpen] = reactExports.useState(false);
  const [success, setSuccess] = reactExports.useState(null);
  const [checkoutError, setCheckoutError] = reactExports.useState(null);
  const filtered = products.filter((p) => (cat === "All" || p.category === cat) && (!query || p.name.toLowerCase().includes(query.toLowerCase())));
  const cartCount = cart.reduce((s, i) => s + i.qty, 0);
  const cartTotal = cart.reduce((s, i) => s + i.qty * i.price, 0);
  const handleCheckout = async () => {
    setCheckoutError(null);
    try {
      const result = await checkout.mutateAsync();
      setCartOpen(false);
      const ref = result?.order_id ? result.order_id.slice(0, 8).toUpperCase() : "";
      setSuccess(ref ? `Order #${ref} placed. Wallet debited. Track it under Orders.` : "Order placed. Wallet debited. View under Orders.");
      setTimeout(() => setSuccess(null), 6e3);
    } catch (e) {
      const msg = e.message;
      setCheckoutError(msg.includes("Insufficient") ? "Insufficient wallet balance. Top up first." : msg);
    }
  };
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(AppShell, { title: "Community marketplace", subtitle: "Verified vendors. Estate-scoped delivery.", actions: /* @__PURE__ */ jsxRuntimeExports.jsxs(Button, { onClick: () => setCartOpen(true), children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx(ShoppingCart, { className: "h-4 w-4" }),
    " Cart (",
    cartCount,
    ")"
  ] }), children: [
    success && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mb-6 flex items-center gap-3 rounded-2xl bg-success/10 p-4 hairline border-success/30", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "grid h-9 w-9 place-items-center rounded-lg bg-success/20 text-success", children: /* @__PURE__ */ jsxRuntimeExports.jsx(Check, { className: "h-4 w-4" }) }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "text-sm", children: [
        success,
        " ",
        /* @__PURE__ */ jsxRuntimeExports.jsx(Link, { to: "/app/orders", className: "text-gold hover:underline", children: "View orders" })
      ] })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mb-6 space-y-4", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "relative max-w-md", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(Search, { className: "pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-muted-foreground" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("input", { value: query, onChange: (e) => setQuery(e.target.value), placeholder: "Search products, vendors...", className: "w-full rounded-full border border-border bg-card/60 py-2.5 pl-10 pr-4 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30" })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex flex-wrap gap-2", children: CATS.map((c) => /* @__PURE__ */ jsxRuntimeExports.jsx("button", { onClick: () => setCat(c), className: "rounded-full px-4 py-1.5 text-sm transition " + (cat === c ? "bg-gold-gradient text-primary-foreground shadow-glow" : "hairline text-muted-foreground hover:text-foreground hover:bg-card"), children: c }, c)) })
    ] }),
    isLoading ? /* @__PURE__ */ jsxRuntimeExports.jsx(Card, { className: "!p-12 text-center text-sm text-muted-foreground", children: "Loading products…" }) : /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4", children: filtered.map((p) => /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "group flex flex-col overflow-hidden rounded-2xl hairline bg-card transition hover:-translate-y-0.5 hover:shadow-card", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "grid h-36 place-items-center bg-gradient-to-br from-primary/15 to-background text-6xl", children: p.emoji }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-1 flex-col p-4", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(Badge, { tone: "muted", children: p.category }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("h3", { className: "mt-2 text-sm font-medium leading-snug", children: p.name }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mt-1 text-xs text-muted-foreground", children: [
          p.vendor,
          " · per ",
          p.unit
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mt-3 flex items-center justify-between", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "font-display text-lg text-gold", children: formatNaira(p.price) }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("button", { onClick: () => addToCart.mutate(p.id), className: "grid h-9 w-9 place-items-center rounded-full bg-gold-gradient text-primary-foreground shadow-glow hover:brightness-110", "aria-label": "Add to cart", children: /* @__PURE__ */ jsxRuntimeExports.jsx(Plus, { className: "h-4 w-4" }) })
        ] })
      ] })
    ] }, p.id)) }),
    !isLoading && filtered.length === 0 && /* @__PURE__ */ jsxRuntimeExports.jsxs(Card, { className: "!p-12 text-center", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-primary/15 text-gold", children: /* @__PURE__ */ jsxRuntimeExports.jsx(ShoppingBag, { className: "h-6 w-6" }) }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { className: "mt-4 font-display text-2xl", children: "Nothing matches" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "mt-2 text-sm text-muted-foreground", children: "Try a different category or search term." })
    ] }),
    cartOpen && /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "fixed inset-0 z-50 flex justify-end bg-background/70 backdrop-blur-sm", onClick: () => setCartOpen(false), children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex h-full w-full max-w-md flex-col bg-card hairline", onClick: (e) => e.stopPropagation(), children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between border-b border-border p-5", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("h3", { className: "font-display text-2xl", children: "Your cart" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("button", { onClick: () => setCartOpen(false), className: "grid h-9 w-9 place-items-center rounded-lg hairline", children: /* @__PURE__ */ jsxRuntimeExports.jsx(X, { className: "h-4 w-4" }) })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex-1 overflow-y-auto p-5", children: cart.length === 0 ? /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "grid place-items-center py-20 text-center", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(ShoppingCart, { className: "h-10 w-10 text-muted-foreground" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "mt-3 text-sm text-muted-foreground", children: "Your cart is empty" })
      ] }) : /* @__PURE__ */ jsxRuntimeExports.jsx("ul", { className: "space-y-3", children: cart.map((i) => /* @__PURE__ */ jsxRuntimeExports.jsxs("li", { className: "flex items-center gap-3 rounded-xl bg-background/50 p-3 hairline", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex-1", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-sm font-medium", children: i.name }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "text-xs text-muted-foreground", children: [
            i.vendor,
            " · ",
            formatNaira(i.price)
          ] })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-1.5 rounded-full hairline px-2 py-1", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("button", { onClick: () => changeQty.mutate({
            productId: i.id,
            delta: -1
          }), className: "grid h-6 w-6 place-items-center rounded-full hover:bg-muted", children: /* @__PURE__ */ jsxRuntimeExports.jsx(Minus, { className: "h-3 w-3" }) }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "min-w-6 text-center text-sm", children: i.qty }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("button", { onClick: () => changeQty.mutate({
            productId: i.id,
            delta: 1
          }), className: "grid h-6 w-6 place-items-center rounded-full hover:bg-muted", children: /* @__PURE__ */ jsxRuntimeExports.jsx(Plus, { className: "h-3 w-3" }) })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("button", { onClick: () => removeItem.mutate(i.id), className: "text-muted-foreground hover:text-destructive", children: /* @__PURE__ */ jsxRuntimeExports.jsx(Trash2, { className: "h-4 w-4" }) })
      ] }, i.id)) }) }),
      cart.length > 0 && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "border-t border-border p-5", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-1.5 text-sm", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex justify-between text-muted-foreground", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Subtotal" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: formatNaira(cartTotal) })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex justify-between text-muted-foreground", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Delivery fee" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Free · estate rider" })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex justify-between border-t border-border pt-2 font-display text-xl", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Total" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-gold", children: formatNaira(cartTotal) })
          ] })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mt-3 text-xs text-muted-foreground", children: [
          "Pay from wallet · ",
          formatNaira(wallet?.balance ?? 0),
          " available"
        ] }),
        checkoutError && /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "mt-2 text-xs text-destructive", children: checkoutError }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs(Button, { className: "mt-4 w-full", onClick: handleCheckout, disabled: checkout.isPending, children: [
          "Checkout · ",
          formatNaira(cartTotal)
        ] })
      ] })
    ] }) })
  ] });
}
export {
  Marketplace as component
};
