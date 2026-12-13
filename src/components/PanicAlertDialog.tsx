import { useState } from "react";
import { AlertTriangle, Loader2, MapPin } from "lucide-react";
import { Card, Button, Label } from "@/components/AppShell";
import { getCurrentPosition, reverseGeocodeClient, type GeoPosition } from "@/lib/location";

type Props = {
  open: boolean;
  onClose: () => void;
  onSubmit: (input: {
    reason: string;
    location: string;
    latitude: number;
    longitude: number;
  }) => Promise<void>;
  unitLabel?: string | null;
};

export function PanicAlertDialog({ open, onClose, onSubmit, unitLabel }: Props) {
  const [reason, setReason] = useState("");
  const [position, setPosition] = useState<GeoPosition | null>(null);
  const [locationLabel, setLocationLabel] = useState<string | null>(null);
  const [locating, setLocating] = useState(false);
  const [locError, setLocError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (!open) return null;

  const captureLocation = async () => {
    setLocating(true);
    setLocError(null);
    try {
      const pos = await getCurrentPosition();
      setPosition(pos);
      const label = await reverseGeocodeClient(pos.latitude, pos.longitude);
      setLocationLabel(label);
    } catch (e) {
      setLocError((e as Error).message);
      setPosition(null);
      setLocationLabel(null);
    } finally {
      setLocating(false);
    }
  };

  const submit = async () => {
    if (!reason.trim()) return;
    if (!position) {
      setLocError("GPS location is required before sending a panic alert.");
      return;
    }
    setSubmitting(true);
    try {
      await onSubmit({
        reason: reason.trim(),
        location: locationLabel ?? `${position.latitude}, ${position.longitude}`,
        latitude: position.latitude,
        longitude: position.longitude,
      });
      setReason("");
      setPosition(null);
      setLocationLabel(null);
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-background/70 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <Card className="w-full max-w-md">
        <div onClick={(e) => e.stopPropagation()}>
          <div className="flex items-center gap-2 text-destructive">
            <AlertTriangle className="h-5 w-5" />
            <h3 className="font-display text-2xl">Emergency panic</h3>
          </div>
          <p className="mt-2 text-sm text-muted-foreground">
            Alerts estate security and management with your reason and live GPS location.
            {unitLabel ? ` Unit ${unitLabel}.` : ""}
          </p>

          <div className="mt-5 grid gap-4">
            <div>
              <Label>What is happening?</Label>
              <textarea
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                rows={3}
                placeholder="e.g. Intruder at my door, medical emergency…"
                className="mt-1.5 w-full rounded-xl border border-border bg-background/60 px-4 py-2.5 text-sm"
              />
            </div>

            <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-4">
              <div className="flex items-start gap-2">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-destructive" />
                <div className="min-w-0 flex-1 text-sm">
                  {position ? (
                    <>
                      <div className="font-medium text-foreground">Location captured</div>
                      <div className="mt-1 text-xs text-muted-foreground">{locationLabel}</div>
                      <div className="mt-1 font-mono text-[10px] text-muted-foreground">
                        {position.latitude.toFixed(5)}, {position.longitude.toFixed(5)}
                        {position.accuracy != null ? ` · ±${Math.round(position.accuracy)}m` : ""}
                      </div>
                    </>
                  ) : (
                    <div className="text-muted-foreground">
                      GPS location required for panic alerts.
                    </div>
                  )}
                </div>
              </div>
              <Button
                type="button"
                variant="outline"
                className="mt-3 w-full"
                onClick={captureLocation}
                disabled={locating}
              >
                {locating ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" /> Getting location…
                  </>
                ) : position ? (
                  "Refresh location"
                ) : (
                  "Share my location"
                )}
              </Button>
              {locError && <p className="mt-2 text-xs text-destructive">{locError}</p>}
            </div>
          </div>

          <div className="mt-5 flex justify-end gap-2">
            <Button variant="ghost" onClick={onClose} disabled={submitting}>
              Cancel
            </Button>
            <Button
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={submit}
              disabled={submitting || !reason.trim() || !position}
            >
              {submitting ? "Sending…" : "Send panic alert"}
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
}
