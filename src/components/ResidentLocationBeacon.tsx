import { useAuth } from "@/contexts/AuthContext";
import { useResidentLocationBeacon } from "@/hooks/useMemberLocation";
import { useLocationConsent } from "@/hooks/useLocationConsent";
import { Button } from "@/components/AppShell";
import { MapPin } from "lucide-react";

export function ResidentLocationBeacon() {
  const { role } = useAuth();
  const { consent, grant, deny } = useLocationConsent();

  // Only residents are tracked; consent dialog is only shown to residents
  const isResident = role === "resident";
  const showDialog = isResident && consent === null;

  // The beacon hook starts only when consent is granted
  useResidentLocationBeaconConditional(isResident && consent === "granted");

  if (!showDialog) return null;

  return (
    <div className="fixed inset-x-0 bottom-0 z-50 border-t border-border bg-card p-4 shadow-2xl sm:bottom-6 sm:inset-x-auto sm:left-1/2 sm:w-full sm:max-w-sm sm:-translate-x-1/2 sm:rounded-2xl sm:border">
      <div className="flex items-start gap-3">
        <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-primary/15 text-gold">
          <MapPin className="h-5 w-5" />
        </div>
        <div className="flex-1">
          <p className="text-sm font-semibold text-foreground">Share your location with estate management?</p>
          <p className="mt-1 text-xs text-muted-foreground">
            Your approximate GPS position will be shared with your estate manager and security staff while you use
            the app. This helps with emergency response and estate map features. You can change this in settings.
          </p>
        </div>
      </div>
      <div className="mt-4 flex gap-2">
        <Button variant="outline" className="flex-1 text-xs" onClick={deny}>
          Not now
        </Button>
        <Button className="flex-1 text-xs" onClick={grant}>
          Allow
        </Button>
      </div>
    </div>
  );
}

/** Wrapper that conditionally activates the beacon based on consent. */
function useResidentLocationBeaconConditional(active: boolean) {
  useResidentLocationBeacon(active);
}
