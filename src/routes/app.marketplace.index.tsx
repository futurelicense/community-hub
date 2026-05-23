import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { AppShell, Card, Button, Badge } from "@/components/AppShell";
import { useStore, formatNaira } from "@/lib/store";
import { ShoppingBag, Plus, Minus, Trash2, Check, ShoppingCart, Search, X } from "lucide-react";

export const Route = createFileRoute("/app/marketplace/")({
  component: Marketplace,
});

type Product = { id: string; name: string; price: number; vendor: string; category: string; emoji: string; unit: string };

const CATS = ["All", "Groceries", "Gas", "Water", "Pharmacy", "Food", "Laundry", "Cleaning"];

const PRODUCTS: Product[] = [
  { id: "p1", name: "Premium rice (5kg)", price: 9500, vendor: "FreshMart", category: "Groceries", emoji: "🍚", unit: "bag" },
  { id: "p2", name: "Cooking gas refill (12.5kg)", price: 11500, vendor: "GasNow", category: "Gas", emoji: "🔥", unit: "cylinder" },
  { id: "p3", name: "Bottled water (75cl × 12)", price: 3200, vendor: "PureFlow", category: "Water", emoji: "💧", unit: "pack" },
  { id: "p4", name: "Paracetamol 500mg", price: 850, vendor: "MediCare", category: "Pharmacy", emoji: "💊", unit: "pack" },
  { id: "p5", name: "Jollof rice + chicken", price: 4500, vendor: "Mama T Kitchen", category: "Food", emoji: "🍛", unit: "plate" },
  { id: "p6", name: "Laundry wash & fold", price: 6000, vendor: "Cleanly", category: "Laundry", emoji: "👕", unit: "load" },
  { id: "p7", name: "Premium tomatoes (basket)", price: 7500, vendor: "FreshMart", category: "Groceries", emoji: "🍅", unit: "basket" },
  { id: "p8", name: "Apartment deep-clean", price: 18000, vendor: "Shine Services", category: "Cleaning", emoji: "🧼", unit: "session" },
  { id: "p9", name: "Plantain bunch", price: 4200, vendor: "FreshMart", category: "Groceries", emoji: "🍌", unit: "bunch" },
  { id: "p10", name: "Suya combo", price: 3800, vendor: "Suya Spot", category: "Food", emoji: "🍢", unit: "wrap" },
];

function Marketplace() {
  const { store, update } = useStore();
  const [cat, setCat] = useState("All");
  const [query, setQuery] = useState("");
  const [cartOpen, setCartOpen] = useState(false);
  const [success, setSuccess] = useState<string | null>(null);

  const filtered = PRODUCTS.filter(
    (p) => (cat === "All" || p.category === cat) && (!query || p.name.toLowerCase().includes(query.toLowerCase()))
  );

  const cartCount = store.cart.reduce((s, i) => s + i.qty, 0);
  const cartTotal = store.cart.reduce((s, i) => s + i.qty * i.price, 0);

  const addToCart = (p: Product) => {
    update((s) => {
      const existing = s.cart.find((i) => i.id === p.id);
      const cart = existing
        ? s.cart.map((i) => (i.id === p.id ? { ...i, qty: i.qty + 1 } : i))
        : [...s.cart, { id: p.id, name: p.name, price: p.price, qty: 1, vendor: p.vendor }];
      return { ...s, cart };
    });
  };

  const changeQty = (id: string, delta: number) => {
    update((s) => ({
      ...s,
      cart: s.cart
        .map((i) => (i.id === id ? { ...i, qty: i.qty + delta } : i))
        .filter((i) => i.qty > 0),
    }));
  };

  const removeItem = (id: string) => {
    update((s) => ({ ...s, cart: s.cart.filter((i) => i.id !== id) }));
  };

  const checkout = () => {
    if (cartTotal === 0) return;
    if (store.wallet.balance < cartTotal) {
      alert("Insufficient wallet balance. Top up first.");
      return;
    }
    update((s) => ({
      ...s,
      wallet: {
        balance: s.wallet.balance - cartTotal,
        transactions: [
          { id: crypto.randomUUID(), label: `Marketplace · ${s.cart.length} items`, amount: -cartTotal, kind: "marketplace", at: Date.now() },
          ...s.wallet.transactions,
        ],
      },
      cart: [],
    }));
    setCartOpen(false);
    setSuccess("Order placed. A verified rider has been dispatched.");
    setTimeout(() => setSuccess(null), 4000);
  };

  return (
    <AppShell
      title="Community marketplace"
      subtitle="Verified vendors. Estate-scoped delivery."
      actions={
        <Button onClick={() => setCartOpen(true)}>
          <ShoppingCart className="h-4 w-4" /> Cart ({cartCount})
        </Button>
      }
    >
      {success && (
        <div className="mb-6 flex items-center gap-3 rounded-2xl bg-success/10 p-4 hairline border-success/30">
          <div className="grid h-9 w-9 place-items-center rounded-lg bg-success/20 text-success"><Check className="h-4 w-4" /></div>
          <div className="text-sm">{success}</div>
        </div>
      )}

      {/* Search + categories */}
      <div className="mb-6 space-y-4">
        <div className="relative max-w-md">
          <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-muted-foreground" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search products, vendors..."
            className="w-full rounded-full border border-border bg-card/60 py-2.5 pl-10 pr-4 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          {CATS.map((c) => (
            <button
              key={c}
              onClick={() => setCat(c)}
              className={"rounded-full px-4 py-1.5 text-sm transition " + (cat === c ? "bg-gold-gradient text-primary-foreground shadow-glow" : "hairline text-muted-foreground hover:text-foreground hover:bg-card")}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {filtered.map((p) => (
          <div key={p.id} className="group flex flex-col overflow-hidden rounded-2xl hairline bg-card transition hover:-translate-y-0.5 hover:shadow-card">
            <div className="grid h-36 place-items-center bg-gradient-to-br from-primary/15 to-background text-6xl">{p.emoji}</div>
            <div className="flex flex-1 flex-col p-4">
              <Badge tone="muted">{p.category}</Badge>
              <h3 className="mt-2 text-sm font-medium leading-snug">{p.name}</h3>
              <div className="mt-1 text-xs text-muted-foreground">{p.vendor} · per {p.unit}</div>
              <div className="mt-3 flex items-center justify-between">
                <div className="font-display text-lg text-gold">{formatNaira(p.price)}</div>
                <button
                  onClick={() => addToCart(p)}
                  className="grid h-9 w-9 place-items-center rounded-full bg-gold-gradient text-primary-foreground shadow-glow hover:brightness-110"
                  aria-label="Add to cart"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {filtered.length === 0 && (
        <Card className="!p-12 text-center">
          <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-primary/15 text-gold"><ShoppingBag className="h-6 w-6" /></div>
          <h2 className="mt-4 font-display text-2xl">Nothing matches</h2>
          <p className="mt-2 text-sm text-muted-foreground">Try a different category or search term.</p>
        </Card>
      )}

      {/* Cart drawer */}
      {cartOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-background/70 backdrop-blur-sm" onClick={() => setCartOpen(false)}>
          <div className="flex h-full w-full max-w-md flex-col bg-card hairline" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-border p-5">
              <h3 className="font-display text-2xl">Your cart</h3>
              <button onClick={() => setCartOpen(false)} className="grid h-9 w-9 place-items-center rounded-lg hairline"><X className="h-4 w-4" /></button>
            </div>

            <div className="flex-1 overflow-y-auto p-5">
              {store.cart.length === 0 ? (
                <div className="grid place-items-center py-20 text-center">
                  <ShoppingCart className="h-10 w-10 text-muted-foreground" />
                  <p className="mt-3 text-sm text-muted-foreground">Your cart is empty</p>
                </div>
              ) : (
                <ul className="space-y-3">
                  {store.cart.map((i) => (
                    <li key={i.id} className="flex items-center gap-3 rounded-xl bg-background/50 p-3 hairline">
                      <div className="flex-1">
                        <div className="text-sm font-medium">{i.name}</div>
                        <div className="text-xs text-muted-foreground">{i.vendor} · {formatNaira(i.price)}</div>
                      </div>
                      <div className="flex items-center gap-1.5 rounded-full hairline px-2 py-1">
                        <button onClick={() => changeQty(i.id, -1)} className="grid h-6 w-6 place-items-center rounded-full hover:bg-muted"><Minus className="h-3 w-3" /></button>
                        <span className="min-w-6 text-center text-sm">{i.qty}</span>
                        <button onClick={() => changeQty(i.id, 1)} className="grid h-6 w-6 place-items-center rounded-full hover:bg-muted"><Plus className="h-3 w-3" /></button>
                      </div>
                      <button onClick={() => removeItem(i.id)} className="text-muted-foreground hover:text-destructive"><Trash2 className="h-4 w-4" /></button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {store.cart.length > 0 && (
              <div className="border-t border-border p-5">
                <div className="space-y-1.5 text-sm">
                  <div className="flex justify-between text-muted-foreground"><span>Subtotal</span><span>{formatNaira(cartTotal)}</span></div>
                  <div className="flex justify-between text-muted-foreground"><span>Delivery fee</span><span>Free · estate rider</span></div>
                  <div className="flex justify-between border-t border-border pt-2 font-display text-xl">
                    <span>Total</span><span className="text-gold">{formatNaira(cartTotal)}</span>
                  </div>
                </div>
                <div className="mt-3 text-xs text-muted-foreground">Pay from wallet · {formatNaira(store.wallet.balance)} available</div>
                <Button className="mt-4 w-full" onClick={checkout}>Checkout · {formatNaira(cartTotal)}</Button>
              </div>
            )}
          </div>
        </div>
      )}
    </AppShell>
  );
}
