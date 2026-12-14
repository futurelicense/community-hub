import { toast } from "sonner";
import { createFileRoute, Link } from "@tanstack/react-router";
import { AppShell, Card, Badge, Button } from "@/components/AppShell";
import { timeAgo } from "@/lib/format";
import { ArrowLeft, MapPin, ShieldAlert, UserX } from "lucide-react";
import { requireRole } from "@/lib/guards";
import { useIncidents, useAcknowledgeIncident, useResolveIncident } from "@/hooks/useIncidents";
import { useSuspendedResidents, useUnsuspendResident } from "@/hooks/useLevyReconciliation";
import { openStreetMapUrl } from "@/lib/location";

export const Route = createFileRoute("/app/manager/operations")({
  beforeLoad: () => requireRole("manager"),
  component: ManagerOperationsPage,
});

function ManagerOperationsPage() {
  const { data: incidents = [] } = useIncidents();
  const {
    data: suspended = [],
    isError: suspendedError,
    error: suspendedErr,
  } = useSuspendedResidents();
  const acknowledge = useAcknowledgeIncident();
  const resolve = useResolveIncident();
  const unsuspend = useUnsuspendResident();

  const panicAlerts = incidents.filter((i) => i.incident_type === "panic");
  const activePanic = panicAlerts.filter((i) => i.status !== "resolved");

  return (
    <AppShell
      title="Estate operations"
      subtitle="Panic alerts & resident service status"
      actions={
        <Link to="/app/manager">
          <Button variant="outline" aria-label="Back to overview">
            <ArrowLeft className="h-4 w-4" /> <span className="hidden sm:inline">Overview</span>
          </Button>
        </Link>
      }
    >
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg">Panic alerts</h2>
            <Badge tone={activePanic.length > 0 ? "danger" : "muted"}>
              {activePanic.length} active
            </Badge>
          </div>
          <ul className="space-y-3">
            {panicAlerts.length === 0 ? (
              <li className="text-sm text-muted-foreground">No panic alerts recorded.</li>
            ) : (
              panicAlerts.map((inc) => (
                <li key={inc.id} className="rounded-xl bg-background/50 p-4 hairline">
                  <div className="flex items-start gap-2">
                    <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-destructive" />
                    <div className="min-w-0 flex-1">
                      <div className="font-medium">{inc.title}</div>
                      {inc.description && (
                        <p className="mt-1 text-sm text-muted-foreground">{inc.description}</p>
                      )}
                      <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                        <span>{timeAgo(inc.created_at)}</span>
                        <Badge
                          tone={
                            inc.status === "open"
                              ? "danger"
                              : inc.status === "acknowledged"
                                ? "gold"
                                : "success"
                          }
                        >
                          {inc.status}
                        </Badge>
                      </div>
                      {inc.location && (
                        <div className="mt-2 flex items-start gap-1 text-xs">
                          <MapPin className="mt-0.5 h-3 w-3 shrink-0" />
                          <span>{inc.location}</span>
                        </div>
                      )}
                      {inc.latitude != null && inc.longitude != null && (
                        <a
                          href={openStreetMapUrl(inc.latitude, inc.longitude)}
                          target="_blank"
                          rel="noreferrer"
                          className="mt-2 inline-flex items-center gap-1 text-xs text-gold hover:underline"
                        >
                          View on map
                        </a>
                      )}
                    </div>
                  </div>
                  <div className="mt-3 flex gap-2">
                    {inc.status === "open" && (
                      <Button
                        variant="outline"
                        className="flex-1 text-xs"
                        onClick={() => acknowledge.mutate(inc.id)}
                        disabled={acknowledge.isPending}
                      >
                        Acknowledge
                      </Button>
                    )}
                    <Button
                      variant="outline"
                      className="flex-1 text-xs"
                      disabled={resolve.isPending}
                      onClick={() =>
                        resolve
                          .mutateAsync(inc.id)
                          .then(() => toast.success("Marked resolved."))
                          .catch((e: Error) => toast.error(e.message))
                      }
                    >
                      Mark resolved
                    </Button>
                  </div>
                </li>
              ))
            )}
          </ul>
        </Card>

        <Card>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg">Suspended residents</h2>
            <Badge tone={suspended.length > 0 ? "danger" : "muted"}>{suspended.length}</Badge>
          </div>
          {suspendedError && (
            <p className="mb-3 text-sm text-destructive">
              {(suspendedErr as Error).message}. Run migration{" "}
              <code className="text-gold">20250608120000_estate_ops_enhancements.sql</code>.
            </p>
          )}
          <ul className="space-y-3">
            {suspended.length === 0 ? (
              <li className="text-sm text-muted-foreground">All residents have active service.</li>
            ) : (
              suspended.map((r) => (
                <li
                  key={r.id}
                  className="flex items-center gap-3 rounded-xl bg-background/50 p-4 hairline"
                >
                  <div className="grid h-9 w-9 place-items-center rounded-lg bg-destructive/10 text-destructive">
                    <UserX className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-medium">{r.full_name ?? "Resident"}</div>
                    <div className="text-xs text-muted-foreground">
                      Unit {r.unit_label ?? "—"}
                      {r.service_active_until
                        ? ` · expired ${new Date(r.service_active_until).toLocaleDateString("en-NG")}`
                        : " · overdue levy"}
                    </div>
                  </div>
                  <Button
                    variant="outline"
                    className="!h-7 !px-2 !text-xs shrink-0"
                    onClick={() => unsuspend.mutate(r.id)}
                    disabled={unsuspend.isPending}
                  >
                    Unsuspend
                  </Button>
                </li>
              ))
            )}
          </ul>
        </Card>
      </div>
    </AppShell>
  );
}
