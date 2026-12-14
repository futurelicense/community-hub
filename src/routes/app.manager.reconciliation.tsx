import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { AppShell, Card, Badge, Button, Input, Label } from "@/components/AppShell";
import { formatNaira, timeAgo } from "@/lib/format";
import { ArrowLeft, CheckCircle2 } from "lucide-react";
import { requireRole } from "@/lib/guards";
import {
  useLevyPaymentsForReconciliation,
  useReconcileLevyPayment,
  type LevyReconciliationStatus,
} from "@/hooks/useLevyReconciliation";

export const Route = createFileRoute("/app/manager/reconciliation")({
  beforeLoad: () => requireRole("manager"),
  component: LevyReconciliationPage,
});

const STATUS_OPTIONS: { value: LevyReconciliationStatus; label: string }[] = [
  { value: "matched", label: "Matched" },
  { value: "disputed", label: "Disputed" },
  { value: "written_off", label: "Written off" },
];

function LevyReconciliationPage() {
  const { data: payments = [], isLoading } = useLevyPaymentsForReconciliation();
  const reconcile = useReconcileLevyPayment();
  const [noteById, setNoteById] = useState<Record<string, string>>({});

  const unmatched = payments.filter((p) => p.reconciliation_status === "unmatched");

  const reconcilePayment = async (paymentId: string, status: LevyReconciliationStatus) => {
    await reconcile.mutateAsync({ paymentId, status, note: noteById[paymentId] ?? "" });
  };

  return (
    <AppShell
      title="Levy reconciliation"
      subtitle="Match wallet payments to estate records"
      actions={
        <Link to="/app/manager">
          <Button variant="outline" aria-label="Back to overview">
            <ArrowLeft className="h-4 w-4" /> <span className="hidden sm:inline">Overview</span>
          </Button>
        </Link>
      }
    >
      <Card className="mb-6 !p-5">
        <div className="flex flex-wrap items-center gap-4">
          <div>
            <div className="text-xs uppercase tracking-wider text-muted-foreground">Unmatched</div>
            <div className="font-display text-3xl text-gold">{unmatched.length}</div>
          </div>
          <div>
            <div className="text-xs uppercase tracking-wider text-muted-foreground">
              Total payments
            </div>
            <div className="font-display text-3xl">{payments.length}</div>
          </div>
        </div>
      </Card>

      {isLoading ? (
        <Card className="!p-8 text-center text-sm text-muted-foreground">Loading payments…</Card>
      ) : payments.length === 0 ? (
        <Card className="!p-8 text-center text-sm text-muted-foreground">
          No levy payments yet.
        </Card>
      ) : (
        <div className="space-y-3">
          {payments.map((p) => (
            <Card key={p.id} className="!p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="font-medium">{p.levy?.name ?? "Levy"}</div>
                  <div className="text-sm text-muted-foreground">
                    {p.member?.full_name ?? "Resident"} · Unit {p.member?.unit_label ?? "—"}
                  </div>
                  <div className="mt-1 text-xs text-muted-foreground">{timeAgo(p.paid_at)}</div>
                </div>
                <div className="text-right">
                  <div className="font-display text-xl">
                    {formatNaira(Number(p.levy?.amount ?? 0))}
                  </div>
                  <Badge
                    tone={
                      p.reconciliation_status === "matched"
                        ? "success"
                        : p.reconciliation_status === "unmatched"
                          ? "gold"
                          : "muted"
                    }
                  >
                    {p.reconciliation_status.replace("_", " ")}
                  </Badge>
                </div>
              </div>

              {p.reconciliation_status === "unmatched" && (
                <div className="mt-4 grid gap-3 border-t border-border pt-4 sm:grid-cols-[1fr_auto]">
                  <div>
                    <Label hint="Optional">Reconciliation note</Label>
                    <Input
                      value={noteById[p.id] ?? ""}
                      onChange={(e) => setNoteById((prev) => ({ ...prev, [p.id]: e.target.value }))}
                      placeholder="Bank reference, receipt ID…"
                    />
                  </div>
                  <div className="flex flex-wrap gap-2 sm:items-end">
                    {STATUS_OPTIONS.map((opt) => (
                      <Button
                        key={opt.value}
                        variant="outline"
                        className="text-xs"
                        disabled={reconcile.isPending}
                        onClick={() => reconcilePayment(p.id, opt.value)}
                      >
                        <CheckCircle2 className="h-3 w-3" /> {opt.label}
                      </Button>
                    ))}
                  </div>
                </div>
              )}

              {p.reconciliation_note && p.reconciliation_status !== "unmatched" && (
                <p className="mt-3 text-xs text-muted-foreground">Note: {p.reconciliation_note}</p>
              )}
            </Card>
          ))}
        </div>
      )}
    </AppShell>
  );
}
