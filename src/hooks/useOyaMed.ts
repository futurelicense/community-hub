import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import { mirrorContextFromMembership, mirrorOyaDropOrder } from "@/lib/mirror-oyadrop-order";
import { oyaPublicApi, oyaUserApi, type OyaOrder } from "@/lib/oyadrop-api";
import {
  isFixedOyaDropClerkUserId,
  provisionOyaDropGuestUser,
  useOyaDropUserId,
  useSyncOyaDropUser,
} from "@/hooks/useOyaBuy";

export {
  useOyaDropUserId,
  useSyncOyaDropUser,
  isFixedOyaDropClerkUserId,
  useGeofenceActive,
  useOyaDropWalletStats,
} from "@/hooks/useOyaBuy";

export type OyaPharmacy = {
  id: number;
  name: string;
  businessName: string;
  logo: string | null;
  address: string | null;
  city: string | null;
  state: string | null;
  phone: string | null;
  email?: string | null;
  latitude: string | number | null;
  longitude: string | number | null;
  rating?: string | number | null;
  reviewCount?: number | null;
  isVerified?: boolean;
};

export type OyaMedication = {
  id: number;
  medicationId: string;
  pharmacyId: number;
  brandName: string;
  genericName: string;
  form: string;
  strength: string;
  classification: "OTC" | "Prescription" | "Controlled" | string;
  price: number;
  stock: number;
  isAvailable: boolean;
  description: string | null;
  manufacturer: string | null;
  images?: string[];
  primaryImage?: string | null;
  pharmacy?: OyaPharmacy;
};

export type OyaPharmacyCartItem = {
  id: number;
  medicationId: number;
  pharmacyId: number;
  quantity: number;
  brandName: string;
  genericName: string;
  price: number;
  image: string | null;
  images?: string[];
  requiresPrescription: boolean;
  pharmacy?: {
    id: number;
    name: string;
    businessName: string;
    logo: string | null;
  };
  createdAt: string;
  updatedAt: string;
};

export const oyaMedKeys = {
  catalog: ["oya-med", "catalog"] as const,
  cod: ["oya-med", "cod"] as const,
  cart: (userId: string) => ["oya-med", "cart", userId] as const,
  orders: (userId: string) => ["oya-med", "orders", userId] as const,
};

export function usePharmacyCatalog() {
  return useQuery({
    queryKey: oyaMedKeys.catalog,
    queryFn: async () => {
      const data = await oyaPublicApi<{
        pharmacies?: OyaPharmacy[];
        medications?: OyaMedication[];
      }>("/api/external/pharmacy/medications/public");
      return {
        pharmacies: data.pharmacies ?? [],
        medications: (data.medications ?? []).map((med) => ({
          ...med,
          price: Number(med.price),
        })),
      };
    },
    staleTime: 60_000,
  });
}

export function usePharmacyCashOnDelivery() {
  return useQuery({
    queryKey: oyaMedKeys.cod,
    queryFn: async () => {
      const data = await oyaPublicApi<{ cashOnDeliveryEnabled: boolean }>(
        "/api/external/pharmacy/cash-on-delivery/status",
      );
      return data.cashOnDeliveryEnabled;
    },
    staleTime: 120_000,
  });
}

function cartEnabled(userId: string | null, syncReady: boolean) {
  return Boolean(userId) && (isFixedOyaDropClerkUserId() || syncReady);
}

function invalidatePharmacyCart(qc: ReturnType<typeof useQueryClient>, userId: string | null) {
  if (userId) qc.invalidateQueries({ queryKey: oyaMedKeys.cart(userId) });
}

export function usePharmacyCart() {
  const userId = useOyaDropUserId();
  const sync = useSyncOyaDropUser();

  return useQuery({
    queryKey: oyaMedKeys.cart(userId ?? ""),
    enabled: cartEnabled(userId, sync.isSuccess),
    queryFn: async () => {
      const data = await oyaUserApi<{ cartItems?: OyaPharmacyCartItem[] }>(
        "/api/external/pharmacy/cart",
        userId!,
      );
      return data.cartItems ?? [];
    },
    staleTime: 0,
  });
}

export function useAddToPharmacyCart() {
  const qc = useQueryClient();
  const userId = useOyaDropUserId();
  const { user, profile } = useAuth();

  return useMutation({
    mutationFn: async (input: { medicationId: number; pharmacyId: number; quantity?: number }) => {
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
        qc.invalidateQueries({ queryKey: ["oya-buy", "synced", userId] });
      }

      return oyaUserApi("/api/external/pharmacy/cart", userId, {
        method: "POST",
        body: {
          medicationId: input.medicationId,
          pharmacyId: input.pharmacyId,
          quantity: input.quantity ?? 1,
        },
      });
    },
    onSuccess: () => {
      invalidatePharmacyCart(qc, userId);
      toast.success("Added to cart");
    },
    onError: (e: Error) => toast.error(e.message || "Could not add to cart"),
  });
}

export function useUpdatePharmacyCartQuantity() {
  const qc = useQueryClient();
  const userId = useOyaDropUserId();

  return useMutation({
    mutationFn: async (input: { cartItemId: number; quantity: number }) => {
      if (!userId) throw new Error("Sign in required");
      return oyaUserApi("/api/external/pharmacy/cart", userId, {
        method: "PATCH",
        body: input,
      });
    },
    onSuccess: () => invalidatePharmacyCart(qc, userId),
    onError: (e: Error) => toast.error(e.message || "Could not update cart"),
  });
}

export function useRemoveFromPharmacyCart() {
  const qc = useQueryClient();
  const userId = useOyaDropUserId();

  return useMutation({
    mutationFn: async (cartItemId: number) => {
      if (!userId) throw new Error("Sign in required");
      return oyaUserApi(
        `/api/external/pharmacy/cart?cartItemId=${cartItemId}`,
        userId,
        { method: "DELETE" },
      );
    },
    onSuccess: () => {
      invalidatePharmacyCart(qc, userId);
      toast.success("Removed from cart");
    },
    onError: (e: Error) => toast.error(e.message || "Could not remove item"),
  });
}

export type CreatePharmacyOrderInput = {
  pharmacyId: number;
  items: { medicationId: number; quantity: number }[];
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  orderType: "delivery" | "takeaway";
  deliveryAddress?: string | null;
  deliveryLatitude?: number | null;
  deliveryLongitude?: number | null;
  distance?: number | null;
  scheduledAt?: string | null;
  specialInstructions?: string | null;
  paymentMethod: "cash" | "wallet" | "paystack";
};

export function useCreatePharmacyOrder() {
  const userId = useOyaDropUserId();
  const { membership } = useAuth();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (input: CreatePharmacyOrderInput) => {
      if (!userId) throw new Error("Sign in required");
      const data = await oyaUserApi<{ order: OyaOrder }>(
        "/api/external/pharmacy/orders",
        userId,
        { method: "POST", body: input },
      );
      return data.order;
    },
    onSuccess: (order) => {
      invalidatePharmacyCart(qc, userId);
      if (userId) qc.invalidateQueries({ queryKey: oyaMedKeys.orders(userId) });
      const ctx = mirrorContextFromMembership(membership);
      if (ctx) {
        void mirrorOyaDropOrder(
          {
            source: "oya_med",
            externalOrderId: order.orderId,
            total: Number(order.totalAmount ?? 0),
            status: order.status,
            label: `Oya Med · ${order.orderId}`,
            metadata: {
              orderId: order.orderId,
              paymentMethod: order.paymentMethod,
              paid: order.paid,
              orderOtp: order.orderOtp,
            },
          },
          ctx,
          { queryClient: qc },
        );
      }
    },
  });
}

export function usePayPharmacyWallet() {
  const userId = useOyaDropUserId();
  const { membership } = useAuth();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (orderId: string) => {
      if (!userId) throw new Error("Sign in required");
      return oyaUserApi<{ order: OyaOrder; message?: string }>(
        "/api/external/pharmacy/payment/wallet",
        userId,
        { method: "POST", body: { orderId } },
      );
    },
    onSuccess: (data) => {
      if (userId) qc.invalidateQueries({ queryKey: ["oya-buy", "stats", userId] });
      const order = data.order;
      const ctx = mirrorContextFromMembership(membership);
      if (ctx && order?.orderId) {
        void mirrorOyaDropOrder(
          {
            source: "oya_med",
            externalOrderId: order.orderId,
            total: Number(order.totalAmount ?? 0),
            status: order.status ?? "paid",
            label: `Oya Med · ${order.orderId}`,
            metadata: { orderId: order.orderId, paymentMethod: "wallet", paid: true },
          },
          ctx,
          { queryClient: qc },
        );
      }
    },
  });
}

export function usePayPharmacyPaystack() {
  const userId = useOyaDropUserId();

  return useMutation({
    mutationFn: async (orderId: string) => {
      if (!userId) throw new Error("Sign in required");
      return oyaUserApi<{ authorization_url: string }>(
        "/api/external/pharmacy/payment/paystack",
        userId,
        { method: "POST", body: { orderId } },
      );
    },
  });
}

export function usePharmacyOrders(limit = 10) {
  const userId = useOyaDropUserId();
  const sync = useSyncOyaDropUser();

  return useQuery({
    queryKey: [...oyaMedKeys.orders(userId ?? ""), limit],
    enabled: cartEnabled(userId, sync.isSuccess),
    queryFn: async () => {
      const data = await oyaUserApi<{ orders?: OyaOrder[] }>(
        `/api/external/pharmacy/orders?limit=${limit}`,
        userId!,
      );
      return data.orders ?? [];
    },
    staleTime: 30_000,
  });
}
