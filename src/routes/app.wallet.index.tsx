import { EmptyState } from "@/components/states";
import { toast } from "sonner";
import { Modal } from "@/components/Modal";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { AppShell, Card, Button, Input, Label, Badge, Select } from "@/components/AppShell";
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
  const { levies, paidLevyIds, paymentsLoading, paymentsError } = useLevies();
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
  const [paymentBusy, setPaymentBusy] = useState(false);
  const [transactionFilter, setTransactionFilter] = useState<"all" | "in" | "out">("all");
  const [showPaid, setShowPaid] = useState(false);
  const [confirmSend, setConfirmSend] = useState(false);
  const [sendTo, setSendTo] = useState("");
  const [sendAmt, setSendAmt] = useState("");
  const [sendNote, setSendNote] = useState("");
  const [payError, setPayError] = useState<string | null>(null);
  const [serviceRestored, setServiceRestored] = useState(false);

  const topupDemo = async () => {
    const amt = Number(topupAmt);
    if (!validAmount(topupAmt)) return;
    try {
      await topupMutation.mutateAsync(amt);
      setTopupOpen(false);
      toast.success("Wallet funded successfully.");
    } catch (error) {
      setPayError((error as Error).message);
    }
  };

  const topupPaystack = async () => {
    const amt = Number(topupAmt);
    if (!validAmount(topupAmt)) return;
    if (!user?.email) {
      setPayError("Your account needs an email for Paystack payments.");
      return;
    }
    setPayError(null);
    // Close our dialog first: a modal dialog blocks clicks on Paystack's payment window.
    setTopupOpen(false);
    setPaymentBusy(true);
    try {
      await openPaystackTopup({
        email: user.email,
        amountNaira: amt,
        onClose: () =>
          toast.info("Checkout closed. Your wallet updates after a successful payment."),
        onSuccess: async (reference) => {
          try {
            await topupPaystackMutation.mutateAsync({ reference });
            toast.success("Payment received. Your wallet has been credited.");
          } catch (err) {
            toast.error("Payment received but not yet credited", {
              description: `${(err as Error).message} Reference: ${reference}. Contact the estate office if it does not appear soon.`,
              duration: Infinity,
            });
          }
        },
      });
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setPaymentBusy(false);
    }
  };

  const payLevy = async (levyId: string) => {
    setPayError(null);
    setServiceRestored(false);
    try {
      await payLevyMutation.mutateAsync(levyId);
      if (isResident && isSuspended) {
        const { data: stillSuspended } = await recheckSuspension();
        if (!stillSuspended) {
          setServiceRestored(true);
          return;
        }
      }
      toast.success("Levy paid.");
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
    if (!sendTo || !validAmount(sendAmt) || amt > balance) return;
    if (!confirmSend) {
      setConfirmSend(true);
      return;
    }
    try {
      await sendMutation.mutateAsync({ toMemberId: sendTo, amount: amt, note: sendNote });
      setSendOpen(false);
      setConfirmSend(false);
      setSendTo("");
      setSendAmt("");
      setSendNote("");
      toast.success("Transfer sent.");
    } catch (e) {
      setPayError((e as Error).message);
    }
  };

  function validAmount(value: string) {
    const amount = Number(value);
    return (
      Number.isFinite(amount) &&
      amount > 0 &&
      /^\d+(\.\d{1,2})?$/.test(value) &&
      Number.isSafeInteger(Math.round(amount * 100))
    );
  }
  const balance = wallet?.balance ?? 0;
  const transactions = wallet?.transactions ?? [];
  const levyList = levies.data ?? [];
  const unpaid = levyList.filter((levy) => !paidLevyIds.has(levy.id));
  const totalDue = unpaid.reduce((sum, levy) => sum + levy.amount, 0);
  const visibleTransactions = transactions.filter(
    (t) =>
      transactionFilter === "all" || (transactionFilter === "in" ? t.amount > 0 : t.amount < 0),
  );
  const recipient = members.find((member) => member.id === sendTo);

  return (
    <AppShell
      title="Wallet"
      subtitle="Your estate payments, in one place."
      actions={
        <Button
          disabled={paymentBusy}
          className={isResident ? "!h-10 !rounded-xl !px-3" : ""}
          onClick={() => setTopupOpen(true)}
        >
          <Plus className="h-4 w-4" /> Add money
        </Button>
      }
    >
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
              {walletError ? "Unavailable" : isLoading ? "…" : formatNaira(balance)}
            </div>
            <div className="mt-1 text-xs text-muted-foreground">
              {estate?.name ?? "Estate"} · Unit {membership?.unit_label ?? "—"}
            </div>
          </div>
          <div className="flex gap-2">
            <Button
              disabled={paymentBusy}
              className="min-h-12 flex-1 !rounded-xl"
              onClick={() => {
                setPayError(null);
                setTopupOpen(true);
              }}
            >
              <Plus className="h-4 w-4" /> {paymentBusy ? "Payment in progress…" : "Add money"}
            </Button>
            <Button
              disabled={isLoading || Boolean(walletError)}
              variant="outline"
              className="min-h-12 flex-1 !rounded-xl"
              onClick={() => {
                setPayError(null);
                setConfirmSend(false);
                setSendOpen(true);
              }}
            >
              <ArrowUpRight className="h-4 w-4" /> Send
            </Button>
          </div>
        </div>
      </Card>

      <div className="mt-4 grid grid-cols-2 gap-3">
        <div className="rounded-2xl bg-primary/10 p-4">
          <p className="text-xs text-muted-foreground">Outstanding levies</p>
          <p className="mt-1 text-xl font-semibold">
            {levies.isLoading || paymentsLoading
              ? "…"
              : levies.error || paymentsError
                ? "Unavailable"
                : formatNaira(totalDue)}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">{unpaid.length} awaiting payment</p>
        </div>
        <div className="rounded-2xl bg-secondary/60 p-4">
          <p className="text-xs text-muted-foreground">After outstanding levies</p>
          <p className="mt-1 text-xl font-semibold">
            {isLoading || levies.isLoading || paymentsLoading
              ? "…"
              : walletError || levies.error || paymentsError
                ? "Unavailable"
                : formatNaira(balance - totalDue)}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            {balance < totalDue
              ? "Add money to cover your levies"
              : "Available after paying all dues"}
          </p>
        </div>
      </div>
      {paymentBusy && (
        <p role="status" className="mt-4 rounded-xl bg-primary/10 p-4 text-sm">
          Complete your Paystack checkout. We’ll verify your payment before updating the balance.
        </p>
      )}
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
            {(levies.isLoading || paymentsLoading) && (
              <p role="status" className="text-sm text-muted-foreground">
                Loading your levies…
              </p>
            )}
            {(levies.error || paymentsError) && (
              <p role="alert" className="text-sm text-destructive">
                Could not load levies. Please refresh to try again.
              </p>
            )}
            {!(levies.isLoading || paymentsLoading) &&
              !(levies.error || paymentsError) &&
              unpaid.length === 0 && (
                <div className="rounded-xl bg-success/10 p-4">
                  <CheckCircle2 className="mb-2 h-5 w-5 text-success" />
                  <p className="text-sm font-medium">You’re all caught up</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    No outstanding estate levies.
                  </p>
                </div>
              )}
            {levyList.some((l) => paidLevyIds.has(l.id)) && (
              <button
                type="button"
                onClick={() => setShowPaid(!showPaid)}
                className="min-h-11 text-sm text-gold"
              >
                {showPaid ? "Hide paid levies" : "View paid levies"}
              </button>
            )}
            {levyList
              .filter((l) => showPaid || !paidLevyIds.has(l.id))
              .map((l) => {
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
                    ) : balance >= l.amount ? (
                      <Button
                        onClick={() => payLevy(l.id)}
                        disabled={
                          payLevyMutation.isPending ||
                          isLoading ||
                          paymentsLoading ||
                          Boolean(walletError || paymentsError)
                        }
                      >
                        Pay
                      </Button>
                    ) : (
                      // Not enough in the wallet: open top-up with the shortfall filled in.
                      <Button
                        variant="outline"
                        onClick={() => {
                          setTopupAmt(String(Math.ceil(l.amount - balance)));
                          setTopupOpen(true);
                        }}
                      >
                        Top up {formatNaira(l.amount - balance)} to pay
                      </Button>
                    )}
                  </div>
                );
              })}
          </div>
        </Card>

        <Card>
          <h2 className="font-display text-2xl">Recent transactions</h2>
          <div className="mt-4 flex gap-2" aria-label="Filter transactions">
            {(["all", "in", "out"] as const).map((filter) => (
              <button
                key={filter}
                type="button"
                aria-pressed={transactionFilter === filter}
                onClick={() => setTransactionFilter(filter)}
                className={
                  "min-h-11 rounded-xl px-4 text-sm " +
                  (transactionFilter === filter
                    ? "bg-primary/15 text-gold"
                    : "bg-background/50 text-muted-foreground")
                }
              >
                {filter === "all" ? "All" : filter === "in" ? "Money in" : "Money out"}
              </button>
            ))}
          </div>
          {isLoading && (
            <p role="status" className="mt-4 text-sm text-muted-foreground">
              Loading transactions…
            </p>
          )}
          {visibleTransactions.length === 0 && !isLoading && !walletError && (
            <EmptyState
              icon={Receipt}
              title={transactions.length ? "No matching transactions" : "No transactions yet"}
              description="Top-ups, levy payments and transfers will appear here with receipts."
            />
          )}
          <ul className="mt-5 divide-y divide-border">
            {visibleTransactions.map((t) => (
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
        <Modal
          open
          onOpenChange={(next) => {
            if (!next) setTopupOpen(false);
          }}
          title="Fund wallet"
        >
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
            <Label>Amount (₦)</Label>
            <Input
              aria-label="Top-up amount in naira"
              min="0.01"
              step="0.01"
              inputMode="decimal"
              type="number"
              value={topupAmt}
              onChange={(e) => setTopupAmt(e.target.value)}
              placeholder="Amount"
            />
          </div>
          <p className="mt-3 text-xs text-muted-foreground">
            Wallet balance after top-up:{" "}
            {formatNaira(balance + (validAmount(topupAmt) ? Number(topupAmt) : 0))}. Your balance
            updates once payment is verified.
          </p>
          {!isPaystackConfigured() && !demoTopupAllowed && (
            <p role="alert" className="mt-3 text-sm text-destructive">
              Online funding is not available yet. Please contact your estate office.
            </p>
          )}
          {payError && (
            <p role="alert" className="mt-3 text-sm text-destructive">
              {payError}
            </p>
          )}
          <div className="mt-5 flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setTopupOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={topupMode === "paystack" ? topupPaystack : topupDemo}
              disabled={
                !validAmount(topupAmt) ||
                paymentBusy ||
                topupMutation.isPending ||
                topupPaystackMutation.isPending ||
                (topupMode === "paystack" && !isPaystackConfigured())
              }
            >
              {topupMutation.isPending
                ? "Adding money…"
                : `Continue · ${formatNaira(Number(topupAmt) || 0)}`}
            </Button>
          </div>
        </Modal>
      )}

      {sendOpen && (
        <Modal
          open
          onOpenChange={(next) => {
            if (!next) setSendOpen(false);
          }}
          title={confirmSend ? "Review transfer" : "Send money"}
        >
          <p className="mt-1 text-sm text-muted-foreground">
            Transfer to another resident in your estate.
          </p>
          <fieldset disabled={confirmSend || sendMutation.isPending} className="mt-5 grid gap-4">
            <div>
              <Label>Recipient</Label>
              <Select
                aria-label="Transfer recipient"
                value={sendTo}
                onChange={(e) => setSendTo(e.target.value)}
              >
                <option value="">Select unit…</option>
                {members
                  .filter((m) => m.id !== membership?.id && m.role === "resident")
                  .map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.unit_label ?? "Unit"} · {m.full_name ?? m.role}
                    </option>
                  ))}
              </Select>
            </div>
            <div>
              <Label>Amount (₦)</Label>
              <Input
                type="number"
                aria-label="Transfer amount in naira"
                inputMode="decimal"
                min="0.01"
                step="0.01"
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
          </fieldset>
          <p className="mt-3 text-xs text-muted-foreground">Available: {formatNaira(balance)}</p>
          {Number(sendAmt) > balance && (
            <p role="alert" className="mt-2 text-sm text-destructive">
              This exceeds your available balance. Add money or choose a smaller amount.
            </p>
          )}
          {confirmSend && (
            <div className="mt-4 rounded-xl bg-primary/10 p-4 text-sm">
              <p>
                Send {formatNaira(Number(sendAmt))} to {recipient?.full_name ?? "resident"} ·{" "}
                {recipient?.unit_label ?? "Unit"}
              </p>
              <p className="mt-2 text-xs text-muted-foreground">
                Balance after transfer: {formatNaira(balance - Number(sendAmt))}. Check the
                recipient before confirming.
              </p>
            </div>
          )}
          {payError && (
            <p role="alert" className="mt-3 text-sm text-destructive">
              {payError}
            </p>
          )}
          <div className="mt-5 flex justify-end gap-2">
            <Button
              variant="ghost"
              disabled={sendMutation.isPending}
              onClick={() => (confirmSend ? setConfirmSend(false) : setSendOpen(false))}
            >
              {confirmSend ? "Edit" : "Cancel"}
            </Button>
            <Button
              onClick={sendMoney}
              disabled={
                sendMutation.isPending ||
                !sendTo ||
                !validAmount(sendAmt) ||
                Number(sendAmt) > balance
              }
            >
              {sendMutation.isPending
                ? "Sending…"
                : confirmSend
                  ? `Confirm · ${formatNaira(Number(sendAmt))}`
                  : "Review transfer"}
            </Button>
          </div>
        </Modal>
      )}
    </AppShell>
  );
}
