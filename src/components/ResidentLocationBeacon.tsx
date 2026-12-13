import { useAuth } from "@/contexts/AuthContext";
import { useResidentLocationBeacon } from "@/hooks/useMemberLocation";
import { useLocationConsent } from "@/hooks/useLocationConsent";
import { Button } from "@/components/AppShell";
import { MapPin } from "lucide-react";

export function ResidentLocationBeacon() {
  const { role } = useAuth();
  const { consent, grant, deny } = useLocationConsent();

  const isResident = role === "resident";
  const showDialog = isResident && consent === null;

  useResidentLocationBeaconConditional(isResident && consent === "granted");

  if (!showDialog) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-background/70 p-5 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="location-consent-title"
    >
      <div className="w-full max-w-sm rounded-3xl border border-border bg-card p-6 shadow-2xl">
        <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-primary/15 text-gold">
          <MapPin className="h-7 w-7" />
        </div>
        <h2
          id="location-consent-title"
          className="mt-4 text-center text-lg font-semibold text-foreground"
        >
          Share your location with estate management?
        </h2>
        <p className="mt-2 text-center text-sm leading-relaxed text-muted-foreground">
          Your approximate GPS position helps with emergency response and the estate map while you
          use the app. You can change this later in settings.
        </p>
        <div className="mt-6 flex flex-col gap-3">
          <Button className="w-full !rounded-2xl !py-3.5 !text-base" onClick={grant}>
            Allow location
          </Button>
          <Button
            variant="outline"
            className="w-full !rounded-2xl !py-3.5 !text-base"
            onClick={deny}
          >
            Not now
          </Button>
        </div>
      </div>
    </div>
  );
}

function useResidentLocationBeaconConditional(active: boolean) {
  useResidentLocationBeacon(active);
}
