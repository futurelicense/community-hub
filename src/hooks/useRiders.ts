import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

/** What every estate member may see about a registered rider. */
export type Rider = {
  id: string;
  tag_number: string;
  full_name: string;
  phone: string;
  bike_plate: string;
  bike_description: string | null;
  photo_path: string | null;
  status: "active" | "suspended" | "banned";
  expires_on: string;
};

/** The manager's view adds the private details and recent activity. */
export type ManagedRider = Rider & {
  sticker_code: string;
  id_number: string | null;
  guarantor_name: string | null;
  guarantor_phone: string | null;
  notes: string | null;
  status_reason: string | null;
  created_at: string;
  trips_30d: number;
  inside_since: string | null;
};

export type RiderDirectory = {
  enabled: boolean;
  call_in_enabled: boolean;
  max_trip_minutes: number;
  hours_start: string;
  hours_end: string;
  riders: Rider[];
};

export type RiderTripInside = {
  trip_id: string;
  mode: "escorted" | "called" | "gate_approved";
  entered_at: string;
  due_at: string;
  overdue: boolean;
  resident: string | null;
  rider: Rider;
};

export type RiderRequest = {
  id: string;
  source: "resident" | "gate";
  status: "pending" | "approved";
  created_at: string;
  expires_at: string;
  rider: Rider | null;
};

export type RiderTrip = {
  id: string;
  mode: RiderTripInside["mode"];
  status: "inside" | "exited";
  entered_at: string;
  exited_at: string | null;
  due_at: string;
  rider: Rider;
};

export type RiderSettings = {
  enabled: boolean;
  callInEnabled: boolean;
  maxTripMinutes: number;
  hoursStart: string;
  hoursEnd: string;
};

export type RiderForm = {
  id?: string;
  fullName: string;
  phone: string;
  bikePlate: string;
  bikeDescription: string;
  idNumber: string;
  guarantorName: string;
  guarantorPhone: string;
  notes: string;
  expiresOn: string;
  consent: boolean;
};

export const tripModeLabel: Record<RiderTripInside["mode"], string> = {
  escorted: "Resident on the bike",
  called: "Called by resident",
  gate_approved: "Approved at the gate",
};

const keys = {
  directory: (estateId?: string) => ["riders", "directory", estateId] as const,
  managed: (estateId?: string) => ["riders", "managed", estateId] as const,
  inside: (estateId?: string) => ["riders", "inside", estateId] as const,
  mine: (memberId?: string) => ["riders", "mine", memberId] as const,
};

function useInvalidateRiders() {
  const qc = useQueryClient();
  return () => qc.invalidateQueries({ queryKey: ["riders"] });
}

export function useRiderDirectory() {
  const { membership } = useAuth();
  return useQuery({
    queryKey: keys.directory(membership?.estate_id),
    enabled: Boolean(membership),
    queryFn: async () => {
      const { data, error } = await supabase.rpc("list_estate_riders");
      if (error) throw error;
      return data as unknown as RiderDirectory;
    },
  });
}

export function useManagedRiders() {
  const { membership, role } = useAuth();
  return useQuery({
    queryKey: keys.managed(membership?.estate_id),
    enabled: role === "manager",
    queryFn: async () => {
      const { data, error } = await supabase.rpc("manager_list_riders");
      if (error) throw error;
      return (data ?? []) as unknown as ManagedRider[];
    },
  });
}

/** Riders inside the estate now. Also raises overstay alerts while a security screen is open. */
export function useRidersInside(enabled = true) {
  const { membership, role } = useAuth();
  const staff = role === "guard" || role === "manager";
  return useQuery({
    queryKey: keys.inside(membership?.estate_id),
    enabled: staff && enabled,
    refetchInterval: 60_000,
    queryFn: async () => {
      await supabase.rpc("flag_overdue_rider_trips");
      const { data, error } = await supabase.rpc("rider_trips_inside");
      if (error) throw error;
      return (data ?? []) as unknown as RiderTripInside[];
    },
  });
}

export function useMyRiderActivity() {
  const { membership } = useAuth();
  return useQuery({
    queryKey: keys.mine(membership?.id),
    enabled: Boolean(membership),
    refetchInterval: 30_000,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("my_rider_activity");
      if (error) throw error;
      return data as unknown as { requests: RiderRequest[]; trips: RiderTrip[] };
    },
  });
}

export function useUpdateRiderSettings() {
  const invalidate = useInvalidateRiders();
  const { refreshMembership } = useAuth();
  return useMutation({
    mutationFn: async (s: RiderSettings) => {
      const { error } = await supabase.rpc("manager_update_rider_settings", {
        p_enabled: s.enabled,
        p_call_in_enabled: s.callInEnabled,
        p_max_trip_minutes: s.maxTripMinutes,
        p_hours_start: s.hoursStart,
        p_hours_end: s.hoursEnd,
      });
      if (error) throw error;
    },
    onSuccess: async () => {
      await invalidate();
      await refreshMembership();
    },
  });
}

export function useSaveRider() {
  const invalidate = useInvalidateRiders();
  const { membership } = useAuth();
  return useMutation({
    mutationFn: async ({ form, photo }: { form: RiderForm; photo?: File | null }) => {
      const { data, error } = await supabase.rpc("manager_save_rider", {
        p_id: form.id ?? null,
        p_full_name: form.fullName,
        p_phone: form.phone,
        p_bike_plate: form.bikePlate,
        p_bike_description: form.bikeDescription,
        p_id_number: form.idNumber,
        p_guarantor_name: form.guarantorName,
        p_guarantor_phone: form.guarantorPhone,
        p_notes: form.notes,
        p_expires_on: form.expiresOn || null,
        p_consent: form.consent,
      });
      if (error) throw error;
      const saved = data as unknown as { id: string; tag_number: string; sticker_code: string };
      if (photo && membership) await uploadRiderPhoto(membership.estate_id, saved.id, photo);
      return saved;
    },
    onSuccess: invalidate,
  });
}

/** Shrinks the photo to at most 800 px on its long side before upload. */
async function compressPhoto(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 800 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error("Could not read photo"))),
      "image/jpeg",
      0.85,
    ),
  );
}

async function uploadRiderPhoto(estateId: string, riderId: string, file: File) {
  const path = `${estateId}/${riderId}-${Date.now()}.jpg`;
  const blob = await compressPhoto(file);
  const { error } = await supabase.storage
    .from("rider-photos")
    .upload(path, blob, { contentType: "image/jpeg", upsert: true });
  if (error) throw error;
  const { error: saveError } = await supabase.rpc("manager_set_rider_photo", {
    p_id: riderId,
    p_photo_path: path,
  });
  if (saveError) throw saveError;
}

export function useSetRiderStatus() {
  const invalidate = useInvalidateRiders();
  return useMutation({
    mutationFn: async (v: { id: string; status: Rider["status"]; reason?: string }) => {
      const { error } = await supabase.rpc("manager_set_rider_status", {
        p_id: v.id,
        p_status: v.status,
        p_reason: v.reason ?? null,
      });
      if (error) throw error;
    },
    onSuccess: invalidate,
  });
}

export function useReissueRiderSticker() {
  const invalidate = useInvalidateRiders();
  return useMutation({
    mutationFn: async (id: string) => {
      const { data, error } = await supabase.rpc("manager_reissue_rider_sticker", { p_id: id });
      if (error) throw error;
      return data as unknown as string;
    },
    onSuccess: invalidate,
  });
}

export function useStartEscortedTrip() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (v: { riderId: string; memberId: string }) => {
      const { data, error } = await supabase.rpc("guard_start_escorted_rider_trip", {
        p_rider_id: v.riderId,
        p_member_id: v.memberId,
      });
      if (error) throw error;
      return data as unknown as { message: string };
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["riders"] });
      qc.invalidateQueries({ queryKey: ["entries"] });
    },
  });
}

export function useAskResidentForRider() {
  return useMutation({
    mutationFn: async (v: { riderId: string; memberId: string }) => {
      const { data, error } = await supabase.rpc("guard_ask_resident_for_rider", {
        p_rider_id: v.riderId,
        p_member_id: v.memberId,
      });
      if (error) throw error;
      return data as unknown as { request_id: string; expires_at: string };
    },
  });
}

/** Polls the resident's answer while the guard waits at the gate. */
export function useGateRiderRequest(requestId: string | null) {
  return useQuery({
    queryKey: ["riders", "gate-request", requestId],
    enabled: Boolean(requestId),
    refetchInterval: (q) => {
      const s = (q.state.data as { status?: string } | undefined)?.status;
      return s && s !== "pending" ? false : 3_000;
    },
    queryFn: async () => {
      const { data, error } = await supabase.rpc("gate_rider_request_status", {
        p_request_id: requestId!,
      });
      if (error) throw error;
      return data as unknown as {
        status: "pending" | "approved" | "declined" | "used" | "expired" | "cancelled";
        resident: string | null;
      };
    },
  });
}

export function useRequestRider() {
  const invalidate = useInvalidateRiders();
  return useMutation({
    mutationFn: async (riderId: string | null) => {
      const { data, error } = await supabase.rpc("resident_request_rider", {
        p_rider_id: riderId,
      });
      if (error) throw error;
      return data as unknown as { request_id: string; expires_at: string };
    },
    onSuccess: invalidate,
  });
}

export function useRespondRiderRequest() {
  const invalidate = useInvalidateRiders();
  return useMutation({
    mutationFn: async (v: { requestId: string; approve: boolean }) => {
      const { error } = await supabase.rpc("resident_respond_rider_request", {
        p_request_id: v.requestId,
        p_approve: v.approve,
      });
      if (error) throw error;
    },
    onSuccess: invalidate,
  });
}

export function useCancelRiderRequest() {
  const invalidate = useInvalidateRiders();
  return useMutation({
    mutationFn: async (requestId: string) => {
      const { error } = await supabase.rpc("resident_cancel_rider_request", {
        p_request_id: requestId,
      });
      if (error) throw error;
    },
    onSuccess: invalidate,
  });
}

/** Signed, short-lived links for rider photos (the bucket is private). */
export function useRiderPhotoUrls(paths: (string | null | undefined)[]) {
  const list = [...new Set(paths.filter((p): p is string => Boolean(p)))].sort();
  return useQuery({
    queryKey: ["riders", "photos", list],
    enabled: list.length > 0,
    staleTime: 30 * 60_000,
    queryFn: async () => {
      const { data, error } = await supabase.storage
        .from("rider-photos")
        .createSignedUrls(list, 60 * 60);
      if (error) throw error;
      const out: Record<string, string> = {};
      for (const item of data ?? [])
        if (item.path && item.signedUrl) out[item.path] = item.signedUrl;
      return out;
    },
  });
}

export type DeliveryInside = {
  id: string;
  rider_name: string;
  rider_phone: string;
  plate: string | null;
  company: string | null;
  registered_tag: string | null;
  entered_at: string;
  due_at: string;
  overdue: boolean;
  unit_label: string;
};

export type RiderCodeLookup = {
  status: "ok" | "denied" | "unknown";
  message: string;
  rider?: Rider;
};

/** Deliveries inside the estate now. Also raises overstay alerts while a security screen is open. */
export function useDeliveriesInside() {
  const { membership, role } = useAuth();
  return useQuery({
    queryKey: ["riders", "deliveries", membership?.estate_id],
    enabled: role === "guard" || role === "manager",
    refetchInterval: 60_000,
    queryFn: async () => {
      await supabase.rpc("flag_overdue_deliveries");
      const { data, error } = await supabase.rpc("deliveries_inside");
      if (error) throw error;
      return (data ?? []) as unknown as DeliveryInside[];
    },
  });
}

export async function lookupRiderCode(code: string) {
  const { data, error } = await supabase.rpc("lookup_rider_code", { p_code: code });
  if (error) throw error;
  return data as unknown as RiderCodeLookup;
}

export type DeliveryForm = {
  unitLabel: string;
  riderName: string;
  riderPhone: string;
  plate: string;
  company: string;
  riderCode: string | null;
};

export function useLogDelivery() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (f: DeliveryForm) => {
      const { data, error } = await supabase.rpc("guard_log_delivery", {
        p_unit_label: f.unitLabel,
        p_rider_name: f.riderName,
        p_rider_phone: f.riderPhone,
        p_plate: f.plate,
        p_company: f.company,
        p_rider_code: f.riderCode ?? "",
      });
      if (error) throw error;
      return data as unknown as { delivery_id: string; message: string };
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["riders"] });
      qc.invalidateQueries({ queryKey: ["entries"] });
    },
  });
}

export function useLogDeliveryExit() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { data, error } = await supabase.rpc("guard_log_delivery_exit", { p_delivery_id: id });
      if (error) throw error;
      return data as unknown as { message: string };
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["riders"] });
      qc.invalidateQueries({ queryKey: ["entries"] });
    },
  });
}
