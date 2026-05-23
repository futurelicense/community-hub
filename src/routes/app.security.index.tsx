import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { AppShell, Card, Button, Input, Badge } from "@/components/AppShell";
import { useStore, timeAgo } from "@/lib/store";
import { ScanLine, Check, X, AlertTriangle, LogIn, LogOut } from "lucide-react";

export const Route = createFileRoute("/app/security/")({
  component: Security,
});

function Security() {
  const { store, update } = useStore();
  const [scanCode, setScanCode] = useState("");
  const [result, setResult] = useState<{ status: "ok" | "denied"; visitor?: typeof store.visitors[number]; message: string } | null>(null);

  const verify = () => {
    const code = scanCode.trim().toUpperCase();
    if (!code) return;
    const visitor = store.visitors.find((v) => v.code === code);
    if (!visitor) {
      setResult({ status: "denied", message: "Invalid or unknown code." });
      return;
    }
    if (visitor.status === "exited") {
      setResult({ status: "denied", visitor, message: "Code already used (visitor exited)." });
      return;
    }

    const direction: "in" | "out" = visitor.status === "pending" ? "in" : "out";
    const nextStatus = direction === "in" ? "arrived" : "exited";

    update((s) => ({
      ...s,
      visitors: s.visitors.map((v) => (v.id === visitor.id ? { ...v, status: nextStatus } : v)),
      entries: [
        {
          id: crypto.randomUUID(),
          who: visitor.name,
          type: "visitor",
          unit: visitor.hostUnit,
          at: Date.now(),
          direction,
          code: visitor.code,
        },
        ...s.entries,
      ],
    }));

    setResult({
      status: "ok",
      visitor: { ...visitor, status: nextStatus },
      message: direction === "in" ? "Entry approved." : "Exit logged.",
    });
    setScanCode("");
  };

  return (
    <AppShell title="Security dashboard" subtitle="Scan visitor codes and log gate activity.">
      <div className="grid gap-6 lg:grid-cols-[1fr_1.2fr]">
        <Card>
          <div className="flex items-center gap-2">
            <ScanLine className="h-5 w-5 text-gold" />
            <h2 className="font-display text-2xl">Scanner</h2>
          </div>

          {/* Camera viewport mock */}
          <div className="relative mt-5 aspect-square overflow-hidden rounded-2xl border border-border bg-gradient-to-br from-background to-card">
            <div className="absolute inset-0 dot-grid opacity-30" />
            <div className="absolute inset-8 rounded-2xl border-2 border-dashed border-primary/40" />
            <div className="absolute left-8 right-8 top-1/2 h-0.5 -translate-y-1/2 bg-gradient-to-r from-transparent via-gold to-transparent animate-pulse" />
            <div className="absolute inset-0 grid place-items-center">
              <div className="rounded-full bg-background/80 px-4 py-1.5 text-xs text-muted-foreground hairline">
                Align QR within frame
              </div>
            </div>
          </div>

          <div className="mt-5">
            <div className="text-xs uppercase tracking-wider text-muted-foreground">Or enter code manually</div>
            <div className="mt-2 flex gap-2">
              <Input
                placeholder="6-character code"
                value={scanCode}
                onChange={(e) => setScanCode(e.target.value.toUpperCase())}
                className="font-mono tracking-[0.3em] uppercase"
                onKeyDown={(e) => e.key === "Enter" && verify()}
              />
              <Button onClick={verify}>Verify</Button>
            </div>
          </div>

          {result && (
            <div
              className={
                "mt-5 rounded-2xl p-4 hairline " +
                (result.status === "ok"
                  ? "bg-success/10 border-success/30"
                  : "bg-destructive/10 border-destructive/30")
              }
            >
              <div className="flex items-start gap-3">
                <div className={"grid h-9 w-9 place-items-center rounded-lg " + (result.status === "ok" ? "bg-success/20 text-success" : "bg-destructive/20 text-destructive")}>
                  {result.status === "ok" ? <Check className="h-4 w-4" /> : <X className="h-4 w-4" />}
                </div>
                <div className="flex-1">
                  <div className="text-sm font-medium">{result.message}</div>
                  {result.visitor && (
                    <div className="mt-1 text-xs text-muted-foreground">
                      {result.visitor.name} · Host {result.visitor.hostUnit}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          <div className="mt-5 grid grid-cols-2 gap-2">
            <Button variant="outline">
              <AlertTriangle className="h-4 w-4" /> Report incident
            </Button>
            <Button variant="danger">
              <AlertTriangle className="h-4 w-4" /> Panic alert
            </Button>
          </div>
        </Card>

        {/* Entry log */}
        <Card>
          <div className="flex items-center justify-between">
            <h2 className="font-display text-2xl">Entry & exit log</h2>
            <Badge tone="success">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-success" /> Live
            </Badge>
          </div>
          <ul className="mt-5 space-y-2">
            {store.entries.map((e) => (
              <li key={e.id} className="flex items-center gap-3 rounded-xl bg-background/50 p-3 hairline">
                <div className={"grid h-10 w-10 place-items-center rounded-lg " + (e.direction === "in" ? "bg-success/15 text-success" : "bg-muted text-muted-foreground")}>
                  {e.direction === "in" ? <LogIn className="h-4 w-4" /> : <LogOut className="h-4 w-4" />}
                </div>
                <div className="flex-1">
                  <div className="text-sm">{e.who}</div>
                  <div className="text-xs text-muted-foreground capitalize">{e.type} · {e.unit}</div>
                </div>
                <div className="text-right">
                  <div className="text-xs text-muted-foreground">{timeAgo(e.at)}</div>
                  {e.code && <div className="font-mono text-xs text-gold/80">{e.code}</div>}
                </div>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      {/* Help: quick test */}
      {store.visitors.length > 0 && (
        <Card className="mt-6">
          <div className="text-xs uppercase tracking-wider text-muted-foreground">Quick test · click a code to verify it</div>
          <div className="mt-3 flex flex-wrap gap-2">
            {store.visitors.map((v) => (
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
    </AppShell>
  );
}
