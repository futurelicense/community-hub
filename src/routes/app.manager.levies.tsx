import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { ArrowLeft, Pencil, Receipt, Trash2 } from "lucide-react";
import { AppShell, Button, Card, Input, Label, Select } from "@/components/AppShell";
import { Modal } from "@/components/Modal";
import { EmptyState, LoadingRows } from "@/components/states";
import { requireRole } from "@/lib/guards";
import { formatNaira } from "@/lib/format";
import { useConfirm } from "@/hooks/useConfirm";
import {
  useDeleteLevy,
  useManagedLevies,
  useSaveLevy,
  type ManagedLevy,
} from "@/hooks/useEstateSetup";

export const Route = createFileRoute("/app/manager/levies")({
  beforeLoad: () => requireRole("manager"),
  component: ManagerLeviesPage,
});

const PERIODS = ["Monthly", "Quarterly", "Annually", "One-off"];

type Draft = {
  id?: string;
  name: string;
  amount: string;
  period: string;
  dueAt: string;
  graceDays: string;
};

const emptyDraft: Draft = { name: "", amount: "", period: "Monthly", dueAt: "", graceDays: "7" };

function ManagerLeviesPage() {
  const confirm = useConfirm();
  const { data: levies = [], isLoading, error } = useManagedLevies();
  const saveLevy = useSaveLevy();
  const deleteLevy = useDeleteLevy();
  const [draft, setDraft] = useState<Draft | null>(null);

  const edit = (l: ManagedLevy) =>
    setDraft({
      id: l.id,
      name: l.name,
      amount: String(l.amount),
      period: l.period ?? "Monthly",
      dueAt: l.due_at ? l.due_at.slice(0, 10) : "",
      graceDays: String(l.grace_days ?? 7),
    });

  const save = () => {
    if (!draft) return;
    const amount = Number(draft.amount);
    if (!draft.name.trim()) return toast.error("Give the levy a name.");
    if (!(amount > 0)) return toast.error("Enter an amount above zero.");
    saveLevy
      .mutateAsync({
        id: draft.id,
        name: draft.name,
        amount,
        period: draft.period,
        dueAt: draft.dueAt ? new Date(`${draft.dueAt}T23:59:00`).toISOString() : null,
        graceDays: Math.max(0, Math.round(Number(draft.graceDays) || 0)),
      })
      .then(() => {
        toast.success(draft.id ? "Levy updated." : "Levy added. Residents can pay it now.");
        setDraft(null);
      })
      .catch((e: Error) => toast.error(e.message));
  };

  return (
    <AppShell
      title="Levies"
      subtitle="What residents owe, when it's due, and how much has come in"
      actions={
        <Link to="/app/manager">
          <Button variant="outline" aria-label="Back to overview">
            <ArrowLeft className="h-4 w-4" /> <span className="hidden sm:inline">Overview</span>
          </Button>
        </Link>
      }
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-xl text-sm text-muted-foreground">
          Residents pay levies from their wallet. After the due date plus the grace period, unpaid
          residents can only use their wallet until they pay.
        </p>
        <Button onClick={() => setDraft({ ...emptyDraft })}>
          <Receipt className="h-4 w-4" /> New levy
        </Button>
      </div>

      {error && <p className="mb-4 text-sm text-destructive">{(error as Error).message}</p>}
      {isLoading && <LoadingRows rows={3} />}
      {!isLoading && levies.length === 0 && (
        <Card>
          <EmptyState
            icon={Receipt}
            title="No levies yet"
            description="Add your service charge, security levy and other dues so residents can pay them in the app."
            action={<Button onClick={() => setDraft({ ...emptyDraft })}>Add the first levy</Button>}
          />
        </Card>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        {levies.map((l) => (
          <Card key={l.id}>
            <div className="flex items-start gap-3">
              <div className="min-w-0 flex-1">
                <h2 className="font-display text-xl">{l.name}</h2>
                <p className="text-sm text-muted-foreground">
                  {formatNaira(l.amount)} · {l.period ?? "One-off"}
                  {l.due_at
                    ? ` · due ${new Date(l.due_at).toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric" })}`
                    : ""}
                  {` · ${l.grace_days} days' grace`}
                </p>
              </div>
              <button
                type="button"
                aria-label={`Edit ${l.name}`}
                className="rounded-lg p-2 text-muted-foreground hover:text-foreground"
                onClick={() => edit(l)}
              >
                <Pencil className="h-4 w-4" />
              </button>
              {l.payment_count === 0 && (
                <button
                  type="button"
                  aria-label={`Delete ${l.name}`}
                  className="rounded-lg p-2 text-muted-foreground hover:text-destructive"
                  onClick={async () => {
                    const ok = await confirm({
                      title: `Delete ${l.name}?`,
                      description: "Nobody has paid it yet, so no records are lost.",
                      confirmLabel: "Delete levy",
                      destructive: true,
                    });
                    if (!ok) return;
                    deleteLevy
                      .mutateAsync(l.id)
                      .then(() => toast.success("Levy deleted."))
                      .catch((e: Error) => toast.error(e.message));
                  }}
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
            </div>
            <div className="mt-4 text-sm">
              <span className="font-display text-2xl">{formatNaira(l.collected)}</span>{" "}
              <span className="text-muted-foreground">
                collected from {l.payment_count} payment{l.payment_count === 1 ? "" : "s"}
              </span>
            </div>
          </Card>
        ))}
      </div>

      {levies.length > 0 && (
        <p className="mt-4 text-sm text-muted-foreground">
          Match bank transfers and cash payments on{" "}
          <Link to="/app/manager/reconciliation" className="text-gold hover:underline">
            Reconciliation
          </Link>
          .
        </p>
      )}

      <Modal
        open={Boolean(draft)}
        onOpenChange={(open) => !open && setDraft(null)}
        title={draft?.id ? "Edit levy" : "New levy"}
        footer={
          <>
            <Button variant="ghost" onClick={() => setDraft(null)}>
              Cancel
            </Button>
            <Button onClick={save} disabled={saveLevy.isPending}>
              {saveLevy.isPending ? "Saving…" : "Save levy"}
            </Button>
          </>
        }
      >
        {draft && (
          <div className="grid gap-4">
            <div>
              <Label>Name</Label>
              <Input
                value={draft.name}
                onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                placeholder="e.g. Monthly service charge"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Amount (₦)</Label>
                <Input
                  type="number"
                  min={1}
                  inputMode="numeric"
                  value={draft.amount}
                  onChange={(e) => setDraft({ ...draft, amount: e.target.value })}
                />
              </div>
              <div>
                <Label>How often</Label>
                <Select
                  value={draft.period}
                  onChange={(e) => setDraft({ ...draft, period: e.target.value })}
                >
                  {PERIODS.map((p) => (
                    <option key={p}>{p}</option>
                  ))}
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label hint="Optional">Due date</Label>
                <Input
                  type="date"
                  value={draft.dueAt}
                  onChange={(e) => setDraft({ ...draft, dueAt: e.target.value })}
                />
              </div>
              <div>
                <Label>Grace days</Label>
                <Input
                  type="number"
                  min={0}
                  value={draft.graceDays}
                  onChange={(e) => setDraft({ ...draft, graceDays: e.target.value })}
                />
              </div>
            </div>
          </div>
        )}
      </Modal>
    </AppShell>
  );
}
