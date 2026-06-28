export interface FastFoodItem {
  id: string;
  name: string;
  price: number;
  image: string;
  rating: number;
  reviews: number;
  restaurant: string;
  xpReward: number;
  deliveryTime: string;
  isOutOfStock?: boolean;
  productId?: number;
  isOnWaitlist?: boolean;
  discount?: string | null;
  discountType?: "percentage" | "fixed" | null;
  extras?: string | null;
  complements?: string | null;
}

export interface ExtraSelection {
  name: string;
  price: string;
  quantity: number;
  selected: boolean;
}

export interface ComplementSelection {
  name: string;
  selected: boolean;
}

export type AddToCartSelection = {
  extras: ExtraSelection[];
  complements: ComplementSelection[];
};
