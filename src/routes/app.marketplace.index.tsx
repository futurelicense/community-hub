import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { AppShell, Card, Button, Badge } from "@/components/AppShell";
import { formatNaira } from "@/lib/format";
import { ShoppingBag, Plus, Minus, Trash2, Check, ShoppingCart, Search, X } from "lucide-react";
import { requireEstateModule } from "@/lib/guards";
import { useProducts, useCart, useCartMutations } from "@/hooks/useMarketplace";
import { useWallet } from "@/hooks/useWallet";

export const Route = createFileRoute("/app/marketplace/")({
  beforeLoad: () => requireEstateModule("marketplace"),
  component: Marketplace,
});

const CATS = ["All", "Groceries", "Gas", "Water", "Pharmacy", "Food", "Laundry", "Cleaning"];

function Marketplace() {
  const { data: products = [], isLoading, isError, error, refetch } = useProducts();
  const { data: cart = [] } = useCart();
  const { data: wallet } = useWallet();
  const { addToCart, changeQty, removeItem, checkout } = useCartMutations();
  const [cat, setCat] = useState("All");
  const [query, setQuery] = useState("");
  const [cartOpen, setCartOpen] = useState(false);
  const [success, setSuccess] = useState<string | null>(null);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);

  const filtered = products.filter((p) => {
    const name = (p.name ?? "").toLowerCase();
    const q = query.toLowerCase();
    return (cat === "All" || p.category === cat) && (!q || name.includes(q));
  });

  const cartCount = cart.reduce((s, i) => s + i.qty, 0);
  const cartTotal = cart.reduce((s, i) => s + i.qty * i.price, 0);

  const handleCheckout = async () => {
    setCheckoutError(null);
    try {
      const result = await checkout.mutateAsync();
      setCartOpen(false);
      const ref = result?.order_id ? result.order_id.slice(0, 8).toUpperCase() : "";
      setSuccess(
        ref
          ? `Order #${ref} placed. Wallet debited. Track it under Orders.`
          : "Order placed. Wallet debited. View under Orders.",
      );
      setTimeout(() => setSuccess(null), 6000);
    } catch (e) {
      const msg = (e as Error).message;
      setCheckoutError(msg.includes("Insufficient") ? "Insufficient wallet balance. Top up first." : msg);
    }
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
          <div className="grid h-9 w-9 place-items-center rounded-lg bg-success/20 text-success">
            <Check className="h-4 w-4" />
          </div>
          <div className="text-sm">
            {success}{" "}
            <Link to="/app/orders" className="text-gold hover:underline">
              View orders
            </Link>
          </div>
        </div>
      )}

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
              className={
                "rounded-full px-4 py-1.5 text-sm transition " +
                (cat === c ? "bg-gold-gradient text-primary-foreground shadow-glow" : "hairline text-muted-foreground hover:text-foreground hover:bg-card")
              }
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      {isError ? (
        <Card className="!p-12 text-center">
          <h2 className="font-display text-xl">Could not load products</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            {(error as Error)?.message ?? "Please check your connection and try again."}
          </p>
          <Button className="mt-6" onClick={() => void refetch()}>
            Try again
          </Button>
        </Card>
      ) : isLoading ? (
        <Card className="!p-12 text-center text-sm text-muted-foreground">Loading products…</Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filtered.map((p) => (
            <div
              key={p.id}
              className="group flex flex-col overflow-hidden rounded-2xl hairline bg-card transition hover:-translate-y-0.5 hover:shadow-card"
            >
              <div className="grid h-36 place-items-center bg-gradient-to-br from-primary/15 to-background text-6xl">{p.emoji}</div>
              <div className="flex flex-1 flex-col p-4">
                <Badge tone="muted">{p.category}</Badge>
                <h3 className="mt-2 text-sm font-medium leading-snug">{p.name}</h3>
                <div className="mt-1 text-xs text-muted-foreground">
                  {p.vendor} · per {p.unit}
                </div>
                <div className="mt-3 flex items-center justify-between">
                  <div className="font-display text-lg text-gold">{formatNaira(p.price)}</div>
                  <button
                    onClick={() => addToCart.mutate(p.id)}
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
      )}

      {!isLoading && filtered.length === 0 && (
        <Card className="!p-12 text-center">
          <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-primary/15 text-gold">
            <ShoppingBag className="h-6 w-6" />
          </div>
          <h2 className="mt-4 font-display text-2xl">Nothing matches</h2>
          <p className="mt-2 text-sm text-muted-foreground">Try a different category or search term.</p>
        </Card>
      )}

      {cartOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-background/70 backdrop-blur-sm" onClick={() => setCartOpen(false)}>
          <div className="flex h-full w-full max-w-md flex-col bg-card hairline" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-border p-5">
              <h3 className="font-display text-2xl">Your cart</h3>
              <button onClick={() => setCartOpen(false)} className="grid h-9 w-9 place-items-center rounded-lg hairline">
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5">
              {cart.length === 0 ? (
                <div className="grid place-items-center py-20 text-center">
                  <ShoppingCart className="h-10 w-10 text-muted-foreground" />
                  <p className="mt-3 text-sm text-muted-foreground">Your cart is empty</p>
                </div>
              ) : (
                <ul className="space-y-3">
                  {cart.map((i) => (
                    <li key={i.id} className="flex items-center gap-3 rounded-xl bg-background/50 p-3 hairline">
                      <div className="flex-1">
                        <div className="text-sm font-medium">{i.name}</div>
                        <div className="text-xs text-muted-foreground">
                          {i.vendor} · {formatNaira(i.price)}
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 rounded-full hairline px-2 py-1">
                        <button
                          onClick={() => changeQty.mutate({ productId: i.id, delta: -1 })}
                          className="grid h-6 w-6 place-items-center rounded-full hover:bg-muted"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="min-w-6 text-center text-sm">{i.qty}</span>
                        <button
                          onClick={() => changeQty.mutate({ productId: i.id, delta: 1 })}
                          className="grid h-6 w-6 place-items-center rounded-full hover:bg-muted"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>
                      <button onClick={() => removeItem.mutate(i.id)} className="text-muted-foreground hover:text-destructive">
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {cart.length > 0 && (
              <div className="border-t border-border p-5">
                <div className="space-y-1.5 text-sm">
                  <div className="flex justify-between text-muted-foreground">
                    <span>Subtotal</span>
                    <span>{formatNaira(cartTotal)}</span>
                  </div>
                  <div className="flex justify-between text-muted-foreground">
                    <span>Delivery fee</span>
                    <span>Free · estate rider</span>
                  </div>
                  <div className="flex justify-between border-t border-border pt-2 font-display text-xl">
                    <span>Total</span>
                    <span className="text-gold">{formatNaira(cartTotal)}</span>
                  </div>
                </div>
                <div className="mt-3 text-xs text-muted-foreground">
                  Pay from wallet · {formatNaira(wallet?.balance ?? 0)} available
                </div>
                {checkoutError && <p className="mt-2 text-xs text-destructive">{checkoutError}</p>}
                <Button className="mt-4 w-full" onClick={handleCheckout} disabled={checkout.isPending}>
                  Checkout · {formatNaira(cartTotal)}
                </Button>
              </div>
            )}
          </div>
        </div>
      )}
    </AppShell>
  );
}
