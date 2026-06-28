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
  useOyaDropWalletStats,
} from "@/hooks/useOyaBuy";

export type OyaBeautyService = {
  id: number;
  serviceId: string;
  name: string;
  description?: string | null;
  icon?: string | null;
  serviceType: string;
  price: number;
  walkInAmount: number;
  homeServiceAmount: number;
  unit?: string | null;
  duration?: string | null;
  badge?: string | null;
};

export type OyaBeautyBusiness = {
  id: number;
  beautyId: string;
  name: string;
  businessName: string;
  description?: string | null;
  logo?: string | null;
  address: string;
  city?: string | null;
  state?: string | null;
  phone?: string | null;
  email?: string | null;
  rating: string | number;
  reviewCount: number;
  isVerified: boolean;
  latitude?: string | number | null;
  longitude?: string | number | null;
  services: OyaBeautyService[];
};

export type OyaBeautyWishlistItem = {
  id: number;
  beautyId: number;
  createdAt: string;
  beauty?: OyaBeautyBusiness;
};

export type OyaBeautyAppointment = {
  id: number;
  appointmentId: string;
  beautyId: number;
  customerName: string;
  customerEmail?: string | null;
  customerPhone: string;
  customerAddress?: string | null;
  appointmentDate: string;
  appointmentTime: string;
  totalPrice: number;
  status: string;
  duration?: string | null;
  notes?: string | null;
  beauty?: { id: number; name: string; businessName: string };
};

export const oyaGlowKeys = {
  businesses: (search: string) => ["oya-glow", "businesses", search] as const,
  cod: ["oya-glow", "cod"] as const,
  wishlist: (userId: string) => ["oya-glow", "wishlist", userId] as const,
  appointments: (userId: string) => ["oya-glow", "appointments", userId] as const,
};

export function getWalkInAmount(service: OyaBeautyService): number {
  if (typeof service.walkInAmount === "number" && service.walkInAmount > 0) {
    return service.walkInAmount;
  }
  return Number(service.price) || 0;
}

export function getHomeServiceAmount(service: OyaBeautyService): number {
  if (typeof service.homeServiceAmount === "number" && service.homeServiceAmount > 0) {
    return service.homeServiceAmount;
  }
  return getWalkInAmount(service);
}

export function getServiceAmountByType(
  service: OyaBeautyService,
  serviceType: "walk-in" | "home-service",
): number {
  return serviceType === "walk-in" ? getWalkInAmount(service) : getHomeServiceAmount(service);
}

function userReady(userId: string | null, syncReady: boolean) {
  return Boolean(userId) && (isFixedOyaDropClerkUserId() || syncReady);
}

export function useBeautyBusinesses(search = "") {
  return useQuery({
    queryKey: oyaGlowKeys.businesses(search),
    queryFn: async () => {
      const params = new URLSearchParams();
      if (search.trim()) params.set("search", search.trim());
      const qs = params.toString();
      const path = qs
        ? `/api/external/beauty/public?${qs}`
        : "/api/external/beauty/public";
      const data = await oyaPublicApi<{ beauties?: OyaBeautyBusiness[] }>(path);
      return (data.beauties ?? []).map((b) => ({
        ...b,
        services: (b.services ?? []).map((s) => ({
          ...s,
          price: Number(s.price),
          walkInAmount: Number(s.walkInAmount ?? 0),
          homeServiceAmount: Number(s.homeServiceAmount ?? 0),
        })),
      }));
    },
    staleTime: 60_000,
  });
}

export function useBeautyCashOnDelivery() {
  return useQuery({
    queryKey: oyaGlowKeys.cod,
    queryFn: async () => {
      const data = await oyaPublicApi<{ cashOnDeliveryEnabled: boolean }>(
        "/api/external/beauty/cash-on-delivery/status",
      );
      return data.cashOnDeliveryEnabled;
    },
    staleTime: 120_000,
  });
}

export function useBeautyWishlist() {
  const userId = useOyaDropUserId();
  const sync = useSyncOyaDropUser();

  return useQuery({
    queryKey: oyaGlowKeys.wishlist(userId ?? ""),
    enabled: userReady(userId, sync.isSuccess),
    queryFn: async () => {
      const data = await oyaUserApi<{ wishlist?: OyaBeautyWishlistItem[] }>(
        "/api/external/beauty/wishlist",
        userId!,
      );
      return data.wishlist ?? [];
    },
    staleTime: 30_000,
  });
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

export function useAddToBeautyWishlist() {
  const qc = useQueryClient();
  const userId = useOyaDropUserId();
  const { user, profile } = useAuth();

  return useMutation({
    mutationFn: async (beautyId: number) => {
      if (!userId) throw new Error("Sign in required");
      await ensureGuestUser(userId, user, profile, qc);
      return oyaUserApi("/api/external/beauty/wishlist", userId, {
        method: "POST",
        body: { beautyId },
      });
    },
    onSuccess: () => {
      if (userId) qc.invalidateQueries({ queryKey: oyaGlowKeys.wishlist(userId) });
      toast.success("Added to wishlist");
    },
    onError: (e: Error) => toast.error(e.message || "Could not add to wishlist"),
  });
}

export function useRemoveFromBeautyWishlist() {
  const qc = useQueryClient();
  const userId = useOyaDropUserId();

  return useMutation({
    mutationFn: async (beautyId: number) => {
      if (!userId) throw new Error("Sign in required");
      return oyaUserApi(
        `/api/external/beauty/wishlist?beautyId=${beautyId}`,
        userId,
        { method: "DELETE" },
      );
    },
    onSuccess: () => {
      if (userId) qc.invalidateQueries({ queryKey: oyaGlowKeys.wishlist(userId) });
      toast.success("Removed from wishlist");
    },
    onError: (e: Error) => toast.error(e.message || "Could not remove from wishlist"),
  });
}

export type BookBeautyAppointmentInput = {
  beautyId: number;
  serviceIds: number[];
  appointmentDate: string;
  appointmentTime: string;
  customerName: string;
  customerEmail?: string;
  customerPhone: string;
  serviceType: "walk-in" | "home-service";
  customerAddress?: string;
  customerLatitude?: number;
  customerLongitude?: number;
  notes?: string;
  paymentMethod: "cash" | "wallet" | "paystack";
};

export function useBookBeautyAppointment() {
  const userId = useOyaDropUserId();
  const { membership, user, profile } = useAuth();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (input: BookBeautyAppointmentInput) => {
      if (!userId) throw new Error("Sign in required");
      await ensureGuestUser(userId, user, profile, qc);
      const data = await oyaUserApi<{
        success?: boolean;
        appointment: OyaBeautyAppointment;
        authorization_url?: string;
      }>("/api/external/beauty/bookings", userId, {
        method: "POST",
        body: input,
      });
      return data;
    },
    onSuccess: (data, variables) => {
      if (userId) {
        qc.invalidateQueries({ queryKey: oyaGlowKeys.appointments(userId) });
        if (variables.paymentMethod === "wallet") {
          qc.invalidateQueries({ queryKey: ["oya-buy", "stats", userId] });
        }
      }
      const appointment = data.appointment;
      const ctx = mirrorContextFromMembership(membership);
      if (ctx && appointment?.appointmentId) {
        void mirrorOyaDropOrder(
          {
            source: "oya_glow",
            externalOrderId: appointment.appointmentId,
            total: Number(appointment.totalPrice ?? 0),
            status: appointment.status,
            label: `Oya Glow · ${appointment.beauty?.name ?? appointment.appointmentId}`,
            metadata: {
              appointmentId: appointment.appointmentId,
              beautyId: variables.beautyId,
              paymentMethod: variables.paymentMethod,
              appointmentDate: appointment.appointmentDate,
              appointmentTime: appointment.appointmentTime,
            },
          },
          ctx,
          { queryClient: qc },
        );
      }
    },
  });
}
