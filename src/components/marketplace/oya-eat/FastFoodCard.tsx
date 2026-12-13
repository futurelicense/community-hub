import { useMemo, useState } from "react";
import { Star, Zap, Clock, Plus, Bell, Sparkles } from "lucide-react";
import { Button } from "@/components/AppShell";
import { formatOyaEatAmount } from "@/lib/oyadrop-format";
import {
  computeEatDiscountAmount,
  parseProductComplements,
  parseProductExtras,
  sumExtrasPrices,
} from "@/lib/oya-eat-product";
import type { AddToCartSelection, FastFoodItem } from "./types";

type Props = {
  item: FastFoodItem;
  onAddToCart: (itemId: string, selection?: AddToCartSelection) => void | Promise<void>;
  onAddToWaitlist?: (productId: number) => void | Promise<void>;
  onOpenAddToCartDialog?: (item: FastFoodItem) => void;
  isShopOpen?: boolean;
};

export function FastFoodCard({
  item,
  onAddToCart,
  onAddToWaitlist,
  onOpenAddToCartDialog,
  isShopOpen = true,
}: Props) {
  const [adding, setAdding] = useState(false);

  const parsedExtras = useMemo(() => parseProductExtras({ extras: item.extras }), [item.extras]);

  const parsedComplements = useMemo(
    () => parseProductComplements(item.complements),
    [item.complements],
  );

  const discountAmount = useMemo(
    () => computeEatDiscountAmount(item.price, item.discount, item.discountType),
    [item.discount, item.discountType, item.price],
  );

  const extrasTotal = useMemo(() => sumExtrasPrices(parsedExtras), [parsedExtras]);

  const totalWithExtras = useMemo(
    () => item.price + extrasTotal - discountAmount,
    [item.price, extrasTotal, discountAmount],
  );

  const hasCustomizations = parsedExtras.length > 0 || parsedComplements.length > 0;

  const handleAdd = async () => {
    if (item.isOutOfStock || !isShopOpen || adding) return;
    if (hasCustomizations && onOpenAddToCartDialog) {
      onOpenAddToCartDialog(item);
      return;
    }
    setAdding(true);
    try {
      await onAddToCart(item.id);
    } finally {
      setAdding(false);
    }
  };

  return (
    <article className="overflow-hidden rounded-2xl hairline bg-card animate-in fade-in duration-300">
      <div className="relative aspect-square bg-muted">
        <img src={item.image} alt={item.name} className="h-full w-full object-cover" />
        {item.isOutOfStock && (
          <div className="absolute inset-0 flex items-center justify-center bg-background/70">
            <span className="text-sm font-semibold">Out of stock</span>
          </div>
        )}
        {!item.isOutOfStock && (
          <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-lg bg-primary/90 px-2 py-0.5 text-[10px] font-bold text-primary-foreground">
            <Zap className="h-3 w-3" />+{item.xpReward} XP
          </span>
        )}
        {item.discount && item.discountType && (
          <span className="absolute right-2 top-2 rounded-lg bg-destructive px-2 py-0.5 text-xs font-bold text-destructive-foreground">
            {item.discountType === "percentage"
              ? `${item.discount}% OFF`
              : `${formatOyaEatAmount(parseFloat(item.discount) || 0)} OFF`}
          </span>
        )}
      </div>

      <div className="p-3">
        <p className="line-clamp-1 text-xs text-muted-foreground">{item.restaurant}</p>
        <h3 className="line-clamp-2 text-sm font-semibold leading-snug">{item.name}</h3>

        <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1">
            <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
            {item.rating} ({item.reviews})
          </span>
          <span className="inline-flex items-center gap-1">
            <Clock className="h-3 w-3" />
            {item.deliveryTime}
          </span>
        </div>

        <div className="mt-3 flex items-end justify-between gap-2">
          <div className="min-w-0 flex-1">
            {parsedExtras.length > 0 && (
              <div className="mb-2 space-y-0.5 text-xs text-primary">
                <div className="font-semibold">Extras</div>
                {parsedExtras.map((extra, i) => (
                  <div key={`${extra.name}-${i}`} className="pl-2 text-muted-foreground">
                    - {extra.name} — {formatOyaEatAmount(parseFloat(extra.price) || 0)}
                  </div>
                ))}
              </div>
            )}
            <div className="flex flex-wrap items-center gap-2">
              {discountAmount > 0 && (
                <span className="text-xs text-muted-foreground line-through">
                  {formatOyaEatAmount(item.price)}
                </span>
              )}
              <span className="text-lg font-bold text-primary">
                {formatOyaEatAmount(totalWithExtras)}
              </span>
            </div>
            {(parsedExtras.length > 0 || discountAmount > 0) && (
              <div className="mt-1 space-y-0.5 text-[11px] text-muted-foreground">
                <div>Base: {formatOyaEatAmount(item.price)}</div>
                {parsedExtras.length > 0 && <div>+ Extras: {formatOyaEatAmount(extrasTotal)}</div>}
                {discountAmount > 0 && <div>- Discount: {formatOyaEatAmount(discountAmount)}</div>}
              </div>
            )}
          </div>
        </div>

        {!isShopOpen ? (
          <p className="mt-3 rounded-xl border border-destructive/30 bg-destructive/10 px-3 py-2 text-center text-xs font-medium text-destructive">
            Restaurant closed
          </p>
        ) : item.isOutOfStock ? (
          <Button
            variant="outline"
            className="mt-3 w-full text-sm"
            disabled={item.isOnWaitlist}
            onClick={() => item.productId && onAddToWaitlist?.(item.productId)}
          >
            <Bell className="h-4 w-4" />
            {item.isOnWaitlist ? "On waitlist" : "Notify me"}
          </Button>
        ) : hasCustomizations ? (
          <Button
            className="mt-3 w-full text-sm"
            disabled={adding}
            onClick={() => void handleAdd()}
          >
            <Sparkles className="h-4 w-4" />
            Customize
          </Button>
        ) : (
          <Button
            className="mt-3 w-full text-sm"
            disabled={adding}
            onClick={() => void handleAdd()}
          >
            <Plus className="h-4 w-4" />
            {adding ? "Adding…" : "Add to cart"}
          </Button>
        )}
      </div>
    </article>
  );
}
