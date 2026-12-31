import { ActiveAlerts } from "@/components/ActiveAlerts";
import { toast } from "sonner";
import { Modal } from "@/components/Modal";
import { RiderGatePanel, type RiderAtGate } from "@/components/RiderGatePanel";
import { RidersInsideCard } from "@/components/RidersInsideCard";
import { useConfirm } from "@/hooks/useConfirm";
import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useRef, useState } from "react";
import { AppShell, Card, Button, Input, Label, Badge } from "@/components/AppShell";
import { GateScannerPanel, type VerifyResult } from "@/components/GateScannerPanel";
import { timeAgo } from "@/lib/format";
import { AlertTriangle, LogIn, LogOut, ShieldAlert, Truck } from "lucide-react";
import { requireRole } from "@/lib/guards";
import { useVerifyVisitor } from "@/hooks/useVisitors";
import { useEntries } from "@/hooks/useEntries";
import { useVisitors } from "@/hooks/useVisitors";
import { useAcknowledgeIncident, useIncidents, useReportIncident } from "@/hooks/useIncidents";
import { openStreetMapUrl } from "@/lib/location";
import { supabase } from "@/lib/supabase/client";
import { useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query-keys";
import { useAuth } from "@/contexts/AuthContext";
import { parseVisitorQrPayload } from "@/lib/visitor-qr";

export const Route = createFileRoute("/app/security/")({
  beforeLoad: () => requireRole("guard", "manager"),
  component: Security,
});

function Security() {
  const confirm = useConfirm();
  const { data: entries = [] } = useEntries();
  const { data: visitors = [] } = useVisitors();
  const { data: incidents = [] } = useIncidents();
  const verifyMutation = useVerifyVisitor();
  const reportIncident = useReportIncident();
  const acknowledgeIncident = useAcknowledgeIncident();
  const [result, setResult] = useState<VerifyResult | null>(null);
  const [riderAtGate, setRiderAtGate] = useState<RiderAtGate | null>(null);
  const clearRider = useCallback(() => setRiderAtGate(null), []);
  const [incidentOpen, setIncidentOpen] = useState(false);
  const [incidentDesc, setIncidentDesc] = useState("");
  const [incidentLocation, setIncidentLocation] = useState("Gate 1");
  const [deliveryOpen, setDeliveryOpen] = useState(false);
  const [deliveryWho, setDeliveryWho] = useState("");
  const [deliveryUnit, setDeliveryUnit] = useState("");
  const { membership, estate, role } = useAuth();
  const qc = useQueryClient();

  const openIncidents = incidents.filter((i) => i.status === "open");
  const pendingCodes = visitors
    .filter((v) => v.status !== "exited")
    .map((v) => ({
      id: v.id,
      code: v.status === "arrived" && v.exit_code ? v.exit_code : v.code,
      name: v.name,
      kind: v.status === "arrived" ? ("exit" as const) : ("entry" as const),
    }));

  const verificationInFlight = useRef(false);
  const runVerify = useCallback(
    async (rawCode: string) => {
      if (verificationInFlight.current) return;
      const code = parseVisitorQrPayload(rawCode);
      if (!code) {
        setResult({
          status: "denied",
          message: "Could not read a valid 6-character gate code.",
        });
        return;
      }
      verificationInFlight.current = true;
      setResult(null);
      setRiderAtGate(null);
      try {
        const data = await verifyMutation.mutateAsync(code);
        if (data.rider) {
          setRiderAtGate({
            rider: data.rider,
            message: data.message,
            needsReason: data.status === "rider_needs_reason",
            callInEnabled: Boolean(data.call_in_enabled),
          });
          if (data.status === "rider_needs_reason") return;
        }
        setResult({
          status: data.status === "ok" ? "ok" : "denied",
          message: data.message,
          visitor: data.visitor as { name: string; host_unit?: string } | undefined,
          code,
        });
      } catch (e) {
        setResult({ status: "denied", message: (e as Error).message, code });
      } finally {
        verificationInFlight.current = false;
      }
    },
    [verifyMutation],
  );

  const onScanRejected = useCallback((raw: string) => {
    const partial = parseVisitorQrPayload(raw);
    setResult({
      status: "denied",
      message: partial
        ? `Read "${partial}" but verification failed — try again or use manual entry.`
        : "QR not recognized. Point at the visitor's gate QR or enter the 6-character code manually.",
    });
  }, []);

  const submitIncident = async () => {
    try {
      await reportIncident.mutateAsync({
        incidentType: "incident",
        title: "Security incident",
        description: incidentDesc,
        location: incidentLocation,
      });
      setIncidentOpen(false);
      setIncidentDesc("");
      toast.success("Incident reported. Estate security has been notified.");
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  const logDelivery = async () => {
    try {
      const { error } = await supabase.rpc("log_gate_entry", {
        p_who: deliveryWho,
        p_unit_label: deliveryUnit,
        p_entry_type: "delivery",
        p_direction: "in",
      });
      if (error) throw error;
      setDeliveryOpen(false);
      setDeliveryWho("");
      setDeliveryUnit("");
      if (membership) {
        qc.invalidateQueries({ queryKey: queryKeys.entries(membership.estate_id) });
      }
      toast.success("Delivery logged at gate.");
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  const triggerPanic = async () => {
    const ok = await confirm({
      title: "Send a panic alert?",
      description: "Every guard and manager on duty is alerted immediately.",
      confirmLabel: "Send panic alert",
      destructive: true,
    });
    if (!ok) return;
    try {
      await reportIncident.mutateAsync({
        incidentType: "panic",
        title: "PANIC ALERT",
        description: "Emergency panic button activated at the gate.",
        location: incidentLocation,
      });
      toast.success("PANIC alert sent. All guards and managers are notified.");
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  return (
    <AppShell
      title="Gate control"
      subtitle={estate?.name ? `${estate.name} · security checkpoint` : "Security checkpoint"}
    >
      <ActiveAlerts className="mb-4" />
      {!membership && (
        <div className="mb-4 rounded-2xl border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive">
          No active estate membership. Complete guard onboarding and join the same estate as
          residents before scanning.
        </div>
      )}

      {membership && role && role !== "guard" && role !== "manager" && (
        <div className="mb-4 rounded-2xl border border-amber-500/40 bg-amber-500/10 p-4 text-sm text-amber-200">
          Your account is a <strong className="capitalize">{role}</strong>, not security staff.
          Visitor verify may be denied — use a guard or manager account.
        </div>
      )}

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
        <div className="min-w-0 space-y-4">
          <GateScannerPanel
            estate={estate}
            pendingCodes={pendingCodes}
            verifying={verifyMutation.isPending}
            result={result}
            onScan={runVerify}
            onScanRejected={onScanRejected}
            onVerifyManual={runVerify}
            onClearResult={() => setResult(null)}
          />

          {riderAtGate && <RiderGatePanel gate={riderAtGate} onDone={clearRider} />}
          <RidersInsideCard />

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            <Button variant="outline" onClick={() => setIncidentOpen(true)}>
              <AlertTriangle className="h-4 w-4" /> Incident
            </Button>
            <Button variant="danger" onClick={triggerPanic} disabled={reportIncident.isPending}>
              <AlertTriangle className="h-4 w-4" /> Panic
            </Button>
            <Button
              variant="outline"
              className="col-span-2 sm:col-span-1"
              onClick={() => setDeliveryOpen(true)}
            >
              <Truck className="h-4 w-4" /> Delivery
            </Button>
          </div>
        </div>

        <div className="space-y-6">
          <Card>
            <div className="flex items-center justify-between">
              <h2 className="font-display text-2xl">Entry & exit log</h2>
              <Badge tone="success">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-success" /> Live
              </Badge>
            </div>
            <ul className="mt-5 max-h-[min(50vh,420px)] space-y-2 overflow-y-auto">
              {entries.length === 0 ? (
                <li className="py-8 text-center text-sm text-muted-foreground">
                  No entries yet today.
                </li>
              ) : (
                entries.map((e) => (
                  <li
                    key={e.id}
                    className="flex items-center gap-3 rounded-xl bg-background/50 p-3 hairline"
                  >
                    <div
                      className={
                        "grid h-10 w-10 place-items-center rounded-lg " +
                        (e.direction === "in"
                          ? "bg-success/15 text-success"
                          : "bg-muted text-muted-foreground")
                      }
                    >
                      {e.direction === "in" ? (
                        <LogIn className="h-4 w-4" />
                      ) : (
                        <LogOut className="h-4 w-4" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="truncate text-sm font-medium">{e.who}</div>
                      <div className="text-xs text-muted-foreground capitalize">
                        {e.entry_type} · {e.unit}
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-xs text-muted-foreground">{timeAgo(e.at)}</div>
                      {e.code && <div className="font-mono text-xs text-gold/80">{e.code}</div>}
                    </div>
                  </li>
                ))
              )}
            </ul>
          </Card>

          <Card>
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl">Incidents</h2>
              <Badge tone={openIncidents.length > 0 ? "danger" : "muted"}>
                {openIncidents.length} open
              </Badge>
            </div>
            <ul className="mt-4 max-h-48 space-y-2 overflow-y-auto">
              {incidents.length === 0 ? (
                <li className="text-sm text-muted-foreground">No incidents reported.</li>
              ) : (
                incidents.slice(0, 8).map((inc) => (
                  <li key={inc.id} className="rounded-xl bg-background/50 p-3 hairline">
                    <div className="flex items-start gap-2">
                      <ShieldAlert
                        className={
                          "mt-0.5 h-4 w-4 shrink-0 " +
                          (inc.incident_type === "panic" ? "text-destructive" : "text-gold")
                        }
                      />
                      <div className="min-w-0 flex-1">
                        <div className="text-sm font-medium">{inc.title}</div>
                        <div className="text-xs text-muted-foreground">
                          {inc.location ?? "—"} · {timeAgo(inc.created_at)}
                        </div>
                        {inc.latitude != null && inc.longitude != null && (
                          <a
                            href={openStreetMapUrl(inc.latitude, inc.longitude)}
                            target="_blank"
                            rel="noreferrer"
                            className="mt-1 inline-block text-xs text-gold hover:underline"
                          >
                            Open GPS on map
                          </a>
                        )}
                      </div>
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
                    {inc.status === "open" && (
                      <Button
                        variant="outline"
                        className="mt-2 w-full text-xs"
                        onClick={() => acknowledgeIncident.mutate(inc.id)}
                        disabled={acknowledgeIncident.isPending}
                      >
                        Acknowledge
                      </Button>
                    )}
                  </li>
                ))
              )}
            </ul>
          </Card>
        </div>
      </div>

      {deliveryOpen && (
        <Modal
          open
          onOpenChange={(next) => {
            if (!next) setDeliveryOpen(false);
          }}
          title="Log delivery entry"
        >
          <div className="mt-4 grid gap-4">
            <div>
              <Label>Rider / company name</Label>
              <Input
                value={deliveryWho}
                onChange={(e) => setDeliveryWho(e.target.value)}
                placeholder="e.g. MarketGo Rider #284"
              />
            </div>
            <div>
              <Label>Delivering to unit</Label>
              <Input
                value={deliveryUnit}
                onChange={(e) => setDeliveryUnit(e.target.value)}
                placeholder="e.g. Unit 7A"
              />
            </div>
          </div>
          <div className="mt-5 flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setDeliveryOpen(false)}>
              Cancel
            </Button>
            <Button onClick={logDelivery} disabled={!deliveryWho.trim() || !deliveryUnit.trim()}>
              Log entry
            </Button>
          </div>
        </Modal>
      )}

      {incidentOpen && (
        <Modal
          open
          onOpenChange={(next) => {
            if (!next) setIncidentOpen(false);
          }}
          title="Report incident"
        >
          <p className="mt-1 text-sm text-muted-foreground">
            Describe what happened. Guards and managers will see this immediately.
          </p>
          <div className="mt-5 grid gap-4">
            <div>
              <Label>Location</Label>
              <Input
                value={incidentLocation}
                onChange={(e) => setIncidentLocation(e.target.value)}
                placeholder="Gate 1"
              />
            </div>
            <div>
              <Label>Description</Label>
              <textarea
                value={incidentDesc}
                onChange={(e) => setIncidentDesc(e.target.value)}
                rows={4}
                placeholder="e.g. Unknown vehicle at main gate…"
                className="w-full rounded-xl border border-border bg-background/60 px-4 py-2.5 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30"
              />
            </div>
          </div>
          <div className="mt-5 flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setIncidentOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={submitIncident}
              disabled={!incidentDesc.trim() || reportIncident.isPending}
            >
              Submit report
            </Button>
          </div>
        </Modal>
      )}
    </AppShell>
  );
}
