import { useMemo, useState } from "react";
import { ShoppingCart, Wallet, CreditCard, Banknote, Loader2, MapPin, Zap } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/AppShell";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { formatOyaEatAmount } from "@/lib/oyadrop-format";
import {
  getEatCartExtras,
  normalizeCartLineAddons,
  formatOrderItemAddonsStorage,
} from "@/lib/cart-item-addons";
import {
  cartExtraLineTotal,
  mergeProductsWithCart,
  resolveCartLineProduct,
} from "@/lib/oya-eat-product";
import type { OyaEatCartItem, OyaShop, OyaShopProduct } from "@/hooks/useOyaEat";

type PaymentMethod = "wallet" | "paystack" | "cash";

type Props = {
  open: boolean;
  onClose: () => void;
  cartItems: OyaEatCartItem[];
  products: OyaShopProduct[];
  shops: OyaShop[];
  subtotal: number;
  vat: number;
  total: number;
  xpToEarn: number;
  coinsToEarn: number;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  deliveryAddressJson: string | null;
  cashEnabled: boolean;
  walletBalance: number;
  onConfirm: (input: {
    orderType: "delivery" | "takeaway";
    paymentMode: PaymentMethod;
    totalAmount: number;
    items: Array<{
      shopProductId: number;
      quantity: number;
      unitPrice: number;
      itemName: string;
      addons?: string | null;
      note?: string | null;
    }>;
    deliveryAddress?: string | null;
    pickupAddress?: string | null;
    orderSummary: Record<string, unknown>;
  }) => Promise<void>;
};

export function OyaEatCheckoutSheet({
  open,
  onClose,
  cartItems,
  products,
  shops,
  subtotal,
  vat,
  total,
  xpToEarn,
  coinsToEarn,
  customerName,
  deliveryAddressJson,
  cashEnabled,
  walletBalance,
  onConfirm,
}: Props) {
  const [orderType, setOrderType] = useState<"delivery" | "takeaway">("delivery");
  const [paymentMode, setPaymentMode] = useState<PaymentMethod>("wallet");
  const [processing, setProcessing] = useState(false);

  const shop = shops.find((s) => s.id === cartItems[0]?.shopId);
  const deliveryFee = orderType === "delivery" ? 1000 : 0;
  const finalTotal = subtotal + vat + deliveryFee;

  const orderItems = useMemo(() => {
    const stored = getEatCartExtras();
    return cartItems
      .map((item) => {
        const product = resolveCartLineProduct(item, products);
        if (!product) return null;
        const normalized = normalizeCartLineAddons(stored[item.id]);
        const addons =
          normalized.extras.length > 0 || normalized.complements.length > 0
            ? formatOrderItemAddonsStorage(normalized)
            : null;
        return {
          shopProductId: item.shopProductId,
          quantity: item.quantity,
          unitPrice: product.price,
          itemName: product.name,
          addons,
          note: product.description ?? null,
        };
      })
      .filter((row): row is NonNullable<typeof row> => row != null);
  }, [cartItems, products]);

  const unresolvedCartLines = cartItems.filter((item) => !resolveCartLineProduct(item, products));

  const handleConfirm = async () => {
    if (unresolvedCartLines.length > 0) {
      toast.error("Some cart items are still loading. Please wait a moment and try again.");
      return;
    }
    if (orderItems.length === 0) {
      toast.error("Your cart is empty");
      return;
    }
    if (!customerName.trim()) {
      toast.error("Name is required to place an order");
      return;
    }
    if (orderType === "delivery" && !deliveryAddressJson) {
      toast.error("Add a delivery location first");
      return;
    }
    if (paymentMode === "wallet" && walletBalance < finalTotal) {
      toast.error("Insufficient wallet balance");
      return;
    }

    const pickupAddress = shop?.address
      ? JSON.stringify({
          address: shop.address,
          coordinates:
            shop.latitude && shop.longitude
              ? { lat: Number(shop.latitude), lng: Number(shop.longitude) }
              : null,
        })
      : null;

    setProcessing(true);
    try {
      await onConfirm({
        orderType: orderType === "takeaway" ? "takeaway" : "delivery",
        paymentMode,
        totalAmount: finalTotal,
        items: orderItems,
        deliveryAddress: orderType === "delivery" ? deliveryAddressJson : null,
        pickupAddress,
        orderSummary: {
          itemCount: cartItems.reduce((s, i) => s + i.quantity, 0),
          itemsAmount: subtotal,
          vatAmount: vat,
          deliveryFeeAmount: deliveryFee,
          totalAmount: finalTotal,
          source: "oya_eat_myvila",
          renderedAt: new Date().toISOString(),
        },
      });
    } finally {
      setProcessing(false);
    }
  };

  const paymentOptions = [
    { id: "wallet" as const, label: "OyaDrop wallet", icon: Wallet },
    { id: "paystack" as const, label: "Card (Paystack)", icon: CreditCard },
    ...(cashEnabled ? [{ id: "cash" as const, label: "Cash on delivery", icon: Banknote }] : []),
  ];

  return (
    <Sheet open={open} onOpenChange={(v) => !v && onClose()}>
      <SheetContent side="bottom" className="max-h-[90vh] overflow-y-auto rounded-t-3xl">
        <SheetHeader>
          <SheetTitle>Checkout</SheetTitle>
        </SheetHeader>

        <div className="mt-4 space-y-6 pb-4">
          {shop && (
            <div className="rounded-xl border border-primary/20 bg-primary/5 p-3">
              <div className="flex gap-2">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                <div>
                  <p className="text-xs text-muted-foreground">Restaurant</p>
                  <p className="text-sm font-medium">{shop.businessName}</p>
                  {shop.address && <p className="text-xs text-muted-foreground">{shop.address}</p>}
                </div>
              </div>
            </div>
          )}

          <div>
            <p className="mb-2 text-sm font-semibold">Order type</p>
            <div className="grid grid-cols-2 gap-2">
              {(["delivery", "takeaway"] as const).map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => setOrderType(type)}
                  className={
                    "rounded-xl px-4 py-3 text-sm font-semibold transition-colors hairline " +
                    (orderType === type
                      ? "bg-primary text-primary-foreground"
                      : "bg-card text-muted-foreground hover:text-foreground")
                  }
                >
                  {type === "takeaway" ? "Pickup" : "Delivery"}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-sm font-semibold">Your items</p>
            {cartItems.map((item) => {
              const product = resolveCartLineProduct(item, products);
              if (!product) {
                return (
                  <div key={item.id} className="rounded-xl bg-muted/40 p-3 hairline">
                    <p className="text-sm text-muted-foreground">Loading item details…</p>
                    <p className="text-xs text-muted-foreground">Qty {item.quantity}</p>
                  </div>
                );
              }
              const { extras } = normalizeCartLineAddons(getEatCartExtras()[item.id]);
              let lineTotal = product.price * item.quantity;
              for (const extra of extras) {
                lineTotal += cartExtraLineTotal(extra, item.quantity);
              }
              return (
                <div key={item.id} className="rounded-xl bg-muted/40 p-3 hairline">
                  <p className="font-semibold">{product.name}</p>
                  {extras.length > 0 && (
                    <p className="text-xs text-muted-foreground">
                      {extras
                        .map((e) => `${e.name}${(e.quantity ?? 1) > 1 ? ` ×${e.quantity}` : ""}`)
                        .join(", ")}
                    </p>
                  )}
                  <p className="text-xs text-muted-foreground">Qty {item.quantity}</p>
                  <p className="text-sm font-bold text-primary">{formatOyaEatAmount(lineTotal)}</p>
                </div>
              );
            })}
          </div>

          <div className="rounded-xl border border-gold/30 bg-gold/10 p-3">
            <p className="mb-1 flex items-center gap-1 text-sm font-semibold">
              <Zap className="h-4 w-4 text-gold" />
              Rewards on this order
            </p>
            <p className="text-sm text-muted-foreground">
              +{xpToEarn} XP · +{coinsToEarn} OyaCoins
            </p>
          </div>

          <div>
            <p className="mb-2 text-sm font-semibold">Payment</p>
            <div className="space-y-2">
              {paymentOptions.map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setPaymentMode(id)}
                  className={
                    "flex w-full items-center gap-3 rounded-xl p-3 text-left transition-colors hairline " +
                    (paymentMode === id
                      ? "border-primary bg-primary/5"
                      : "bg-card hover:bg-muted/30")
                  }
                >
                  <Icon className="h-5 w-5 text-primary" />
                  <span className="text-sm font-medium">{label}</span>
                  {id === "wallet" && (
                    <span className="ml-auto text-xs text-muted-foreground">
                      {formatOyaEatAmount(walletBalance)}
                    </span>
                  )}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2 border-t border-border pt-3 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Subtotal</span>
              <span>{formatOyaEatAmount(subtotal)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">VAT (7.5%)</span>
              <span>{formatOyaEatAmount(vat)}</span>
            </div>
            {orderType === "delivery" && (
              <div className="flex justify-between">
                <span className="text-muted-foreground">Delivery fee</span>
                <span>{formatOyaEatAmount(deliveryFee)}</span>
              </div>
            )}
            <div className="flex justify-between border-t border-border pt-2 text-lg font-bold">
              <span>Total</span>
              <span className="text-primary">{formatOyaEatAmount(finalTotal)}</span>
            </div>
          </div>

          <div className="flex gap-3">
            <Button variant="outline" className="flex-1" onClick={onClose} disabled={processing}>
              Cancel
            </Button>
            <Button
              className="flex-1"
              onClick={() => void handleConfirm()}
              disabled={processing || unresolvedCartLines.length > 0 || orderItems.length === 0}
            >
              {processing ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Processing…
                </>
              ) : (
                <>
                  <ShoppingCart className="h-4 w-4" />
                  Place order
                </>
              )}
            </Button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
