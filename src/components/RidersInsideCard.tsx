import { Card, Badge } from "@/components/AppShell";
import { RiderTag } from "@/components/RiderBits";
import { clockTime, minutesBetween } from "@/lib/rider-time";
import { tripModeLabel, useRiderDirectory, useRidersInside } from "@/hooks/useRiders";

/** Bikes inside the estate now, with any that have overstayed flagged. Hidden when there are none. */
export function RidersInsideCard({ className = "" }: { className?: string }) {
  const { data: directory } = useRiderDirectory();
  const { data: inside = [] } = useRidersInside(Boolean(directory?.enabled));
  if (!directory?.enabled || inside.length === 0) return null;
  const overdue = inside.filter((t) => t.overdue).length;

  return (
    <Card className={className}>
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-lg">Bikes inside now</h2>
        {overdue > 0 ? (
          <Badge tone="danger">{overdue} overstayed</Badge>
        ) : (
          <Badge tone="muted">Limit {directory.max_trip_minutes} min</Badge>
        )}
      </div>
      <ul className="divide-y divide-border/60">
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
            <span className="shrink-0 whitespace-nowrap">
              <Badge
                tone={t.overdue ? "danger" : "muted"}
              >{`${minutesBetween(t.entered_at)} min`}</Badge>
            </span>
          </li>
        ))}
      </ul>
    </Card>
  );
}
