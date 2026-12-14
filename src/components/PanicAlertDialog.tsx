import { useEffect, useRef, useState } from "react";
import { AlertTriangle, Loader2, MapPin } from "lucide-react";
import { Button, Label, Textarea } from "@/components/AppShell";
import { Modal } from "@/components/Modal";
import { getCurrentPosition, reverseGeocodeClient, type GeoPosition } from "@/lib/location";

export type PanicInput = {
  reason: string;
  location: string | null;
  latitude: number | null;
  longitude: number | null;
};

type Props = {
  open: boolean;
  onClose: () => void;
  onSubmit: (input: PanicInput) => Promise<void>;
  unitLabel?: string | null;
};

/**
 * Emergency alert. Nothing blocks sending: the reason is optional and GPS is attached only
 * if it is ready, because location can fail indoors or be denied.
 */
export function PanicAlertDialog({ open, onClose, onSubmit, unitLabel }: Props) {
  const [reason, setReason] = useState("");
  const [position, setPosition] = useState<GeoPosition | null>(null);
  const [locationLabel, setLocationLabel] = useState<string | null>(null);
  const [locating, setLocating] = useState(false);
  const [locError, setLocError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const started = useRef(false);

  const captureLocation = async () => {
    setLocating(true);
    setLocError(null);
    try {
      const pos = await getCurrentPosition();
      setPosition(pos);
      setLocationLabel(await reverseGeocodeClient(pos.latitude, pos.longitude).catch(() => null));
    } catch (e) {
      setLocError((e as Error).message);
    } finally {
      setLocating(false);
    }
  };

  // Start locating as soon as the dialog opens, so it is usually ready by the time they send.
  useEffect(() => {
    if (open && !started.current) {
      started.current = true;
      void captureLocation();
    }
    if (!open) started.current = false;
  }, [open]);

  const reset = () => {
    setReason("");
    setPosition(null);
    setLocationLabel(null);
    setLocError(null);
    setSendError(null);
  };

  const submit = async () => {
    setSubmitting(true);
    setSendError(null);
    try {
      await onSubmit({
        reason: reason.trim() || "Panic button pressed",
        location: position
          ? (locationLabel ?? `${position.latitude.toFixed(5)}, ${position.longitude.toFixed(5)}`)
          : unitLabel
            ? `Unit ${unitLabel}`
            : null,
        latitude: position?.latitude ?? null,
        longitude: position?.longitude ?? null,
      });
      reset();
      onClose();
    } catch (e) {
      setSendError((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onOpenChange={(next) => {
        if (!next && !submitting) onClose();
      }}
      title={
        <span className="flex items-center gap-2 text-destructive">
          <AlertTriangle className="h-5 w-5" /> Emergency alert
        </span>
      }
      description={
        <>
          Every guard and manager on duty is alerted immediately
          {unitLabel ? `, with your unit (${unitLabel})` : ""}.
        </>
      }
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button variant="danger" className="sm:min-w-44" onClick={submit} disabled={submitting}>
            {submitting ? "Sending…" : "Send alert now"}
          </Button>
        </>
      }
    >
      <div className="grid gap-4">
        <div>
          <Label hint="Optional">What is happening?</Label>
          <Textarea
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            rows={2}
            placeholder="e.g. Intruder at my door, medical emergency…"
          />
        </div>

        <div
          className="flex items-start gap-3 rounded-xl border border-destructive/30 bg-destructive/5 p-3 text-sm"
          aria-live="polite"
        >
          {locating ? (
            <Loader2 className="mt-0.5 h-4 w-4 shrink-0 animate-spin text-muted-foreground" />
          ) : (
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-destructive" />
          )}
          <div className="min-w-0 flex-1">
            {position ? (
              <>
                <div className="font-medium">Your location will be included</div>
                <div className="mt-0.5 text-xs text-muted-foreground">
                  {locationLabel ??
                    `${position.latitude.toFixed(5)}, ${position.longitude.toFixed(5)}`}
                  {position.accuracy != null ? ` · ±${Math.round(position.accuracy)}m` : ""}
                </div>
              </>
            ) : locating ? (
              <div className="text-muted-foreground">Finding your location… you can send now.</div>
            ) : (
              <>
                <div className="text-muted-foreground">
                  Location unavailable. The alert still goes out
                  {unitLabel ? " with your unit" : ""}.
                </div>
                {locError && <div className="mt-0.5 text-xs text-muted-foreground">{locError}</div>}
                <button
                  type="button"
                  className="mt-1 text-xs font-medium text-gold underline-offset-2 hover:underline"
                  onClick={() => void captureLocation()}
                >
                  Try again
                </button>
              </>
            )}
          </div>
        </div>
        {sendError && (
          <p className="text-sm text-destructive" role="alert">
            Could not send: {sendError}. Call estate security directly if you can.
          </p>
        )}
      </div>
    </Modal>
  );
}
