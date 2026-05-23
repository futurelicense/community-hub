import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useState } from "react";
import { AppShell, Card, Button, Input, Label, Badge } from "@/components/AppShell";
import { QrScanner } from "@/components/QrScanner";
import { timeAgo } from "@/lib/format";
import { ScanLine, Check, X, AlertTriangle, LogIn, LogOut, ShieldAlert } from "lucide-react";
import { requireRole } from "@/lib/guards";
import { useVerifyVisitor } from "@/hooks/useVisitors";
import { useEntries } from "@/hooks/useEntries";
import { useVisitors } from "@/hooks/useVisitors";
import { useAcknowledgeIncident, useIncidents, useReportIncident } from "@/hooks/useIncidents";
import { supabase } from "@/lib/supabase/client";
import { useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query-keys";
import { useAuth } from "@/contexts/AuthContext";
import { parseVisitorQrPayload } from "@/lib/visitor-qr";
import { Truck } from "lucide-react";

export const Route = createFileRoute("/app/security/")({
  beforeLoad: () => requireRole("guard", "manager"),
  component: Security,
});

function Security() {
  const { data: entries = [] } = useEntries();
  const { data: visitors = [] } = useVisitors();
  const { data: incidents = [] } = useIncidents();
  const verifyMutation = useVerifyVisitor();
  const reportIncident = useReportIncident();
  const acknowledgeIncident = useAcknowledgeIncident();
  const [scanCode, setScanCode] = useState("");
  const [result, setResult] = useState<{
    status: "ok" | "denied";
    message: string;
    visitor?: { name: string; host_unit?: string };
  } | null>(null);
  const [incidentOpen, setIncidentOpen] = useState(false);
  const [incidentDesc, setIncidentDesc] = useState("");
  const [incidentLocation, setIncidentLocation] = useState("Gate 1");
  const [actionMsg, setActionMsg] = useState<string | null>(null);
  const [deliveryOpen, setDeliveryOpen] = useState(false);
  const [deliveryWho, setDeliveryWho] = useState("");
  const [deliveryUnit, setDeliveryUnit] = useState("");
  const { membership, estate } = useAuth();
  const qc = useQueryClient();

  const openIncidents = incidents.filter((i) => i.status === "open");
  const [cameraOn, setCameraOn] = useState(true);
  const [scanPaused, setScanPaused] = useState(false);

  const runVerify = useCallback(
    async (rawCode: string) => {
      const code = parseVisitorQrPayload(rawCode);
      if (!code) {
        setResult({
          status: "denied",
          message: "Could not read a 6-character code. Enter it manually or rescan the QR.",
        });
        return;
      }
      setScanCode(code);
      try {
        const data = await verifyMutation.mutateAsync(code);
        setResult({
          status: data.status === "ok" ? "ok" : "denied",
          message: data.message,
          visitor: data.visitor as { name: string; host_unit?: string } | undefined,
        });
        if (data.status === "ok") {
          setScanCode("");
          setScanPaused(true);
          setTimeout(() => setScanPaused(false), 2500);
        }
      } catch (e) {
        setResult({ status: "denied", message: (e as Error).message });
      }
    },
    [verifyMutation],
  );

  const verify = () => runVerify(scanCode);

  const onQrScanned = useCallback(
    (code: string) => {
      void runVerify(code);
    },
    [runVerify],
  );

  const onScanRejected = useCallback((raw: string) => {
    setResult({
      status: "denied",
      message: `QR read "${raw.slice(0, 40)}${raw.length > 40 ? "…" : ""}" but no valid 6-character gate code found. Enter the code manually.`,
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
      setActionMsg("Incident reported. Estate security has been notified.");
      setTimeout(() => setActionMsg(null), 4000);
    } catch (e) {
      setActionMsg((e as Error).message);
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
      setActionMsg("Delivery logged at gate.");
      setTimeout(() => setActionMsg(null), 3000);
    } catch (e) {
      setActionMsg((e as Error).message);
    }
  };

  const triggerPanic = async () => {
    if (!confirm("Send PANIC alert to estate security and management?")) return;
    try {
      await reportIncident.mutateAsync({
        incidentType: "panic",
        title: "PANIC ALERT",
        description: "Emergency panic button activated at the gate.",
        location: incidentLocation,
      });
      setActionMsg("PANIC alert sent. All guards and managers are notified.");
      setTimeout(() => setActionMsg(null), 5000);
    } catch (e) {
      setActionMsg((e as Error).message);
    }
  };

  return (
    <AppShell
      title="Security dashboard"
      subtitle={
        estate?.name
          ? `Scanning for ${estate.name} · codes from other estates will not verify`
          : "Scan visitor codes and log gate activity."
      }
    >
      {estate && (
        <div className="mb-4 rounded-2xl bg-card/60 p-3 text-sm hairline">
          <span className="text-muted-foreground">Active estate:</span>{" "}
          <span className="font-medium">{estate.name}</span>
          <span className="text-muted-foreground"> · slug </span>
          <span className="font-mono text-gold">{estate.slug}</span>
        </div>
      )}
      {actionMsg && (
        <div className="mb-4 rounded-2xl bg-primary/10 p-4 text-sm hairline border-primary/30">{actionMsg}</div>
      )}

      <div className="grid gap-6 lg:grid-cols-[1fr_1.2fr]">
        <Card>
          <div className="flex items-center gap-2">
            <ScanLine className="h-5 w-5 text-gold" />
            <h2 className="font-display text-2xl">Scanner</h2>
          </div>

          <div className="mt-5">
            {cameraOn ? (
              <QrScanner
                onCode={onQrScanned}
                onScanRejected={onScanRejected}
                paused={scanPaused}
                className="aspect-square min-h-[300px]"
              />
            ) : (
              <div className="grid aspect-square place-items-center rounded-2xl border border-dashed border-border bg-background/50 text-sm text-muted-foreground">
                Camera off · use manual code entry below
              </div>
            )}
            <div className="mt-2 flex justify-end">
              <button
                type="button"
                onClick={() => setCameraOn((v) => !v)}
                className="text-xs text-gold hover:underline"
              >
                {cameraOn ? "Turn camera off" : "Turn camera on"}
              </button>
            </div>
          </div>

          <div className="mt-5">
            <div className="text-xs uppercase tracking-wider text-muted-foreground">Enter code manually</div>
            <div className="mt-2 flex gap-2">
              <Input
                placeholder="6-character code"
                value={scanCode}
                onChange={(e) => setScanCode(e.target.value.toUpperCase())}
                className="font-mono tracking-[0.3em] uppercase"
                onKeyDown={(e) => e.key === "Enter" && verify()}
              />
              <Button onClick={verify} disabled={verifyMutation.isPending}>
                {verifyMutation.isPending ? "…" : "Verify"}
              </Button>
            </div>
          </div>

          {result && (
            <div
              className={
                "mt-5 rounded-2xl p-4 hairline " +
                (result.status === "ok" ? "bg-success/10 border-success/30" : "bg-destructive/10 border-destructive/30")
              }
            >
              <div className="flex items-start gap-3">
                <div
                  className={
                    "grid h-9 w-9 place-items-center rounded-lg " +
                    (result.status === "ok" ? "bg-success/20 text-success" : "bg-destructive/20 text-destructive")
                  }
                >
                  {result.status === "ok" ? <Check className="h-4 w-4" /> : <X className="h-4 w-4" />}
                </div>
                <div className="flex-1">
                  <div className="text-sm font-medium">{result.message}</div>
                  {result.visitor && (
                    <div className="mt-1 text-xs text-muted-foreground">
                      {result.visitor.name} · Host {result.visitor.host_unit ?? "—"}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          <div className="mt-5 grid grid-cols-2 gap-2">
            <Button variant="outline" onClick={() => setIncidentOpen(true)}>
              <AlertTriangle className="h-4 w-4" /> Report incident
            </Button>
            <Button variant="danger" onClick={triggerPanic} disabled={reportIncident.isPending}>
              <AlertTriangle className="h-4 w-4" /> Panic alert
            </Button>
            <Button variant="outline" className="col-span-2" onClick={() => setDeliveryOpen(true)}>
              <Truck className="h-4 w-4" /> Log delivery / rider entry
            </Button>
          </div>
        </Card>

        <div className="space-y-6">
          <Card>
            <div className="flex items-center justify-between">
              <h2 className="font-display text-2xl">Entry & exit log</h2>
              <Badge tone="success">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-success" /> Live
              </Badge>
            </div>
            <ul className="mt-5 max-h-80 space-y-2 overflow-y-auto">
              {entries.map((e) => (
                <li key={e.id} className="flex items-center gap-3 rounded-xl bg-background/50 p-3 hairline">
                  <div
                    className={
                      "grid h-10 w-10 place-items-center rounded-lg " +
                      (e.direction === "in" ? "bg-success/15 text-success" : "bg-muted text-muted-foreground")
                    }
                  >
                    {e.direction === "in" ? <LogIn className="h-4 w-4" /> : <LogOut className="h-4 w-4" />}
                  </div>
                  <div className="flex-1">
                    <div className="text-sm">{e.who}</div>
                    <div className="text-xs text-muted-foreground capitalize">
                      {e.entry_type} · {e.unit}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-xs text-muted-foreground">{timeAgo(e.at)}</div>
                    {e.code && <div className="font-mono text-xs text-gold/80">{e.code}</div>}
                  </div>
                </li>
              ))}
            </ul>
          </Card>

          <Card>
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl">Incidents</h2>
              <Badge tone={openIncidents.length > 0 ? "danger" : "muted"}>{openIncidents.length} open</Badge>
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
                          "mt-0.5 h-4 w-4 shrink-0 " + (inc.incident_type === "panic" ? "text-destructive" : "text-gold")
                        }
                      />
                      <div className="min-w-0 flex-1">
                        <div className="text-sm font-medium">{inc.title}</div>
                        <div className="text-xs text-muted-foreground">
                          {inc.location ?? "—"} · {timeAgo(inc.created_at)}
                        </div>
                      </div>
                      <Badge tone={inc.status === "open" ? "danger" : inc.status === "acknowledged" ? "gold" : "success"}>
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

      {visitors.length > 0 && (
        <Card className="mt-6">
          <div className="text-xs uppercase tracking-wider text-muted-foreground">Quick test · click a code to verify</div>
          <div className="mt-3 flex flex-wrap gap-2">
            {visitors
              .filter((v) => v.status !== "exited")
              .map((v) => (
                <button
                  key={v.id}
                  onClick={() => setScanCode(v.code)}
                  className="rounded-full bg-background/60 px-3 py-1.5 font-mono text-xs tracking-[0.3em] text-gold hairline hover:bg-card"
                >
                  {v.code}
                </button>
              ))}
          </div>
        </Card>
      )}

      {deliveryOpen && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-background/70 backdrop-blur-sm p-4" onClick={() => setDeliveryOpen(false)}>
          <Card className="w-full max-w-md">
            <div onClick={(e) => e.stopPropagation()}>
              <h3 className="font-display text-2xl">Log delivery entry</h3>
              <div className="mt-4 grid gap-4">
                <div>
                  <Label>Rider / company name</Label>
                  <Input value={deliveryWho} onChange={(e) => setDeliveryWho(e.target.value)} placeholder="e.g. MarketGo Rider #284" />
                </div>
                <div>
                  <Label>Delivering to unit</Label>
                  <Input value={deliveryUnit} onChange={(e) => setDeliveryUnit(e.target.value)} placeholder="e.g. Unit 7A" />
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
            </div>
          </Card>
        </div>
      )}

      {incidentOpen && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-background/70 backdrop-blur-sm p-4" onClick={() => setIncidentOpen(false)}>
          <Card className="w-full max-w-md" >
            <div onClick={(e) => e.stopPropagation()}>
              <h3 className="font-display text-2xl">Report incident</h3>
              <p className="mt-1 text-sm text-muted-foreground">Describe what happened. Guards and managers will see this immediately.</p>
              <div className="mt-5 grid gap-4">
                <div>
                  <Label>Location</Label>
                  <Input value={incidentLocation} onChange={(e) => setIncidentLocation(e.target.value)} placeholder="Gate 1" />
                </div>
                <div>
                  <Label>Description</Label>
                  <textarea
                    value={incidentDesc}
                    onChange={(e) => setIncidentDesc(e.target.value)}
                    rows={4}
                    placeholder="e.g. Unknown vehicle at main gate, resident assistance needed…"
                    className="w-full rounded-xl border border-border bg-background/60 px-4 py-2.5 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30"
                  />
                </div>
              </div>
              <div className="mt-5 flex justify-end gap-2">
                <Button variant="ghost" onClick={() => setIncidentOpen(false)}>
                  Cancel
                </Button>
                <Button onClick={submitIncident} disabled={!incidentDesc.trim() || reportIncident.isPending}>
                  Submit report
                </Button>
              </div>
            </div>
          </Card>
        </div>
      )}
    </AppShell>
  );
}
