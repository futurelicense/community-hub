import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import { mirrorContextFromMembership, mirrorOyaDropOrder } from "@/lib/mirror-oyadrop-order";
import { oyaPublicApi, oyaUserApi } from "@/lib/oyadrop-api";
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

export type LaundryServiceType =
  | "wash_only"
  | "wash_fold"
  | "wash_iron"
  | "add_starch"
  | "dry_cleaning"
  | "express"
  | string;

export type OyaLaundryProvider = {
  id: number;
  laundryId: string;
  name: string;
  description?: string | null;
  logo?: string | null;
  businessName: string;
  phone?: string | null;
  email?: string | null;
  address: string;
  city?: string | null;
  state?: string | null;
  country?: string | null;
  latitude?: string | number | null;
  longitude?: string | number | null;
  rating: string | number;
  reviewCount: number;
  isVerified: boolean;
};

export type OyaLaundryService = {
  id: number;
  serviceId: string;
  laundryId: number;
  name: string;
  description?: string | null;
  icon?: string | null;
  serviceType: LaundryServiceType;
  price: number;
  unit?: string | null;
  duration?: string | null;
  badge?: string | null;
  displayOrder: number;
  isActive: boolean;
  isSuspended: boolean;
};

export type OyaLaundryOrderItem = {
  serviceId: string;
  serviceType: LaundryServiceType;
  name: string;
  quantity: number;
  price: number;
  notes?: string;
};

export type OyaLaundryOrder = {
  id: number;
  orderId: string;
  orderNumber?: string;
  laundryId: number;
  status: string;
  serviceType: LaundryServiceType;
  customerName: string;
  customerEmail?: string | null;
  customerPhone: string;
  customerAddress?: string | null;
  dropOffAddress?: string | null;
  distance?: number | null;
  items: OyaLaundryOrderItem[];
  itemsSubtotal: number;
  deliveryFee: number;
  totalAmount: number;
  paymentMethod?: string;
  paymentStatus?: string;
  paid?: boolean;
  orderOtp?: string;
  scheduledPickupAt?: string | null;
  specialInstructions?: string | null;
  laundry?: { id: number; name: string; businessName: string; address?: string };
};

export const oyaWashKeys = {
  providers: ["oya-wash", "providers"] as const,
  services: (laundryId: number | null) => ["oya-wash", "services", laundryId] as const,
  cod: ["oya-wash", "cod"] as const,
  orders: (userId: string) => ["oya-wash", "orders", userId] as const,
};

export function getServiceTypeLabel(serviceType?: string): string {
  if (!serviceType) return "";
  const map: Record<string, string> = {
    wash: "Wash only",
    washiron: "Wash & iron",
    dryclean: "Dry clean",
    wash_only: "Wash only",
    wash_fold: "Wash & fold",
    wash_iron: "Wash & iron",
    add_starch: "Add starch",
    dry_cleaning: "Dry cleaning",
    express: "Express",
  };
  return map[serviceType] ?? serviceType.replace(/_/g, " ");
}

function userReady(userId: string | null, syncReady: boolean) {
  return Boolean(userId) && (isFixedOyaDropClerkUserId() || syncReady);
}

async function ensureGuestUser(
  userId: string,
  user: { id: string; email: string } | null,
  profile: { full_name?: string | null; phone?: string | null } | null,
  qc: ReturnType<typeof useQueryClient>,
) {
  if (isFixedOyaDropClerkUserId()) return;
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

export function useLaundryProviders() {
  return useQuery({
    queryKey: oyaWashKeys.providers,
    queryFn: async () => {
      const data = await oyaPublicApi<{ providers?: OyaLaundryProvider[] }>(
        "/api/external/laundry/public",
      );
      return (data.providers ?? []).map((p) => ({
        ...p,
        rating: Number(p.rating ?? 0),
      }));
    },
    staleTime: 60_000,
  });
}

export function useLaundryProviderServices(laundryId: number | null) {
  return useQuery({
    queryKey: oyaWashKeys.services(laundryId),
    enabled: laundryId != null,
    queryFn: async () => {
      const data = await oyaPublicApi<{ services?: OyaLaundryService[] }>(
        `/api/external/laundry/public/${laundryId}/services`,
      );
      return (data.services ?? [])
        .filter((s) => s.isActive && !s.isSuspended)
        .map((s) => ({ ...s, price: Number(s.price) }))
        .sort((a, b) => (a.displayOrder || 0) - (b.displayOrder || 0));
    },
    staleTime: 30_000,
  });
}

export function useLaundryCashOnDelivery() {
  return useQuery({
    queryKey: oyaWashKeys.cod,
    queryFn: async () => {
      const data = await oyaPublicApi<{ cashOnDeliveryEnabled: boolean }>(
        "/api/external/laundry/cash-on-delivery/status",
      );
      return data.cashOnDeliveryEnabled;
    },
    staleTime: 120_000,
  });
}

export function useLaundryOrders(limit = 20) {
  const userId = useOyaDropUserId();
  const sync = useSyncOyaDropUser();

  return useQuery({
    queryKey: [...oyaWashKeys.orders(userId ?? ""), limit],
    enabled: userReady(userId, sync.isSuccess),
    queryFn: async () => {
      const data = await oyaUserApi<{ orders?: OyaLaundryOrder[] }>(
        `/api/external/laundry/orders?limit=${limit}`,
        userId!,
      );
      return data.orders ?? [];
    },
    staleTime: 15_000,
  });
}

export type CreateLaundryOrderInput = {
  laundryId: number;
  serviceType: LaundryServiceType;
  category: LaundryServiceType;
  customerName: string;
  customerEmail?: string;
  customerPhone: string;
  customerAddress: string;
  customerLatitude?: number;
  customerLongitude?: number;
  dropOffAddress: string;
  dropOffLatitude?: number;
  dropOffLongitude?: number;
  distance?: number;
  items: OyaLaundryOrderItem[];
  itemsSubtotal: number;
  deliveryFee: number;
  totalAmount: number;
  paymentMethod: "cash" | "wallet" | "paystack";
  specialInstructions?: string;
  scheduledPickupAt?: string;
};

export function useCreateLaundryOrder() {
  const userId = useOyaDropUserId();
  const { membership, user, profile } = useAuth();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (input: CreateLaundryOrderInput) => {
      if (!userId) throw new Error("Sign in required");
      await ensureGuestUser(userId, user, profile, qc);

      const { laundryId, ...body } = input;
      const data = await oyaUserApi<{ success?: boolean; order: OyaLaundryOrder; authorization_url?: string }>(
        `/api/external/laundry/public/${laundryId}/orders`,
        userId,
        {
          method: "POST",
          body: {
            ...body,
            urgency: "normal",
            deliveryType: "pickup",
          },
        },
      );
      return data;
    },
    onSuccess: (data, variables) => {
      if (userId) {
        qc.invalidateQueries({ queryKey: oyaWashKeys.orders(userId) });
        if (variables.paymentMethod === "wallet") {
          qc.invalidateQueries({ queryKey: ["oya-buy", "stats", userId] });
        }
      }
      const order = data.order;
      const ctx = mirrorContextFromMembership(membership);
      if (ctx && order?.orderId) {
        void mirrorOyaDropOrder(
          {
            source: "oya_wash",
            externalOrderId: order.orderId,
            total: Number(order.totalAmount ?? 0),
            status: order.status,
            label: `Oya Wash · ${order.laundry?.name ?? order.orderId}`,
            metadata: {
              orderId: order.orderId,
              orderOtp: order.orderOtp,
              paymentMethod: variables.paymentMethod,
              laundryId: variables.laundryId,
              paid: order.paid,
            },
          },
          ctx,
          { queryClient: qc },
        );
      }
    },
    onError: (e: Error) => toast.error(e.message || "Could not place order"),
  });
}
