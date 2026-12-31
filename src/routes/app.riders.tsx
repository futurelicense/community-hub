import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Bike, Check, Clock, Phone, X } from "lucide-react";
import { AppShell, Badge, Button } from "@/components/AppShell";
import { MobileCard, SectionTitle } from "@/components/resident/MobileCard";
import { EmptyState, LoadingRows } from "@/components/states";
import { RiderPhoto, RiderTag } from "@/components/RiderBits";
import { clockTime } from "@/lib/rider-time";
import { requireRole } from "@/lib/guards";
import {
  tripModeLabel,
  useCancelRiderRequest,
  useMyRiderActivity,
  useRequestRider,
  useRespondRiderRequest,
  useRiderDirectory,
  useRiderPhotoUrls,
  type Rider,
} from "@/hooks/useRiders";

export const Route = createFileRoute("/app/riders")({
  beforeLoad: () => requireRole("resident"),
  component: ResidentRidersPage,
});

function useMinutesLeft(iso?: string) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!iso) return;
    const t = setInterval(() => setNow(Date.now()), 15_000);
    return () => clearInterval(t);
  }, [iso]);
  return iso ? Math.max(0, Math.ceil((new Date(iso).getTime() - now) / 60_000)) : 0;
}

function ResidentRidersPage() {
  const { data: directory, isLoading } = useRiderDirectory();
  const { data: activity } = useMyRiderActivity();
  const riders = directory?.riders ?? [];
  const photos =
    useRiderPhotoUrls([
      ...riders.map((r) => r.photo_path),
      ...(activity?.requests ?? []).map((q) => q.rider?.photo_path),
    ]).data ?? {};
  const request = useRequestRider();
  const respond = useRespondRiderRequest();
  const cancel = useCancelRiderRequest();

  const gateAsks = (activity?.requests ?? []).filter((q) => q.source === "gate");
  const myRequest = (activity?.requests ?? []).find((q) => q.source === "resident");
  const minutesLeft = useMinutesLeft(myRequest?.expires_at);

  const callRider = async (rider: Rider | null) => {
    try {
      await request.mutateAsync(rider?.id ?? null);
      toast.success(
        rider
          ? `Request sent. Call ${rider.full_name.split(" ")[0]} to come to the gate.`
          : "Request sent. The first registered rider to reach the gate will be let in.",
      );
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  const answer = async (requestId: string, approve: boolean) => {
    try {
      await respond.mutateAsync({ requestId, approve });
      toast.success(
        approve
          ? "Approved. The guard will let the rider in."
          : "Declined. The guard has been told.",
      );
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  if (isLoading) {
    return (
      <AppShell title="Bike riders">
        <LoadingRows />
      </AppShell>
    );
  }

  if (!directory?.enabled) {
    return (
      <AppShell title="Bike riders">
        <EmptyState
          icon={Bike}
          title="Bikes aren't allowed in this estate"
          description="Your estate office hasn't registered any bike riders. Ask them if you need one."
        />
      </AppShell>
    );
  }

  return (
    <AppShell
      title="Bike riders"
      subtitle={`Registered riders · bikes allowed ${directory.hours_start}–${directory.hours_end}, up to ${directory.max_trip_minutes} min per trip`}
    >
      {gateAsks.map((q) => (
        <MobileCard key={q.id} className="mb-4 border-amber-400/50">
          <p className="text-sm font-semibold uppercase tracking-wider text-amber-300">
            At the gate now
          </p>
          {q.rider && (
            <div className="mt-3 flex items-center gap-4">
              <RiderPhoto
                rider={q.rider}
                url={q.rider.photo_path ? photos[q.rider.photo_path] : undefined}
              />
              <div>
                <div className="flex items-center gap-2">
                  <RiderTag tag={q.rider.tag_number} />
                  <span className="text-lg font-semibold">{q.rider.full_name}</span>
                </div>
                <p className="text-sm text-muted-foreground">{q.rider.bike_plate}</p>
              </div>
            </div>
          )}
          <p className="mt-3 text-base">
            Did you call this rider? The guard is waiting for your answer.
          </p>
          <div className="mt-4 grid grid-cols-2 gap-3">
            <Button
              className="!py-3 text-base"
              disabled={respond.isPending}
              onClick={() => answer(q.id, true)}
            >
              <Check className="h-5 w-5" /> Let them in
            </Button>
            <Button
              variant="outline"
              className="!py-3 text-base"
              disabled={respond.isPending}
              onClick={() => answer(q.id, false)}
            >
              <X className="h-5 w-5" /> Decline
            </Button>
          </div>
        </MobileCard>
      ))}

      {directory.call_in_enabled && (
        <MobileCard className="mb-6">
          {myRequest ? (
            <>
              <div className="flex items-center gap-2 text-gold">
                <Clock className="h-5 w-5" />
                <span className="font-semibold">Request open · {minutesLeft} min left</span>
              </div>
              <p className="mt-2 text-base">
                {myRequest.rider
                  ? `${myRequest.rider.full_name} (${myRequest.rider.tag_number}) will be let in when they scan at the gate.`
                  : "The first registered rider to scan at the gate will be let in."}
              </p>
              <Button
                variant="ghost"
                className="mt-3"
                disabled={cancel.isPending}
                onClick={() => cancel.mutate(myRequest.id)}
              >
                Cancel request
              </Button>
            </>
          ) : (
            <>
              <p className="text-lg font-semibold">Need a bike to come in?</p>
              <p className="mt-1 text-base text-muted-foreground">
                Call a rider below, then tap Request so the gate lets them in. Or let any registered
                rider in for the next 30 minutes.
              </p>
              <Button
                variant="outline"
                className="mt-4 w-full !py-3 text-base"
                disabled={request.isPending}
                onClick={() => callRider(null)}
              >
                Let any registered rider in
              </Button>
            </>
          )}
        </MobileCard>
      )}

      <SectionTitle>Registered riders</SectionTitle>
      {riders.length === 0 ? (
        <EmptyState
          icon={Bike}
          title="No riders registered yet"
          description="The estate office registers riders. Check back later."
        />
      ) : (
        <div className="space-y-3">
          {riders.map((r) => (
            <MobileCard key={r.id} className="!p-4">
              <div className="flex items-center gap-4">
                <RiderPhoto rider={r} url={r.photo_path ? photos[r.photo_path] : undefined} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <RiderTag tag={r.tag_number} />
                    <span className="truncate text-lg font-semibold">{r.full_name}</span>
                  </div>
                  <p className="truncate text-sm text-muted-foreground">
                    {r.bike_plate}
                    {r.bike_description ? ` · ${r.bike_description}` : ""}
                  </p>
                </div>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <a
                  href={`tel:${r.phone}`}
                  className="inline-flex items-center justify-center gap-1.5 rounded-full hairline bg-card/50 px-4 py-2.5 text-sm font-medium"
                >
                  <Phone className="h-4 w-4" /> Call
                </a>
                {directory.call_in_enabled ? (
                  <Button
                    disabled={request.isPending || myRequest?.rider?.id === r.id}
                    onClick={() => callRider(r)}
                  >
                    {myRequest?.rider?.id === r.id ? "Requested" : "Request"}
                  </Button>
                ) : (
                  <span className="self-center text-center text-xs text-muted-foreground">
                    Ride in with them to enter
                  </span>
                )}
              </div>
            </MobileCard>
          ))}
        </div>
      )}

      {(activity?.trips.length ?? 0) > 0 && (
        <>
          <SectionTitle className="mt-6">Your recent bike trips</SectionTitle>
          <MobileCard className="!p-4">
            <ul className="divide-y divide-border/60">
              {activity!.trips.map((t) => (
                <li key={t.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="truncate font-medium">
                      {t.rider.tag_number} · {t.rider.full_name}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {tripModeLabel[t.mode]} ·{" "}
                      {new Date(t.entered_at).toLocaleDateString([], {
                        day: "numeric",
                        month: "short",
                      })}{" "}
                      {clockTime(t.entered_at)}
                      {t.exited_at ? `–${clockTime(t.exited_at)}` : ""}
                    </p>
                  </div>
                  {t.status === "inside" && <Badge tone="gold">Inside</Badge>}
                </li>
              ))}
            </ul>
          </MobileCard>
          <p className="mt-2 px-1 text-sm text-muted-foreground">
            A trip you don't recognise? Tell the estate office.
          </p>
        </>
      )}
    </AppShell>
  );
}
