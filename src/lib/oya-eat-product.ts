import type { FastFoodItem } from "@/components/marketplace/oya-eat/types";
import type { OyaEatCartItem, OyaShopProduct } from "@/hooks/useOyaEat";

export type ParsedExtra = { name: string; price: string };

/** Parse extras JSON or legacy extraName/extraPrice fields (OyaDrop format). */
export function parseProductExtras(product: {
  extras?: string | null;
  extraName?: string | null;
  extraPrice?: string | number | null;
}): ParsedExtra[] {
  if (product.extras) {
    try {
      const parsed = JSON.parse(product.extras) as Array<{
        name?: string;
        price?: string | number;
      }>;
      if (Array.isArray(parsed)) {
        return parsed.map((e) => ({
          name: e.name || "Extra",
          price: String(e.price ?? "0"),
        }));
      }
    } catch {
      /* fall through to legacy */
    }
  }
  if (product.extraName && product.extraPrice != null && product.extraPrice !== "") {
    return [{ name: product.extraName, price: String(product.extraPrice) }];
  }
  return [];
}

/** Extras as stored on API / FastFoodItem.extras JSON string. */
export function serializeProductExtras(product: {
  extras?: string | null;
  extraName?: string | null;
  extraPrice?: string | number | null;
}): string | null {
  const parsed = parseProductExtras(product);
  if (parsed.length === 0) {
    return product.extras ?? null;
  }
  return JSON.stringify(parsed);
}

export function parseProductComplements(complements?: string | null): Array<{ name: string }> {
  if (!complements) return [];
  try {
    const p = JSON.parse(complements);
    return Array.isArray(p) ? p.map((c: { name?: string }) => ({ name: c.name || "" })) : [];
  } catch {
    return [];
  }
}

/** Discount in naira — no kobo conversion. */
export function computeEatDiscountAmount(
  price: number,
  discount?: string | null,
  discountType?: string | null,
): number {
  if (!discount || !discountType) return 0;
  const discountValue = parseFloat(discount);
  if (Number.isNaN(discountValue)) return 0;
  if (discountType === "percentage") return (price * discountValue) / 100;
  return discountValue;
}

export function sumExtrasPrices(extras: ParsedExtra[]): number {
  return extras.reduce((sum, extra) => {
    const price = parseFloat(extra.price) || 0;
    return sum + (Number.isNaN(price) ? 0 : price);
  }, 0);
}

export function shopProductToFastFoodItem(
  product: OyaShopProduct,
  ctx: {
    shopName: string;
    shopRating: number;
    shopReviews: number;
    xpReward: number;
    waitlistIds: Set<number>;
  },
): FastFoodItem {
  return {
    id: String(product.id),
    name: product.name,
    price: product.price,
    image:
      product.image ||
      "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=600&h=450&fit=crop",
    rating: ctx.shopRating,
    reviews: ctx.shopReviews,
    restaurant: ctx.shopName,
    xpReward: ctx.xpReward,
    deliveryTime: "15–20 min",
    isOutOfStock: product.stock === 0,
    productId: product.id,
    isOnWaitlist: ctx.waitlistIds.has(product.id),
    discount: product.discount ?? null,
    discountType: (product.discountType as FastFoodItem["discountType"]) ?? null,
    extras: serializeProductExtras(product),
    complements: product.complements ?? null,
  };
}

/** Line total for cart extras — amounts as-is, no /100 or *100. */
export function cartExtraLineTotal(
  extra: { price: string | number; quantity?: number },
  cartQty: number,
): number {
  const unit = parseFloat(String(extra.price)) || 0;
  const qty = extra.quantity || 1;
  return unit * qty * cartQty;
}

function normalizeShopProductRow(p: OyaShopProduct): OyaShopProduct {
  return {
    ...p,
    price: Number(p.price) || 0,
    shopId: Number(p.shopId) || p.shopId,
  };
}

/** Resolve product for a cart line — catalog list first, then embedded cart payload. */
export function resolveCartLineProduct(
  item: OyaEatCartItem,
  products: OyaShopProduct[],
): OyaShopProduct | undefined {
  const productId = Number(item.shopProductId);
  const fromList = products.find((p) => Number(p.id) === productId);
  if (fromList) return fromList;
  if (item.product) return normalizeShopProductRow(item.product);
  return undefined;
}

/** Catalog plus any products embedded on cart lines (for checkout before all=true finishes). */
export function mergeProductsWithCart(
  products: OyaShopProduct[],
  cartItems: OyaEatCartItem[],
): OyaShopProduct[] {
  const byId = new Map<number, OyaShopProduct>();
  for (const p of products) byId.set(Number(p.id), p);
  for (const item of cartItems) {
    const id = Number(item.shopProductId);
    if (!byId.has(id) && item.product) {
      byId.set(id, normalizeShopProductRow(item.product));
    }
  }
  return [...byId.values()];
}
