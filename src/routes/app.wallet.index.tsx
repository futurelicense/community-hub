import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { AppShell, Card, Button, Input, Badge } from "@/components/AppShell";
import { useStore, formatNaira, timeAgo } from "@/lib/store";
import { Wallet as WalletIcon, Plus, ArrowDownLeft, ArrowUpRight, Receipt, Check } from "lucide-react";

export const Route = createFileRoute("/app/wallet/")({
  component: Wallet,
});

const outstandingLevies = [
  { id: "l1", name: "Service charge — April", amount: 25000, due: "Due in 6 days" },
  { id: "l2", name: "Security levy — Q2", amount: 18000, due: "Due in 14 days" },
  { id: "l3", name: "Waste & sanitation — April", amount: 5500, due: "Due in 9 days" },
];

function Wallet() {
  const { store, update } = useStore();
  const [topupOpen, setTopupOpen] = useState(false);
  const [topupAmt, setTopupAmt] = useState("20000");
  const [paid, setPaid] = useState<string[]>([]);

  const topup = () => {
    const amt = Number(topupAmt);
    if (!amt || amt <= 0) return;
    update((s) => ({
      ...s,
      wallet: {
        balance: s.wallet.balance + amt,
        transactions: [
          { id: crypto.randomUUID(), label: "Wallet top-up", amount: amt, kind: "topup", at: Date.now() },
          ...s.wallet.transactions,
        ],
      },
    }));
    setTopupOpen(false);
  };

  const payLevy = (id: string, name: string, amount: number) => {
    if (store.wallet.balance < amount) {
      alert("Insufficient balance. Top up your wallet first.");
      return;
    }
    update((s) => ({
      ...s,
      wallet: {
        balance: s.wallet.balance - amount,
        transactions: [
          { id: crypto.randomUUID(), label: name, amount: -amount, kind: "levy", at: Date.now() },
          ...s.wallet.transactions,
        ],
      },
    }));
    setPaid((p) => [...p, id]);
  };

  return (
    <AppShell title="Wallet & levies" subtitle="Fund your wallet, pay estate levies, and view receipts." actions={<Button onClick={() => setTopupOpen(true)}><Plus className="h-4 w-4" /> Fund wallet</Button>}>
      {/* Balance hero */}
      <Card className="!p-8 relative overflow-hidden">
        <div className="absolute -right-20 -top-20 h-64 w-64 rounded-full bg-primary/10 blur-3xl" />
        <div className="relative flex flex-wrap items-end justify-between gap-6">
          <div>
            <div className="flex items-center gap-2 text-xs uppercase tracking-wider text-gold">
              <WalletIcon className="h-3.5 w-3.5" /> Resident wallet
            </div>
            <div className="mt-2 font-display text-5xl text-gold-gradient">{formatNaira(store.wallet.balance)}</div>
            <div className="mt-1 text-xs text-muted-foreground">Available · Verdant Heights · Unit 14B</div>
          </div>
          <div className="flex gap-2">
            <Button onClick={() => setTopupOpen(true)}><Plus className="h-4 w-4" /> Top up</Button>
            <Button variant="outline"><ArrowUpRight className="h-4 w-4" /> Send</Button>
          </div>
        </div>
      </Card>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.2fr_1fr]">
        <Card>
          <div className="mb-5 flex items-center justify-between">
            <h2 className="font-display text-2xl">Outstanding levies</h2>
            <Badge tone="gold">{outstandingLevies.filter((l) => !paid.includes(l.id)).length} due</Badge>
          </div>
          <div className="space-y-3">
            {outstandingLevies.map((l) => {
              const isPaid = paid.includes(l.id);
              return (
                <div key={l.id} className="flex flex-wrap items-center gap-3 rounded-xl bg-background/50 p-4 hairline">
                  <div className="grid h-10 w-10 place-items-center rounded-lg bg-primary/15 text-gold">
                    <Receipt className="h-4 w-4" />
                  </div>
                  <div className="flex-1">
                    <div className="text-sm font-medium">{l.name}</div>
                    <div className="text-xs text-muted-foreground">{isPaid ? "Paid · receipt ready" : l.due}</div>
                  </div>
                  <div className="text-right">
                    <div className="font-display text-lg">{formatNaira(l.amount)}</div>
                  </div>
                  {isPaid ? (
                    <Badge tone="success"><Check className="h-3 w-3" /> Paid</Badge>
                  ) : (
                    <Button onClick={() => payLevy(l.id, l.name, l.amount)}>Pay</Button>
                  )}
                </div>
              );
            })}
          </div>
        </Card>

        <Card>
          <h2 className="font-display text-2xl">Recent transactions</h2>
          <ul className="mt-5 divide-y divide-border">
            {store.wallet.transactions.map((t) => (
              <li key={t.id} className="flex items-center gap-3 py-3">
                <div className={"grid h-9 w-9 place-items-center rounded-lg " + (t.amount > 0 ? "bg-success/15 text-success" : "bg-muted text-muted-foreground")}>
                  {t.amount > 0 ? <ArrowDownLeft className="h-4 w-4" /> : <ArrowUpRight className="h-4 w-4" />}
                </div>
                <div className="flex-1">
                  <div className="text-sm">{t.label}</div>
                  <div className="text-xs text-muted-foreground capitalize">{t.kind} · {timeAgo(t.at)}</div>
                </div>
                <div className={"font-display text-sm " + (t.amount > 0 ? "text-success" : "")}>
                  {t.amount > 0 ? "+" : ""}{formatNaira(t.amount)}
                </div>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      {/* Top-up modal */}
      {topupOpen && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-background/70 backdrop-blur-sm p-4" onClick={() => setTopupOpen(false)}>
          <Card className="w-full max-w-md" >
            <div onClick={(e) => e.stopPropagation()}>
              <h3 className="font-display text-2xl">Fund wallet</h3>
              <p className="mt-1 text-sm text-muted-foreground">Choose an amount or enter your own.</p>
              <div className="mt-5 grid grid-cols-3 gap-2">
                {[5000, 10000, 20000, 50000, 100000, 200000].map((amt) => (
                  <button
                    key={amt}
                    onClick={() => setTopupAmt(amt.toString())}
                    className={"rounded-xl px-3 py-2.5 text-sm hairline transition " + (topupAmt === amt.toString() ? "bg-primary/15 text-gold" : "bg-background/50 hover:bg-card")}
                  >
                    {formatNaira(amt)}
                  </button>
                ))}
              </div>
              <div className="mt-4">
                <Input type="number" value={topupAmt} onChange={(e) => setTopupAmt(e.target.value)} placeholder="Amount" />
              </div>
              <div className="mt-5 flex justify-end gap-2">
                <Button variant="ghost" onClick={() => setTopupOpen(false)}>Cancel</Button>
                <Button onClick={topup}>Fund {formatNaira(Number(topupAmt) || 0)}</Button>
              </div>
            </div>
          </Card>
        </div>
      )}
    </AppShell>
  );
}
