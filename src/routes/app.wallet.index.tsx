import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { AppShell, Card, Button, Input, Label, Badge } from "@/components/AppShell";
import { formatNaira, timeAgo } from "@/lib/format";
import {
  Wallet as WalletIcon,
  Plus,
  ArrowDownLeft,
  ArrowUpRight,
  Receipt,
  Check,
  CheckCircle2,
} from "lucide-react";
import { requireMembership } from "@/lib/guards";
import {
  useWallet,
  useLevies,
  useWalletTopup,
  usePayLevy,
  useWalletSend,
  useWalletTopupPaystack,
} from "@/hooks/useWallet";
import { useAuth } from "@/contexts/AuthContext";
import { useEstateMembers } from "@/hooks/useEstateMembers";
import { isPaystackConfigured, openPaystackTopup } from "@/lib/paystack";
import { allowDemoWalletTopup } from "@/lib/config";
import { useMemberServiceSuspended } from "@/hooks/useMemberService";

export const Route = createFileRoute("/app/wallet/")({
  beforeLoad: () => requireMembership({ allowSuspended: true }),
  component: WalletPage,
});

function WalletPage() {
  const { membership, estate, user, role } = useAuth();
  const isResident = role === "resident";
  const {
    data: wallet,
    isLoading,
    error: walletError,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useWallet();
  const { levies, paidLevyIds } = useLevies();
  const { data: members = [] } = useEstateMembers();
  const topupMutation = useWalletTopup();
  const topupPaystackMutation = useWalletTopupPaystack();
  const payLevyMutation = usePayLevy();
  const sendMutation = useWalletSend();
  const { data: isSuspended, refetch: recheckSuspension } = useMemberServiceSuspended();
  const [topupOpen, setTopupOpen] = useState(false);
  const [sendOpen, setSendOpen] = useState(false);
  const [topupAmt, setTopupAmt] = useState("20000");
  const demoTopupAllowed = allowDemoWalletTopup();
  const [topupMode, setTopupMode] = useState<"paystack" | "demo">(
    isPaystackConfigured() ? "paystack" : demoTopupAllowed ? "demo" : "paystack",
  );
  const [sendTo, setSendTo] = useState("");
  const [sendAmt, setSendAmt] = useState("");
  const [sendNote, setSendNote] = useState("");
  const [payError, setPayError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [serviceRestored, setServiceRestored] = useState(false);

  const topupDemo = async () => {
    const amt = Number(topupAmt);
    if (!amt || amt <= 0) return;
    await topupMutation.mutateAsync(amt);
    setTopupOpen(false);
    setSuccessMsg("Wallet funded successfully.");
    setTimeout(() => setSuccessMsg(null), 3000);
  };

  const topupPaystack = async () => {
    const amt = Number(topupAmt);
    if (!amt || amt <= 0) return;
    if (!user?.email) {
      setPayError("Your account needs an email for Paystack payments.");
      return;
    }
    setPayError(null);
    try {
      await openPaystackTopup({
        email: user.email,
        amountNaira: amt,
        onSuccess: async (reference) => {
          await topupPaystackMutation.mutateAsync({ reference });
          setTopupOpen(false);
          setSuccessMsg("Paystack payment successful. Wallet credited.");
          setTimeout(() => setSuccessMsg(null), 4000);
        },
      });
    } catch (e) {
      setPayError((e as Error).message);
    }
  };

  const payLevy = async (levyId: string) => {
    setPayError(null);
    setServiceRestored(false);
    try {
      await payLevyMutation.mutateAsync(levyId);
      if (isResident) {
        const { data: stillSuspended } = await recheckSuspension();
        if (!stillSuspended) {
          setServiceRestored(true);
          return;
        }
      }
      setSuccessMsg("Levy paid.");
      setTimeout(() => setSuccessMsg(null), 3000);
    } catch (e) {
      const msg = (e as Error).message;
      setPayError(
        msg.includes("Insufficient") ? "Insufficient balance. Top up your wallet first." : msg,
      );
    }
  };

  const sendMoney = async () => {
    setPayError(null);
    const amt = Number(sendAmt);
    if (!sendTo || !amt || amt <= 0) return;
    try {
      await sendMutation.mutateAsync({ toMemberId: sendTo, amount: amt, note: sendNote });
      setSendOpen(false);
      setSendTo("");
      setSendAmt("");
      setSendNote("");
      setSuccessMsg("Transfer sent.");
      setTimeout(() => setSuccessMsg(null), 3000);
    } catch (e) {
      setPayError((e as Error).message);
    }
  };

  const balance = wallet?.balance ?? 0;
  const transactions = wallet?.transactions ?? [];
  const levyList = levies.data ?? [];

  return (
    <AppShell
      title="Wallet"
      subtitle={isResident ? undefined : "Fund your wallet, pay estate levies, and view receipts."}
      actions={
        <Button
          className={isResident ? "!h-10 !rounded-xl !px-3" : ""}
          onClick={() => setTopupOpen(true)}
        >
          <Plus className="h-4 w-4" /> {isResident ? "" : "Fund wallet"}
        </Button>
      }
    >
      {successMsg && (
        <div className="mb-4 rounded-2xl bg-success/10 p-4 text-sm hairline border-success/30">
          {successMsg}
        </div>
      )}

      {serviceRestored && (
        <div className="mb-4 rounded-2xl bg-success/10 p-4 hairline border-success/30">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="h-5 w-5 shrink-0 text-success" />
            <div className="flex-1">
              <div className="text-sm font-medium text-success">Service restored!</div>
              <div className="text-xs text-muted-foreground">
                Levy paid — you have full access again.
              </div>
            </div>
            <Link to="/app/resident">
              <Button variant="outline" className="!h-8 !px-3 !text-xs">
                Go to dashboard
              </Button>
            </Link>
          </div>
        </div>
      )}

      <Card
        className={(isResident ? "!p-5 " : "!p-8 ") + "relative overflow-hidden"}
        compact={isResident}
      >
        <div className="absolute -right-20 -top-20 h-64 w-64 rounded-full bg-primary/10 blur-3xl" />
        <div
          className={
            "relative " +
            (isResident ? "space-y-4" : "flex flex-wrap items-end justify-between gap-6")
          }
        >
          <div>
            <div className="flex items-center gap-2 text-xs uppercase tracking-wider text-gold">
              <WalletIcon className="h-3.5 w-3.5" /> Balance
            </div>
            <div
              className={
                "mt-2 font-display text-gold-gradient " + (isResident ? "text-4xl" : "text-5xl")
              }
            >
              {isLoading ? "…" : formatNaira(balance)}
            </div>
            <div className="mt-1 text-xs text-muted-foreground">
              {estate?.name ?? "Estate"} · Unit {membership?.unit_label ?? "—"}
            </div>
          </div>
          <div className="flex gap-2">
            <Button className="flex-1" onClick={() => setTopupOpen(true)}>
              <Plus className="h-4 w-4" /> Top up
            </Button>
            <Button variant="outline" className="flex-1" onClick={() => setSendOpen(true)}>
              <ArrowUpRight className="h-4 w-4" /> Send
            </Button>
          </div>
        </div>
      </Card>

      {walletError && (
        <p role="alert" className="mt-4 text-sm text-destructive">
          Could not load wallet history. Please try again.
        </p>
      )}
      {payError && <p className="mt-4 text-sm text-destructive">{payError}</p>}

      <div className={"mt-6 grid gap-4 " + (isResident ? "" : "md:grid-cols-[1.2fr_1fr]")}>
        <Card>
          <div className="mb-5 flex items-center justify-between">
            <h2 className="font-display text-2xl">Outstanding levies</h2>
            <Badge tone="gold">{levyList.filter((l) => !paidLevyIds.has(l.id)).length} due</Badge>
          </div>
          <div className="space-y-3">
            {levyList.map((l) => {
              const isPaid = paidLevyIds.has(l.id);
              const dueLabel = l.due_at
                ? `Due ${new Date(l.due_at).toLocaleDateString("en-NG", { month: "short", day: "numeric" })}`
                : (l.period ?? "");
              return (
                <div
                  key={l.id}
                  className="flex flex-wrap items-center gap-3 rounded-xl bg-background/50 p-4 hairline"
                >
                  <div className="grid h-10 w-10 place-items-center rounded-lg bg-primary/15 text-gold">
                    <Receipt className="h-4 w-4" />
                  </div>
                  <div className="flex-1">
                    <div className="text-sm font-medium">{l.name}</div>
                    <div className="text-xs text-muted-foreground">
                      {isPaid ? "Paid · receipt ready" : dueLabel}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-display text-lg">{formatNaira(l.amount)}</div>
                  </div>
                  {isPaid ? (
                    <Badge tone="success">
                      <Check className="h-3 w-3" /> Paid
                    </Badge>
                  ) : (
                    <Button onClick={() => payLevy(l.id)} disabled={payLevyMutation.isPending}>
                      Pay
                    </Button>
                  )}
                </div>
              );
            })}
          </div>
        </Card>

        <Card>
          <h2 className="font-display text-2xl">Recent transactions</h2>
          <ul className="mt-5 divide-y divide-border">
            {transactions.map((t) => (
              <li key={t.id} className="flex items-center gap-3 py-3">
                <div
                  className={
                    "grid h-9 w-9 place-items-center rounded-lg " +
                    (t.amount > 0 ? "bg-success/15 text-success" : "bg-muted text-muted-foreground")
                  }
                >
                  {t.amount > 0 ? (
                    <ArrowDownLeft className="h-4 w-4" />
                  ) : (
                    <ArrowUpRight className="h-4 w-4" />
                  )}
                </div>
                <div className="flex-1">
                  <div className="text-sm">{t.label}</div>
                  <div className="text-xs text-muted-foreground capitalize">
                    {t.kind} · {timeAgo(t.at)}
                  </div>
                </div>
                <div className={"font-display text-sm " + (t.amount > 0 ? "text-success" : "")}>
                  {t.amount > 0 ? "+" : ""}
                  {formatNaira(t.amount)}
                </div>
              </li>
            ))}
          </ul>
          {hasNextPage && (
            <Button
              variant="outline"
              className="mt-4"
              disabled={isFetchingNextPage}
              onClick={() => void fetchNextPage()}
            >
              {isFetchingNextPage ? "Loading…" : "Load more transactions"}
            </Button>
          )}
        </Card>
      </div>

      {topupOpen && (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-background/70 backdrop-blur-sm p-4"
          onClick={() => setTopupOpen(false)}
        >
          <Card className="w-full max-w-md">
            <div onClick={(e) => e.stopPropagation()}>
              <h3 className="font-display text-2xl">Fund wallet</h3>
              <div className="mt-4 flex gap-2">
                {isPaystackConfigured() && (
                  <button
                    type="button"
                    onClick={() => setTopupMode("paystack")}
                    className={
                      "flex-1 rounded-full px-3 py-2 text-sm transition " +
                      (topupMode === "paystack"
                        ? "bg-gold-gradient text-primary-foreground"
                        : "hairline text-muted-foreground")
                    }
                  >
                    Paystack
                  </button>
                )}
                {demoTopupAllowed && (
                  <button
                    type="button"
                    onClick={() => setTopupMode("demo")}
                    className={
                      "flex-1 rounded-full px-3 py-2 text-sm transition " +
                      (topupMode === "demo"
                        ? "bg-primary/15 text-gold"
                        : "hairline text-muted-foreground")
                    }
                  >
                    Instant (dev)
                  </button>
                )}
              </div>
              <p className="mt-2 text-sm text-muted-foreground">
                {topupMode === "paystack"
                  ? "Pay with card, bank, or USSD via Paystack."
                  : "Development-only instant credit."}
              </p>
              <div className="mt-5 grid grid-cols-3 gap-2">
                {[5000, 10000, 20000, 50000, 100000, 200000].map((amt) => (
                  <button
                    key={amt}
                    onClick={() => setTopupAmt(amt.toString())}
                    className={
                      "rounded-xl px-3 py-2.5 text-sm hairline transition " +
                      (topupAmt === amt.toString()
                        ? "bg-primary/15 text-gold"
                        : "bg-background/50 hover:bg-card")
                    }
                  >
                    {formatNaira(amt)}
                  </button>
                ))}
              </div>
              <div className="mt-4">
                <Input
                  type="number"
                  value={topupAmt}
                  onChange={(e) => setTopupAmt(e.target.value)}
                  placeholder="Amount"
                />
              </div>
              <div className="mt-5 flex justify-end gap-2">
                <Button variant="ghost" onClick={() => setTopupOpen(false)}>
                  Cancel
                </Button>
                <Button
                  onClick={topupMode === "paystack" ? topupPaystack : topupDemo}
                  disabled={topupMutation.isPending || topupPaystackMutation.isPending}
                >
                  Fund {formatNaira(Number(topupAmt) || 0)}
                </Button>
              </div>
            </div>
          </Card>
        </div>
      )}

      {sendOpen && (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-background/70 backdrop-blur-sm p-4"
          onClick={() => setSendOpen(false)}
        >
          <Card className="w-full max-w-md">
            <div onClick={(e) => e.stopPropagation()}>
              <h3 className="font-display text-2xl">Send money</h3>
              <p className="mt-1 text-sm text-muted-foreground">
                Transfer to another resident in your estate.
              </p>
              <div className="mt-5 grid gap-4">
                <div>
                  <Label>Recipient</Label>
                  <select
                    value={sendTo}
                    onChange={(e) => setSendTo(e.target.value)}
                    className="w-full rounded-xl border border-border bg-background/60 px-3 py-2.5 text-sm"
                  >
                    <option value="">Select unit…</option>
                    {members.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.unit_label ?? "Unit"} · {m.full_name ?? m.role}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <Label>Amount (₦)</Label>
                  <Input
                    type="number"
                    value={sendAmt}
                    onChange={(e) => setSendAmt(e.target.value)}
                    placeholder="0"
                  />
                </div>
                <div>
                  <Label hint="Optional">Note</Label>
                  <Input
                    value={sendNote}
                    onChange={(e) => setSendNote(e.target.value)}
                    placeholder="e.g. Shared diesel"
                  />
                </div>
              </div>
              <div className="mt-5 flex justify-end gap-2">
                <Button variant="ghost" onClick={() => setSendOpen(false)}>
                  Cancel
                </Button>
                <Button onClick={sendMoney} disabled={sendMutation.isPending || !sendTo}>
                  Send {formatNaira(Number(sendAmt) || 0)}
                </Button>
              </div>
            </div>
          </Card>
        </div>
      )}
    </AppShell>
  );
}
