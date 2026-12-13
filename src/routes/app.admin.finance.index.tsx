import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { AdminCard, AdminShell, AdminTable } from "@/components/admin/AdminShell";
import { requirePlatformAdmin } from "@/lib/guards";
import {
  usePlatformEstates,
  usePlatformPaystackReferences,
  usePlatformTransactions,
} from "@/hooks/usePlatformAdmin";
import { downloadCsv } from "@/lib/csv";
import { formatNaira, timeAgo } from "@/lib/format";
import { Button, Label } from "@/components/AppShell";
import { Download } from "lucide-react";

export const Route = createFileRoute("/app/admin/finance/")({
  beforeLoad: () => requirePlatformAdmin(),
  component: AdminFinance,
});

function AdminFinance() {
  const [estateFilter, setEstateFilter] = useState("");
  const [view, setView] = useState<"transactions" | "paystack">("transactions");
  const { data: estates = [] } = usePlatformEstates();
  const { data: txns = [], isLoading } = usePlatformTransactions(estateFilter);
  const { data: paystack = [], isLoading: loadingPs } = usePlatformPaystackReferences();

  const exportTxns = () => {
    downloadCsv(
      `thumbit-transactions-${new Date().toISOString().slice(0, 10)}.csv`,
      txns.map((t) => ({
        id: t.id,
        label: t.label,
        amount: t.amount,
        kind: t.kind,
        estate: t.estate_name,
        member: t.member_name ?? t.member_email ?? "",
        at: t.at,
      })),
    );
  };

  const exportPaystack = () => {
    downloadCsv(
      `thumbit-paystack-${new Date().toISOString().slice(0, 10)}.csv`,
      paystack.map((p) => ({
        reference: p.reference,
        amount: p.amount,
        estate: p.estate_name,
        member: p.member_name ?? p.member_email ?? "",
        created_at: p.created_at,
      })),
    );
  };

  return (
    <AdminShell
      title="Finance"
      subtitle="Transactions, Paystack reconciliation, and exports"
      breadcrumbs={[{ label: "Admin", to: "/app/admin" }, { label: "Finance" }]}
      actions={
        <Button variant="outline" onClick={view === "transactions" ? exportTxns : exportPaystack}>
          <Download className="mr-2 h-4 w-4" />
          Export CSV
        </Button>
      }
    >
      <div className="mb-6 flex flex-wrap gap-2">
        {(["transactions", "paystack"] as const).map((v) => (
          <button
            key={v}
            type="button"
            onClick={() => setView(v)}
            className={
              "rounded-full px-4 py-2 text-sm capitalize transition hairline " +
              (view === v
                ? "bg-gold-gradient text-primary-foreground"
                : "bg-card text-muted-foreground")
            }
          >
            {v === "paystack" ? "Paystack" : v}
          </button>
        ))}
      </div>

      {view === "transactions" && (
        <>
          <AdminCard className="mb-6">
            <Label>Filter by estate</Label>
            <select
              className="mt-2 w-full max-w-md rounded-xl border border-border bg-background/60 px-3 py-2.5 text-sm"
              value={estateFilter}
              onChange={(e) => setEstateFilter(e.target.value)}
            >
              <option value="">All estates</option>
              {estates.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.name}
                </option>
              ))}
            </select>
          </AdminCard>

          <AdminCard>
            <AdminTable>
              <thead>
                <tr className="border-b border-border text-xs uppercase text-muted-foreground">
                  <th className="px-4 py-3">Label</th>
                  <th className="px-4 py-3">Amount</th>
                  <th className="px-4 py-3">Member</th>
                  <th className="px-4 py-3">Estate</th>
                  <th className="px-4 py-3">When</th>
                </tr>
              </thead>
              <tbody>
                {isLoading && (
                  <tr>
                    <td colSpan={5} className="px-4 py-8">
                      Loading…
                    </td>
                  </tr>
                )}
                {txns.map((t) => (
                  <tr key={t.id} className="border-b border-border/60">
                    <td className="px-4 py-3 text-sm">
                      {t.label}
                      <div className="text-xs capitalize text-muted-foreground">{t.kind}</div>
                    </td>
                    <td
                      className={
                        "px-4 py-3 font-medium " +
                        (t.amount >= 0 ? "text-success" : "text-destructive")
                      }
                    >
                      {formatNaira(t.amount)}
                    </td>
                    <td className="px-4 py-3 text-xs">{t.member_name ?? t.member_email ?? "—"}</td>
                    <td className="px-4 py-3 text-sm">{t.estate_name}</td>
                    <td className="px-4 py-3 text-xs text-muted-foreground">{timeAgo(t.at)}</td>
                  </tr>
                ))}
              </tbody>
            </AdminTable>
          </AdminCard>
        </>
      )}

      {view === "paystack" && (
        <AdminCard>
          <p className="mb-4 text-sm text-muted-foreground">
            Completed wallet top-ups recorded with Paystack reference IDs (verify against Paystack
            dashboard for reconciliation).
          </p>
          <AdminTable>
            <thead>
              <tr className="border-b border-border text-xs uppercase text-muted-foreground">
                <th className="px-4 py-3">Reference</th>
                <th className="px-4 py-3">Amount</th>
                <th className="px-4 py-3">Member</th>
                <th className="px-4 py-3">Estate</th>
                <th className="px-4 py-3">When</th>
              </tr>
            </thead>
            <tbody>
              {loadingPs && (
                <tr>
                  <td colSpan={5} className="px-4 py-8">
                    Loading…
                  </td>
                </tr>
              )}
              {paystack.map((p) => (
                <tr key={p.reference} className="border-b border-border/60">
                  <td className="px-4 py-3 font-mono text-xs">{p.reference}</td>
                  <td className="px-4 py-3 font-medium text-success">{formatNaira(p.amount)}</td>
                  <td className="px-4 py-3 text-xs">{p.member_name ?? p.member_email ?? "—"}</td>
                  <td className="px-4 py-3 text-sm">{p.estate_name}</td>
                  <td className="px-4 py-3 text-xs text-muted-foreground">
                    {timeAgo(p.created_at)}
                  </td>
                </tr>
              ))}
            </tbody>
          </AdminTable>
        </AdminCard>
      )}
    </AdminShell>
  );
}
