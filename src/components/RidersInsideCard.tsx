import { toast } from "sonner";
import { Package } from "lucide-react";
import { Card, Badge, Button } from "@/components/AppShell";
import { RiderTag } from "@/components/RiderBits";
import { clockTime, minutesBetween } from "@/lib/rider-time";
import {
  tripModeLabel,
  useDeliveriesInside,
  useLogDeliveryExit,
  useRiderDirectory,
  useRidersInside,
} from "@/hooks/useRiders";

/**
 * Riders and deliveries inside the estate now, with overstays flagged. Hidden when there are none.
 * Registered riders can also scan their sticker to log out.
 */
export function RidersInsideCard({ className = "" }: { className?: string }) {
  const { data: directory } = useRiderDirectory();
  const { data: inside = [] } = useRidersInside(Boolean(directory?.enabled));
  const { data: deliveries = [] } = useDeliveriesInside();
  const logOut = useLogDeliveryExit();
  if (inside.length === 0 && deliveries.length === 0) return null;
  const overdue =
    inside.filter((t) => t.overdue).length + deliveries.filter((d) => d.overdue).length;

  const markOut = async (id: string) => {
    try {
      toast.success((await logOut.mutateAsync(id)).message);
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  const minutes = (iso: string, late: boolean) => (
    <span className="shrink-0 whitespace-nowrap">
      <Badge tone={late ? "danger" : "muted"}>{`${minutesBetween(iso)} min`}</Badge>
    </span>
  );

  return (
    <Card className={className}>
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-lg">Inside now</h2>
        {overdue > 0 && <Badge tone="danger">{overdue} overstayed</Badge>}
      </div>
      <ul className="divide-y divide-border/60">
        {deliveries.map((d) => (
          <li key={d.id} className="flex items-center justify-between gap-3 py-3">
            <div className="flex min-w-0 items-center gap-3">
              {d.registered_tag ? (
                <RiderTag tag={d.registered_tag} />
              ) : (
                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-md bg-primary/10 text-gold">
                  <Package className="h-4 w-4" />
                </span>
              )}
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">
                  {[d.rider_name, d.company, d.plate].filter(Boolean).join(" · ")}
                </p>
                <p className="truncate text-xs text-muted-foreground">
                  Delivery for {d.unit_label} · in at {clockTime(d.entered_at)}
                </p>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              {minutes(d.entered_at, d.overdue)}
              <Button
                variant="outline"
                className="!px-3 !py-1.5"
                disabled={logOut.isPending}
                onClick={() => markOut(d.id)}
                aria-label={`Log ${d.rider_name} out`}
              >
                Out
              </Button>
            </div>
          </li>
        ))}
        {inside.map((t) => (
          <li key={t.trip_id} className="flex items-center justify-between gap-3 py-3">
            <div className="flex min-w-0 items-center gap-3">
              <RiderTag tag={t.rider.tag_number} />
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">
                  {t.rider.full_name} · {t.rider.bike_plate}
                </p>
                <p className="truncate text-xs text-muted-foreground">
                  {tripModeLabel[t.mode]}
                  {t.resident ? ` · ${t.resident}` : ""} · in at {clockTime(t.entered_at)}
                </p>
              </div>
            </div>
            {minutes(t.entered_at, t.overdue)}
          </li>
        ))}
      </ul>
    </Card>
  );
}
