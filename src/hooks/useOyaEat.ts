import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import { mirrorContextFromMembership, mirrorOyaDropOrder } from "@/lib/mirror-oyadrop-order";
import { oyaUserApi, OyaDropApiError } from "@/lib/oyadrop-api";
import {
  provisionOyaDropGuestUser,
  useOyaDropUserId,
  useSyncOyaDropUser,
  isFixedOyaDropClerkUserId,
  getOyaDropClerkUserId,
} from "@/hooks/useOyaBuy";

export type OyaShop = {
  id: number;
  userId?: number;
  name: string;
  businessName: string;
  description?: string | null;
  logo?: string | null;
  address?: string | null;
  city?: string | null;
  latitude?: string | number | null;
  longitude?: string | number | null;
  rating?: string | number | null;
  reviewCount?: number | null;
  isActive?: boolean;
  businessHours?: string | null;
};

export type OyaShopProduct = {
  id: number;
  shopId: number;
  name: string;
  description?: string | null;
  price: number;
  stock: number;
  image?: string | null;
  category?: string | null;
  categoryId?: number | null;
  isAvailable: boolean;
  isAvailableForDay?: boolean;
  discount?: string | null;
  discountType?: string | null;
  extras?: string | null;
  complements?: string | null;
  extraName?: string | null;
  extraPrice?: string | number | null;
  createdAt?: string;
};

export type OyaEatCartItem = {
  id: number;
  shopProductId: number;
  shopId: number;
  quantity: number;
  product?: OyaShopProduct;
};

export type OyaShopCategory = {
  id: number;
  shopId: number;
  name: string;
  image?: string | null;
  xpReward: number;
  color: string;
  isActive: boolean;
};

export type OyaSmartSuggestion = {
  id: number;
  address: string;
  latitude?: number | null;
  longitude?: number | null;
  city?: string | null;
  state?: string | null;
  country?: string | null;
};

export type OyaEatOrder = {
  id: number;
  storeOrderInvoiceId?: string;
  shopId: number;
  status: string;
  orderType?: string;
  paymentMode?: string;
  createdAt: string;
  invoice?: { totalAmount?: number };
};

export const oyaEatKeys = {
  shops: ["oya-eat", "shops"] as const,
  products: (shopId: number | null) => ["oya-eat", "products", shopId] as const,
  categories: ["oya-eat", "categories"] as const,
  cart: (userId: string) => ["oya-eat", "cart", userId] as const,
  orders: (userId: string) => ["oya-eat", "orders", userId] as const,
  suggestion: (userId: string) => ["oya-eat", "suggestion", userId] as const,
  waitlist: (userId: string) => ["oya-eat", "waitlist", userId] as const,
};

export {
  useOyaDropUserId,
  useSyncOyaDropUser,
  provisionOyaDropGuestUser,
  getOyaDropClerkUserId,
  isFixedOyaDropClerkUserId,
};

function normalizeOyaList<T>(
  data: T[] | { shops?: T[]; products?: T[]; categories?: T[]; data?: T[] } | null | undefined,
): T[] {
  if (Array.isArray(data)) return data;
  if (data && typeof data === "object") {
    if ("shops" in data && Array.isArray(data.shops)) return data.shops;
    if ("products" in data && Array.isArray(data.products)) return data.products;
    if ("categories" in data && Array.isArray(data.categories)) return data.categories;
    if ("data" in data && Array.isArray(data.data)) return data.data;
  }
  return [];
}

/** Oya Eat queries can run once clerkUserId is known; fixed-id deployments skip sync-user. */
function useOyaEatQueryEnabled() {
  const userId = useOyaDropUserId();
  const sync = useSyncOyaDropUser();
  const skipSync = isFixedOyaDropClerkUserId();
  const enabled = Boolean(userId) && (skipSync || sync.isSuccess);
  return { userId, sync, enabled, skipSync };
}

export function useOyaShops() {
  const { userId, enabled, skipSync } = useOyaEatQueryEnabled();
  return useQuery({
    queryKey: [...oyaEatKeys.shops, userId],
    queryFn: async () => {
      console.log("[Oya Eat] fetching shops…", { userId, skipSync });
      const data = await oyaUserApi<OyaShop[] | { shops?: OyaShop[] }>(
        "/api/external/oya-eat/shops",
        userId!,
      );
      const shops = normalizeOyaList(data);
      console.log("[Oya Eat] shops loaded", shops.length, shops);
      return shops;
    },
    enabled,
    staleTime: 60_000,
    retry: 2,
    refetchOnMount: "always",
  });
}

function normalizeShopProducts(
  data: OyaShopProduct[] | { products?: OyaShopProduct[] },
): OyaShopProduct[] {
  const list = Array.isArray(data) ? data : (data.products ?? []);
  return list.map((p) => ({
    ...p,
    price: Number(p.price) || 0,
    shopId: Number(p.shopId) || p.shopId,
  }));
}

/** All shop products in one request — OyaDrop per-shop filter often returns empty. */
export function useOyaAllShopProducts() {
  const { userId, enabled } = useOyaEatQueryEnabled();
  return useQuery({
    queryKey: [...oyaEatKeys.products(null), "all", userId],
    enabled,
    queryFn: async () => {
      console.log("[Oya Eat] fetching all products…", { userId });
      const data = await oyaUserApi<OyaShopProduct[] | { products?: OyaShopProduct[] }>(
        "/api/external/oya-eat/shop-products?all=true",
        userId!,
      );
      const products = normalizeShopProducts(data);
      console.log("[Oya Eat] all products loaded", products.length);
      return products;
    },
    staleTime: 60_000,
    retry: 2,
  });
}

export function useOyaShopProducts(shopId: number | null) {
  const { userId, enabled } = useOyaEatQueryEnabled();
  return useQuery({
    queryKey: [...oyaEatKeys.products(shopId), userId],
    enabled: enabled && shopId != null,
    queryFn: async () => {
      const path = `/api/external/oya-eat/shop-products?shopId=${shopId}`;
      console.log("[Oya Eat] fetching products…", { path, userId, shopId });
      const data = await oyaUserApi<OyaShopProduct[] | { products?: OyaShopProduct[] }>(
        path,
        userId!,
      );
      const products = normalizeShopProducts(data);
      console.log("[Oya Eat] products loaded", products.length, "shopId", shopId);
      return products;
    },
    staleTime: 30_000,
    retry: 2,
  });
}

/** Fetch products for several shops in parallel (avoids one huge all-products payload). */
export function useOyaShopProductsBatch(shopIds: number[]) {
  const { userId, enabled } = useOyaEatQueryEnabled();
  const ids = [...new Set(shopIds)].filter((id) => id > 0).sort((a, b) => a - b);

  return useQuery({
    queryKey: [...oyaEatKeys.products(null), "batch", ids.join(","), userId],
    enabled: enabled && ids.length > 0,
    queryFn: async () => {
      console.log("[Oya Eat] batch fetching products…", { shopIds: ids, userId });
      const batches = await Promise.all(
        ids.map(async (shopId) => {
          try {
            const data = await oyaUserApi<OyaShopProduct[] | { products?: OyaShopProduct[] }>(
              `/api/external/oya-eat/shop-products?shopId=${shopId}`,
              userId!,
            );
            return normalizeShopProducts(data);
          } catch (e) {
            console.warn("[Oya Eat] products failed for shop", shopId, e);
            return [] as OyaShopProduct[];
          }
        }),
      );
      const products = batches.flat();
      console.log("[Oya Eat] batch products loaded", products.length);
      return products;
    },
    staleTime: 60_000,
    retry: 1,
  });
}

export function useOyaShopCategories() {
  const { userId, enabled } = useOyaEatQueryEnabled();
  return useQuery({
    queryKey: [...oyaEatKeys.categories, userId],
    enabled,
    queryFn: async () => {
      console.log("[Oya Eat] fetching categories…", { userId });
      const data = await oyaUserApi<OyaShopCategory[] | { categories?: OyaShopCategory[] }>(
        "/api/external/oya-eat/shop-categories?all=true",
        userId!,
      );
      const categories = normalizeOyaList(data);
      console.log("[Oya Eat] categories loaded", categories.length);
      return categories;
    },
    staleTime: 60_000,
  });
}

export function useOyaEatCart() {
  const { userId, enabled } = useOyaEatQueryEnabled();
  return useQuery({
    queryKey: oyaEatKeys.cart(userId ?? ""),
    enabled,
    queryFn: async () => {
      const data = await oyaUserApi<OyaEatCartItem[]>("/api/external/oya-eat/cart", userId!);
      return Array.isArray(data) ? data : [];
    },
    staleTime: 0,
  });
}

function invalidateEatCart(qc: ReturnType<typeof useQueryClient>, userId: string | null) {
  if (userId) qc.invalidateQueries({ queryKey: oyaEatKeys.cart(userId) });
}

async function ensureGuest(
  user: { id: string; email?: string | null },
  profile: { full_name?: string | null; phone?: string | null } | null,
) {
  if (isFixedOyaDropClerkUserId()) return;
  if (!user.email) throw new Error("Sign in required");
  await provisionOyaDropGuestUser({
    myvilaUserId: user.id,
    clerkUserId: getOyaDropClerkUserId(user.id) ?? undefined,
    email: user.email,
    name: profile?.full_name?.trim() || user.email.split("@")[0] || "Resident",
    phoneNumber: profile?.phone,
  });
}

export function useAddToOyaEatCart() {
  const qc = useQueryClient();
  const userId = useOyaDropUserId();
  const { user, profile } = useAuth();

  return useMutation({
    mutationFn: async (input: { shopProductId: number; shopId: number; quantity?: number }) => {
      if (!userId) throw new Error("Sign in required");
      if (!isFixedOyaDropClerkUserId()) {
        if (!user?.id) throw new Error("Sign in required");
        await ensureGuest(user, profile);
      }
      return oyaUserApi<{ id?: number }>("/api/external/oya-eat/cart", userId, {
        method: "POST",
        body: input,
      });
    },
    onSuccess: () => {
      invalidateEatCart(qc, userId);
      toast.success("Added to cart");
    },
    onError: (e: Error) => toast.error(e.message || "Could not add to cart"),
  });
}

export function useRemoveFromOyaEatCart() {
  const qc = useQueryClient();
  const userId = useOyaDropUserId();

  return useMutation({
    mutationFn: async (shopProductId: number) => {
      if (!userId) throw new Error("Sign in required");
      return oyaUserApi(`/api/external/oya-eat/cart?shopProductId=${shopProductId}`, userId, {
        method: "DELETE",
      });
    },
    onSuccess: () => invalidateEatCart(qc, userId),
  });
}

export function useOyaSmartSuggestion() {
  const { userId, enabled } = useOyaEatQueryEnabled();
  return useQuery({
    queryKey: oyaEatKeys.suggestion(userId ?? ""),
    enabled,
    queryFn: async () => {
      console.log("[Oya Eat] fetching smart suggestion…", { userId });
      try {
        const data = await oyaUserApi<OyaSmartSuggestion>(
          "/api/external/oya-eat/smart-suggestions",
          userId!,
        );
        console.log("[Oya Eat] smart suggestion", data);
        return data;
      } catch (e) {
        if (e instanceof OyaDropApiError && e.status === 404) {
          console.log("[Oya Eat] no smart suggestion saved yet");
          return null;
        }
        throw e;
      }
    },
    staleTime: 5 * 60 * 1000,
  });
}

export function useCreateOyaSmartSuggestion() {
  const qc = useQueryClient();
  const userId = useOyaDropUserId();

  return useMutation({
    mutationFn: async (body: {
      address: string;
      latitude?: number;
      longitude?: number;
      city?: string;
      state?: string;
      country?: string;
    }) => {
      if (!userId) throw new Error("Sign in required");
      return oyaUserApi<OyaSmartSuggestion>("/api/external/oya-eat/smart-suggestions", userId, {
        method: "POST",
        body,
      });
    },
    onSuccess: () => {
      if (userId) qc.invalidateQueries({ queryKey: oyaEatKeys.suggestion(userId) });
      toast.success("Delivery location saved");
    },
    onError: (e: Error) => toast.error(e.message || "Could not save location"),
  });
}

export function useOyaEatWaitlist() {
  const { userId, enabled } = useOyaEatQueryEnabled();
  return useQuery({
    queryKey: oyaEatKeys.waitlist(userId ?? ""),
    enabled,
    queryFn: async () => {
      const data = await oyaUserApi<{ waitlistItems?: { productId: number }[] }>(
        "/api/external/oya-eat/shop-products/waitlist",
        userId!,
      );
      return data.waitlistItems ?? [];
    },
    staleTime: 60_000,
  });
}

export function useJoinOyaEatWaitlist() {
  const qc = useQueryClient();
  const userId = useOyaDropUserId();

  return useMutation({
    mutationFn: async (productId: number) => {
      if (!userId) throw new Error("Sign in required");
      return oyaUserApi("/api/external/oya-eat/shop-products/waitlist", userId, {
        method: "POST",
        body: { productId },
      });
    },
    onSuccess: () => {
      if (userId) qc.invalidateQueries({ queryKey: oyaEatKeys.waitlist(userId) });
      toast.success("Added to waitlist");
    },
    onError: (e: Error) => toast.error(e.message || "Waitlist failed"),
  });
}

export function useOyaEatOrders() {
  const userId = useOyaDropUserId();
  return useQuery({
    queryKey: oyaEatKeys.orders(userId ?? ""),
    enabled: Boolean(userId),
    queryFn: async () => {
      const data = await oyaUserApi<OyaEatOrder[]>("/api/external/oya-eat/orders", userId!);
      return Array.isArray(data) ? data : [];
    },
    staleTime: 30_000,
  });
}

export type OyaEatPaymentInput = {
  shopId: number;
  orderType: string;
  paymentMode: "cash" | "wallet" | "paystack";
  items: Array<{
    shopProductId: number;
    quantity: number;
    unitPrice: number;
    itemName?: string;
    addons?: string | null;
    note?: string | null;
  }>;
  totalAmount: number;
  deliveryAddress?: string | null;
  pickupAddress?: string | null;
  distance?: number | null;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  orderSummary?: Record<string, unknown>;
};

export function usePayOyaEatOrder() {
  const userId = useOyaDropUserId();
  const { membership } = useAuth();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (body: OyaEatPaymentInput) => {
      if (!userId) throw new Error("Sign in required");
      return oyaUserApi<{
        success?: boolean;
        authorizationUrl?: string;
        totalXP?: number;
        totalCoins?: number;
        orderId?: string;
      }>("/api/external/oya-eat/orders/payment", userId, {
        method: "POST",
        body,
      });
    },
    onSuccess: (data, variables) => {
      invalidateEatCart(qc, userId);
      if (userId) qc.invalidateQueries({ queryKey: oyaEatKeys.orders(userId) });
      const orderId = data.orderId;
      const ctx = mirrorContextFromMembership(membership);
      if (ctx && orderId) {
        void mirrorOyaDropOrder(
          {
            source: "oya_eat",
            externalOrderId: orderId,
            total: variables.totalAmount,
            status: "placed",
            label: `Oya Eat · ${orderId}`,
            metadata: {
              shopId: variables.shopId,
              orderType: variables.orderType,
              paymentMode: variables.paymentMode,
            },
          },
          ctx,
          { queryClient: qc },
        );
      }
    },
  });
}

export function useTrackOyaEatMission() {
  return useMutation({
    mutationFn: async (clerkUserId: string) => {
      if (!clerkUserId) return;
      const missionPaths = [
        "/api/external/oya-eat/missions/fast-food/section-open",
        "/api/external/oya-eat/missions/track-app-open",
      ] as const;
      for (const missionPath of missionPaths) {
        await oyaUserApi(missionPath, clerkUserId, { method: "POST" }).catch(() => undefined);
      }
    },
  });
}
