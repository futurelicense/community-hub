import { useResidentLocationBeacon } from "@/hooks/useMemberLocation";

/** Shares foreground GPS with the platform map while a resident uses the app. */
export function ResidentLocationBeacon() {
  useResidentLocationBeacon();
  return null;
}
