import { Link } from "@tanstack/react-router";
import { Button } from "@/components/AppShell";
import { formatNaira } from "@/lib/format";
import { Plus, Minus, Trash2, Check, ShoppingCart, X } from "lucide-react";
import { useCart, useCartMutations } from "@/hooks/useMarketplace";
import { useWallet } from "@/hooks/useWallet";
import { useState } from "react";

type MarketplaceCartSheetProps = {
  open: boolean;
  onClose: () => void;
  onSuccess?: (message: string) => void;
};

export function MarketplaceCartSheet({ open, onClose, onSuccess }: MarketplaceCartSheetProps) {
  const { data: cart = [] } = useCart();
  const { data: wallet } = useWallet();
  const { changeQty, removeItem, checkout } = useCartMutations();
  const [checkoutError, setCheckoutError] = useState<string | null>(null);

  const cartTotal = cart.reduce((s, i) => s + i.qty * i.price, 0);

  const handleCheckout = async () => {
    setCheckoutError(null);
    try {
      const result = await checkout.mutateAsync();
      onClose();
      const ref = result?.order_id ? result.order_id.slice(0, 8).toUpperCase() : "";
      onSuccess?.(
        ref
          ? `Order #${ref} placed. Wallet debited. Track it under Orders.`
          : "Order placed. Wallet debited. View under Orders.",
      );
    } catch (e) {
      const msg = (e as Error).message;
      setCheckoutError(
        msg.includes("Insufficient") ? "Insufficient wallet balance. Top up first." : msg,
      );
    }
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-background/70 backdrop-blur-sm animate-in fade-in duration-300"
      onClick={onClose}
    >
      <div
        className="flex h-full w-full max-w-md flex-col bg-card hairline animate-in slide-in-from-right duration-500 ease-out"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-border p-5">
          <h3 className="font-display text-2xl">Your cart</h3>
          <button onClick={onClose} className="grid h-9 w-9 place-items-center rounded-lg hairline">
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
                <li
                  key={i.id}
                  className="flex items-center gap-3 rounded-xl bg-background/50 p-3 hairline animate-in fade-in slide-in-from-bottom-2 duration-300"
                >
                  <div className="flex-1">
                    <div className="text-sm font-medium">{i.name}</div>
                    <div className="text-xs text-muted-foreground">
                      {i.vendor} · {formatNaira(i.price)}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 rounded-full hairline px-2 py-1">
                    <button
                      aria-label="Decrease quantity"
                      onClick={() => changeQty.mutate({ productId: i.id, delta: -1 })}
                      className="grid h-6 w-6 place-items-center rounded-full hover:bg-muted"
                    >
                      <Minus className="h-3 w-3" />
                    </button>
                    <span className="min-w-6 text-center text-sm">{i.qty}</span>
                    <button
                      aria-label="Increase quantity"
                      onClick={() => changeQty.mutate({ productId: i.id, delta: 1 })}
                      className="grid h-6 w-6 place-items-center rounded-full hover:bg-muted"
                    >
                      <Plus className="h-3 w-3" />
                    </button>
                  </div>
                  <button
                    aria-label="Remove"
                    onClick={() => removeItem.mutate(i.id)}
                    className="text-muted-foreground hover:text-destructive"
                  >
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
  );
}

export function MarketplaceSuccessBanner({
  message,
  onDismiss,
}: {
  message: string;
  onDismiss?: () => void;
}) {
  return (
    <div className="mb-6 flex items-center gap-3 rounded-2xl bg-success/10 p-4 hairline border-success/30 animate-in fade-in slide-in-from-top-2 duration-500">
      <div className="grid h-9 w-9 place-items-center rounded-lg bg-success/20 text-success">
        <Check className="h-4 w-4" />
      </div>
      <div className="text-sm">
        {message}{" "}
        <Link to="/app/orders" className="text-gold hover:underline">
          View orders
        </Link>
      </div>
      {onDismiss && (
        <button onClick={onDismiss} className="ml-auto text-muted-foreground hover:text-foreground">
          <X className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}
