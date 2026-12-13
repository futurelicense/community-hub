import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import { mirrorContextFromMembership, mirrorOyaDropOrder } from "@/lib/mirror-oyadrop-order";
import {
  isOyaDropUserMissingError,
  oyaPublicApi,
  oyaUserApi,
  getOyaDropClerkUserId,
  isFixedOyaDropClerkUserId,
  type OyaCartItem,
  type OyaGeofence,
  type OyaOrder,
  type OyaProduct,
  type OyaSupermarket,
} from "@/lib/oyadrop-api";

export { getOyaDropClerkUserId, isFixedOyaDropClerkUserId } from "@/lib/oyadrop-api";

export const oyaBuyKeys = {
  supermarkets: ["oya-buy", "supermarkets"] as const,
  products: (id: number | null) => ["oya-buy", "products", id] as const,
  cart: (userId: string) => ["oya-buy", "cart", userId] as const,
  cod: ["oya-buy", "cod"] as const,
  stats: (userId: string) => ["oya-buy", "stats", userId] as const,
  geofence: ["oya-buy", "geofence"] as const,
  synced: (userId: string) => ["oya-buy", "synced", userId] as const,
};

export function useOyaDropUserId() {
  const { user } = useAuth();
  return getOyaDropClerkUserId(user?.id ?? null);
}

/** Register MyVila resident as a guest shopper on OyaDrop (no OyaDrop app account needed). */
export async function provisionOyaDropGuestUser(input: {
  myvilaUserId?: string;
  clerkUserId?: string;
  email: string;
  name: string;
  phoneNumber?: string | null;
}) {
  const clerkUserId = input.clerkUserId ?? getOyaDropClerkUserId(input.myvilaUserId ?? null);
  if (!clerkUserId) throw new Error("OyaDrop clerkUserId is not configured");

  console.log("[OyaDrop sync] provision guest", { clerkUserId, email: input.email });

  try {
    const existing = await oyaUserApi<{ user: unknown }>(
      "/api/external/oya-eat-provider/sync-user",
      clerkUserId,
    );
    console.log("[OyaDrop sync] existing user found", existing.user);
    return existing.user;
  } catch (e) {
    if (!isOyaDropUserMissingError(e)) {
      console.error("[OyaDrop sync] GET failed (not missing user)", e);
      throw e;
    }
    console.log("[OyaDrop sync] user missing, creating…");
  }

  const created = await oyaUserApi<{ user: unknown }>(
    "/api/external/oya-eat-provider/sync-user",
    clerkUserId,
    {
      method: "POST",
      body: {
        clerkUserId,
        email: input.email,
        name: input.name,
        phoneNumber: input.phoneNumber?.trim() || undefined,
        role: "client",
      },
    },
  );
  console.log("[OyaDrop sync] user created", created.user);
  return created.user;
}

export function useSyncOyaDropUser() {
  const { user, profile } = useAuth();
  const clerkUserId = getOyaDropClerkUserId(user?.id ?? null);

  return useQuery({
    queryKey: oyaBuyKeys.synced(clerkUserId ?? ""),
    enabled: Boolean(clerkUserId && (isFixedOyaDropClerkUserId() || (user?.id && user?.email))),
    staleTime: 10 * 60 * 1000,
    retry: 2,
    queryFn: async () => {
      if (!clerkUserId) throw new Error("OyaDrop clerkUserId is not configured");

      if (isFixedOyaDropClerkUserId()) {
        try {
          const existing = await oyaUserApi<{ user: unknown }>(
            "/api/external/oya-eat-provider/sync-user",
            clerkUserId,
          );
          console.log("[OyaDrop sync] fixed id verified", clerkUserId);
          return existing.user;
        } catch (e) {
          if (isOyaDropUserMissingError(e)) {
            console.warn(
              "[OyaDrop sync] fixed id not registered; continuing with configured id",
              clerkUserId,
            );
            return { clerkUserId, guest: true };
          }
          throw e;
        }
      }

      if (!user?.email) throw new Error("Sign in required to register with OyaDrop");

      return provisionOyaDropGuestUser({
        myvilaUserId: user?.id,
        clerkUserId,
        email: user.email,
        name: profile?.full_name?.trim() || user.email.split("@")[0] || "Resident",
        phoneNumber: profile?.phone,
      });
    },
  });
}

export function usePublicSupermarkets() {
  return useQuery({
    queryKey: oyaBuyKeys.supermarkets,
    queryFn: async () => {
      const data = await oyaPublicApi<OyaSupermarket[] | { supermarkets?: OyaSupermarket[] }>(
        "/api/external/supermarket/public",
      );
      return Array.isArray(data) ? data : (data.supermarkets ?? []);
    },
    staleTime: 60_000,
  });
}

export function useSupermarketProducts(supermarketId: number | null) {
  return useQuery({
    queryKey: oyaBuyKeys.products(supermarketId),
    enabled: supermarketId != null,
    queryFn: async () => {
      const data = await oyaPublicApi<OyaProduct[] | { products?: OyaProduct[] }>(
        `/api/external/supermarket/public/${supermarketId}/products`,
      );
      const list = Array.isArray(data) ? data : (data.products ?? []);
      return list.map((p) => ({ ...p, price: Number(p.price) }));
    },
    staleTime: 30_000,
  });
}

export function useCashOnDeliveryStatus() {
  return useQuery({
    queryKey: oyaBuyKeys.cod,
    queryFn: async () => {
      const data = await oyaPublicApi<{ cashOnDeliveryEnabled: boolean }>(
        "/api/external/supermarket/cash-on-delivery/status",
      );
      return data.cashOnDeliveryEnabled;
    },
    staleTime: 120_000,
  });
}

export function useOyaDropWalletStats() {
  const userId = useOyaDropUserId();
  const sync = useSyncOyaDropUser();
  return useQuery({
    queryKey: oyaBuyKeys.stats(userId ?? ""),
    enabled: Boolean(userId) && (isFixedOyaDropClerkUserId() || sync.isSuccess),
    queryFn: async () => {
      const data = await oyaUserApi<{ stats: { walletBalance?: number } }>(
        "/api/external/dashboard/stats",
        userId!,
      );
      return Number(data.stats?.walletBalance ?? 0);
    },
    staleTime: 30_000,
  });
}

export function useGeofenceActive() {
  return useQuery({
    queryKey: oyaBuyKeys.geofence,
    queryFn: async () => {
      const data = await oyaPublicApi<{ geofences?: OyaGeofence[]; geofence?: OyaGeofence }>(
        "/api/external/geofence/active",
      );
      const list = data.geofences ?? (data.geofence ? [data.geofence] : []);
      return list.filter((g) => Array.isArray(g.ranges) && g.ranges.length >= 3);
    },
    staleTime: 120_000,
  });
}

export function useSupermarketCart() {
  const userId = useOyaDropUserId();
  const sync = useSyncOyaDropUser();
  return useQuery({
    queryKey: oyaBuyKeys.cart(userId ?? ""),
    enabled: Boolean(userId) && sync.isSuccess,
    queryFn: async () => {
      const data = await oyaUserApi<OyaCartItem[]>("/api/external/supermarket/cart", userId!);
      return Array.isArray(data) ? data : [];
    },
    staleTime: 0,
  });
}

function invalidateCart(qc: ReturnType<typeof useQueryClient>, userId: string | null) {
  if (userId) qc.invalidateQueries({ queryKey: oyaBuyKeys.cart(userId) });
}

export function useAddToSupermarketCart() {
  const qc = useQueryClient();
  const userId = useOyaDropUserId();
  const { user, profile } = useAuth();

  return useMutation({
    mutationFn: async (input: { productId: number; supermarketId: number; quantity?: number }) => {
      if (!userId) throw new Error("Sign in required");

      if (!isFixedOyaDropClerkUserId()) {
        if (!user?.id || !user.email) throw new Error("Sign in required");
        await provisionOyaDropGuestUser({
          myvilaUserId: user.id,
          clerkUserId: userId,
          email: user.email,
          name: profile?.full_name?.trim() || user.email.split("@")[0] || "Resident",
          phoneNumber: profile?.phone,
        });
        qc.invalidateQueries({ queryKey: oyaBuyKeys.synced(userId) });
      }

      return oyaUserApi("/api/external/supermarket/cart", userId, {
        method: "POST",
        body: input,
      });
    },
    onSuccess: () => {
      invalidateCart(qc, userId);
      toast.success("Added to cart");
    },
    onError: (e: Error) => toast.error(e.message || "Could not add to cart"),
  });
}

export function useUpdateSupermarketCartItem() {
  const qc = useQueryClient();
  const userId = useOyaDropUserId();

  return useMutation({
    mutationFn: async (input: { productId: number; quantity: number }) => {
      if (!userId) throw new Error("Sign in required");
      return oyaUserApi("/api/external/supermarket/cart", userId, {
        method: "PUT",
        body: input,
      });
    },
    onSuccess: () => invalidateCart(qc, userId),
    onError: (e: Error) => toast.error(e.message || "Could not update cart"),
  });
}

export function useRemoveFromSupermarketCart() {
  const qc = useQueryClient();
  const userId = useOyaDropUserId();

  return useMutation({
    mutationFn: async (productId: number) => {
      if (!userId) throw new Error("Sign in required");
      return oyaUserApi(`/api/external/supermarket/cart?productId=${productId}`, userId, {
        method: "DELETE",
      });
    },
    onSuccess: () => invalidateCart(qc, userId),
  });
}

export type CreateOyaOrderInput = {
  supermarketId: number;
  deliveryAddress: string;
  deliveryLatitude?: number;
  deliveryLongitude?: number;
  distance?: number;
  paymentMethod: "cash" | "wallet" | "paystack";
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  items: { productId: number; quantity: number; unitPrice: number }[];
  specialInstructions?: string;
};

export function useCreateSupermarketOrder() {
  const userId = useOyaDropUserId();
  const { membership } = useAuth();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (input: CreateOyaOrderInput) => {
      if (!userId) throw new Error("Sign in required");
      const data = await oyaUserApi<{ order: OyaOrder }>(
        "/api/external/supermarket/orders",
        userId,
        {
          method: "POST",
          body: {
            ...input,
            orderType: "delivery",
          },
        },
      );
      return data.order;
    },
    onSuccess: (order) => {
      invalidateCart(qc, userId);
      if (userId) qc.invalidateQueries({ queryKey: oyaBuyKeys.stats(userId) });
      const ctx = mirrorContextFromMembership(membership);
      if (ctx) {
        void mirrorOyaDropOrder(
          {
            source: "oya_buy",
            externalOrderId: order.orderId,
            total: Number(order.totalAmount ?? 0),
            status: order.status,
            label: `Oya Buy · ${order.orderId}`,
            metadata: {
              orderId: order.orderId,
              paymentMethod: order.paymentMethod,
              paid: order.paid,
            },
          },
          ctx,
          { queryClient: qc },
        );
      }
    },
  });
}

export function usePaySupermarketOrderWallet() {
  const userId = useOyaDropUserId();
  const { membership } = useAuth();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (orderId: string) => {
      if (!userId) throw new Error("Sign in required");
      return oyaUserApi<{ order: OyaOrder; message?: string }>(
        "/api/external/supermarket/payment/wallet",
        userId,
        { method: "POST", body: { orderId } },
      );
    },
    onSuccess: (data) => {
      if (userId) qc.invalidateQueries({ queryKey: oyaBuyKeys.stats(userId) });
      const order = data.order;
      const ctx = mirrorContextFromMembership(membership);
      if (ctx && order?.orderId) {
        void mirrorOyaDropOrder(
          {
            source: "oya_buy",
            externalOrderId: order.orderId,
            total: Number(order.totalAmount ?? 0),
            status: order.status ?? "paid",
            label: `Oya Buy · ${order.orderId}`,
            metadata: { orderId: order.orderId, paymentMethod: "wallet", paid: true },
          },
          ctx,
          { queryClient: qc },
        );
      }
    },
  });
}

export function usePaySupermarketOrderPaystack() {
  const userId = useOyaDropUserId();

  return useMutation({
    mutationFn: async (orderId: string) => {
      if (!userId) throw new Error("Sign in required");
      return oyaUserApi<{ authorization_url: string }>(
        "/api/external/supermarket/payment/paystack",
        userId,
        { method: "POST", body: { orderId } },
      );
    },
  });
}
