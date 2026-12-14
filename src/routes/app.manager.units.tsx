import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { ArrowLeft, Building2, Trash2 } from "lucide-react";
import { AppShell, Badge, Button, Card, Input, Label, Textarea } from "@/components/AppShell";
import { EmptyState, LoadingRows } from "@/components/states";
import { requireRole } from "@/lib/guards";
import { useConfirm } from "@/hooks/useConfirm";
import { useAddUnits, useDeleteUnit, useManagerUnits } from "@/hooks/useEstateSetup";

export const Route = createFileRoute("/app/manager/units")({
  beforeLoad: () => requireRole("manager"),
  component: ManagerUnitsPage,
});

/** "1-12" → ["1", …, "12"]; also accepts a prefix such as "A" → ["A1", …]. */
function rangeLabels(prefix: string, from: number, to: number) {
  if (!Number.isInteger(from) || !Number.isInteger(to) || from < 0 || to < from) return [];
  if (to - from > 1999) return [];
  return Array.from({ length: to - from + 1 }, (_, i) => `${prefix}${from + i}`);
}

function ManagerUnitsPage() {
  const confirm = useConfirm();
  const { data: units = [], isLoading, error } = useManagerUnits();
  const addUnits = useAddUnits();
  const deleteUnit = useDeleteUnit();

  const [mode, setMode] = useState<"range" | "list">("range");
  const [block, setBlock] = useState("");
  const [prefix, setPrefix] = useState("");
  const [from, setFrom] = useState("1");
  const [to, setTo] = useState("12");
  const [list, setList] = useState("");

  const labels =
    mode === "range"
      ? rangeLabels(prefix.trim(), Number(from), Number(to))
      : list
          .split(/[\n,]/)
          .map((l) => l.trim())
          .filter(Boolean);

  const groups = useMemo(() => {
    const map = new Map<string, typeof units>();
    for (const u of units) {
      const key = u.block ?? "Other units";
      map.set(key, [...(map.get(key) ?? []), u]);
    }
    return [...map.entries()];
  }, [units]);
  const occupied = units.filter((u) => u.residents.length > 0).length;

  const add = () =>
    addUnits
      .mutateAsync({ labels, block })
      .then((r) => {
        toast.success(
          `Added ${r.added} unit${r.added === 1 ? "" : "s"}` +
            (r.skipped ? `; ${r.skipped} already existed or were blank.` : "."),
        );
        setList("");
      })
      .catch((e: Error) => toast.error(e.message));

  return (
    <AppShell
      title="Units"
      subtitle="The estate's flats and houses. Residents pick from this list when they join."
      actions={
        <Link to="/app/manager">
          <Button variant="outline" aria-label="Back to overview">
            <ArrowLeft className="h-4 w-4" /> <span className="hidden sm:inline">Overview</span>
          </Button>
        </Link>
      }
    >
      <div className="grid gap-6 lg:grid-cols-[22rem_1fr]">
        <Card className="self-start">
          <h2 className="font-display text-xl">Add units</h2>
          <div className="mt-4 grid gap-4">
            <div>
              <Label hint="Optional">Block or street</Label>
              <Input
                value={block}
                onChange={(e) => setBlock(e.target.value)}
                placeholder="e.g. Block A, Palm Close"
              />
            </div>
            <div className="flex rounded-xl bg-background/60 p-1 hairline" role="tablist">
              {(
                [
                  ["range", "Number range"],
                  ["list", "Paste a list"],
                ] as const
              ).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  role="tab"
                  aria-selected={mode === value}
                  onClick={() => setMode(value)}
                  className={
                    "flex-1 rounded-lg px-3 py-2 text-sm transition " +
                    (mode === value
                      ? "bg-gold-gradient text-primary-foreground"
                      : "text-muted-foreground")
                  }
                >
                  {label}
                </button>
              ))}
            </div>
            {mode === "range" ? (
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <Label hint="Optional">Prefix</Label>
                  <Input
                    value={prefix}
                    onChange={(e) => setPrefix(e.target.value)}
                    placeholder="A"
                  />
                </div>
                <div>
                  <Label>From</Label>
                  <Input
                    type="number"
                    min={0}
                    value={from}
                    onChange={(e) => setFrom(e.target.value)}
                  />
                </div>
                <div>
                  <Label>To</Label>
                  <Input type="number" min={0} value={to} onChange={(e) => setTo(e.target.value)} />
                </div>
              </div>
            ) : (
              <div>
                <Label hint="One per line or comma-separated">Unit labels</Label>
                <Textarea
                  rows={5}
                  value={list}
                  onChange={(e) => setList(e.target.value)}
                  placeholder={"14B\n15A\nPenthouse 1"}
                />
              </div>
            )}
            <p className="text-xs text-muted-foreground">
              {labels.length > 0
                ? `Will add ${labels.length}: ${labels.slice(0, 4).join(", ")}${labels.length > 4 ? ", …" : ""}`
                : "Nothing to add yet."}
            </p>
            <Button onClick={add} disabled={labels.length === 0 || addUnits.isPending}>
              {addUnits.isPending
                ? "Adding…"
                : `Add ${labels.length || ""} unit${labels.length === 1 ? "" : "s"}`}
            </Button>
          </div>
        </Card>

        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            <Badge tone="muted">{units.length} units</Badge>
            <Badge tone="success">{occupied} occupied</Badge>
            <Badge tone="muted">{units.length - occupied} empty</Badge>
          </div>
          {error && <p className="text-sm text-destructive">{(error as Error).message}</p>}
          {isLoading && <LoadingRows rows={4} />}
          {!isLoading && units.length === 0 && (
            <Card>
              <EmptyState
                icon={Building2}
                title="No units yet"
                description="Add your blocks and units so residents choose their home from a list, and you can see who lives where."
              />
            </Card>
          )}
          {groups.map(([name, rows]) => (
            <Card key={name}>
              <h3 className="font-display text-lg">
                {name} <span className="text-sm text-muted-foreground">· {rows.length}</span>
              </h3>
              <ul className="mt-3 grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
                {rows.map((u) => (
                  <li
                    key={u.id}
                    className="flex items-center gap-2 rounded-xl bg-background/50 px-3 py-2 hairline"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="font-medium">{u.label}</div>
                      <div className="truncate text-xs text-muted-foreground">
                        {u.residents.length ? u.residents.join(", ") : "Empty"}
                      </div>
                    </div>
                    {u.residents.length === 0 && (
                      <button
                        type="button"
                        aria-label={`Remove unit ${u.label}`}
                        className="rounded-lg p-1.5 text-muted-foreground hover:text-destructive"
                        onClick={async () => {
                          const ok = await confirm({
                            title: `Remove unit ${u.label}?`,
                            description: "It will no longer be offered to residents.",
                            confirmLabel: "Remove",
                            destructive: true,
                          });
                          if (!ok) return;
                          deleteUnit
                            .mutateAsync(u.id)
                            .then(() => toast.success(`Removed ${u.label}.`))
                            .catch((e: Error) => toast.error(e.message));
                        }}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            </Card>
          ))}
        </div>
      </div>
    </AppShell>
  );
}
