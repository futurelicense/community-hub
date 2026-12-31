import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Bike, CheckCircle2, Loader2, Phone, UserCheck, XCircle } from "lucide-react";
import { Button, Card, Input, Label } from "@/components/AppShell";
import { RiderPhoto, RiderTag } from "@/components/RiderBits";
import { useEstateMembers } from "@/hooks/useEstateMembers";
import {
  useAskResidentForRider,
  useGateRiderRequest,
  useRiderPhotoUrls,
  useStartEscortedTrip,
  type Rider,
} from "@/hooks/useRiders";

export type RiderAtGate = {
  rider: Rider;
  message: string;
  /** True when the rider is allowed in but needs a resident to vouch for this trip. */
  needsReason: boolean;
  callInEnabled: boolean;
};

/**
 * Shown under the scanner after a rider's sticker is read: the photo to compare,
 * and, when the trip needs a reason, the two ways to give one.
 */
export function RiderGatePanel({ gate, onDone }: { gate: RiderAtGate; onDone: () => void }) {
  const { rider } = gate;
  const photo = useRiderPhotoUrls([rider.photo_path]).data?.[rider.photo_path ?? ""];
  const { data: members = [] } = useEstateMembers(false);
  const residents = useMemo(() => members.filter((m) => m.role === "resident"), [members]);
  const [query, setQuery] = useState("");
  const [memberId, setMemberId] = useState("");
  const [requestId, setRequestId] = useState<string | null>(null);
  const escort = useStartEscortedTrip();
  const ask = useAskResidentForRider();
  const { data: answer } = useGateRiderRequest(requestId);

  useEffect(() => {
    if (!answer || !requestId) return;
    if (answer.status === "used") {
      toast.success(`${answer.resident ?? "The resident"} approved. Let ${rider.tag_number} in.`);
      onDone();
    }
  }, [answer, requestId, rider.tag_number, onDone]);

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return residents.slice(0, 6);
    return residents
      .filter((m) => `${m.full_name ?? ""} ${m.unit_label ?? ""}`.toLowerCase().includes(q))
      .slice(0, 6);
  }, [residents, query]);
  const chosen = residents.find((m) => m.id === memberId);

  const startEscorted = async () => {
    try {
      const r = await escort.mutateAsync({ riderId: rider.id, memberId });
      toast.success(r.message);
      onDone();
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  const askResident = async () => {
    try {
      const r = await ask.mutateAsync({ riderId: rider.id, memberId });
      setRequestId(r.request_id);
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  const waiting = requestId && (!answer || answer.status === "pending");
  const refused =
    requestId && answer && ["declined", "expired", "cancelled"].includes(answer.status);

  return (
    <Card className="border-amber-400/40">
      <div className="flex items-start gap-4">
        <RiderPhoto rider={rider} url={photo} size="lg" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <Bike className="h-4 w-4 text-amber-300" />
            <RiderTag tag={rider.tag_number} />
          </div>
          <p className="mt-1 text-lg font-medium">{rider.full_name}</p>
          <p className="text-sm text-muted-foreground">
            {rider.bike_plate}
            {rider.bike_description ? ` · ${rider.bike_description}` : ""}
          </p>
          <a
            href={`tel:${rider.phone}`}
            className="mt-1 inline-flex items-center gap-1 text-sm text-gold"
          >
            <Phone className="h-3.5 w-3.5" /> {rider.phone}
          </a>
          <p className="mt-2 text-xs text-muted-foreground">
            Check the face and plate match before letting the bike through.
          </p>
        </div>
      </div>

      <p
        className={
          "mt-4 rounded-xl px-3 py-2 text-sm " +
          (gate.needsReason ? "bg-amber-400/10 text-amber-200" : "bg-muted text-muted-foreground")
        }
      >
        {gate.message}
      </p>

      {gate.needsReason && !requestId && (
        <div className="mt-4 space-y-3">
          <div>
            <Label>Which resident?</Label>
            <Input
              placeholder="Search name or unit"
              value={
                chosen ? `${chosen.full_name ?? "Resident"} · ${chosen.unit_label ?? ""}` : query
              }
              onChange={(e) => {
                setMemberId("");
                setQuery(e.target.value);
              }}
              aria-label="Search residents"
            />
            {!chosen && (
              <ul className="mt-2 max-h-56 overflow-y-auto rounded-xl hairline">
                {matches.map((m) => (
                  <li key={m.id}>
                    <button
                      type="button"
                      className="flex w-full justify-between px-3 py-2.5 text-left text-sm hover:bg-secondary/60"
                      onClick={() => setMemberId(m.id)}
                    >
                      <span>{m.full_name ?? "Resident"}</span>
                      <span className="text-muted-foreground">{m.unit_label}</span>
                    </button>
                  </li>
                ))}
                {matches.length === 0 && (
                  <li className="px-3 py-2.5 text-sm text-muted-foreground">No resident found.</li>
                )}
              </ul>
            )}
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            <Button disabled={!memberId || escort.isPending} onClick={startEscorted}>
              <UserCheck className="h-4 w-4" /> Resident is on the bike
            </Button>
            {gate.callInEnabled && (
              <Button variant="outline" disabled={!memberId || ask.isPending} onClick={askResident}>
                Ask resident to approve
              </Button>
            )}
          </div>
          <Button variant="ghost" className="w-full" onClick={onDone}>
            Turn the rider away
          </Button>
        </div>
      )}

      {waiting && (
        <div className="mt-4 flex items-center gap-2 text-sm text-muted-foreground" role="status">
          <Loader2 className="h-4 w-4 animate-spin" /> Waiting for{" "}
          {answer?.resident ?? chosen?.full_name ?? "the resident"} to approve…
        </div>
      )}
      {refused && (
        <div className="mt-4 space-y-2">
          <p className="flex items-center gap-2 text-sm text-destructive">
            <XCircle className="h-4 w-4" />
            {answer.status === "declined"
              ? "The resident declined. Don't let the rider in."
              : "No answer in time. Ask again, or turn the rider away."}
          </p>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => setRequestId(null)}>
              Try again
            </Button>
            <Button variant="ghost" onClick={onDone}>
              Done
            </Button>
          </div>
        </div>
      )}

      {!gate.needsReason && (
        <Button variant="outline" className="mt-4 w-full" onClick={onDone}>
          <CheckCircle2 className="h-4 w-4" /> Done
        </Button>
      )}
    </Card>
  );
}
