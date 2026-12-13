import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { AdminCard, AdminShell, AdminTable } from "@/components/admin/AdminShell";
import { requirePlatformAdmin } from "@/lib/guards";
import { usePlatformAudit, usePlatformEstates } from "@/hooks/usePlatformAdmin";
import { downloadCsv } from "@/lib/csv";
import { timeAgo } from "@/lib/format";
import { Button, Label } from "@/components/AppShell";
import { Download } from "lucide-react";

export const Route = createFileRoute("/app/admin/audit/")({
  beforeLoad: () => requirePlatformAdmin(),
  component: AdminAudit,
});

function AdminAudit() {
  const [estateId, setEstateId] = useState("");
  const [actionPrefix, setActionPrefix] = useState("");
  const { data: estates = [] } = usePlatformEstates();
  const { data: logs = [], isLoading, error } = usePlatformAudit(estateId, actionPrefix);

  const exportAudit = () => {
    downloadCsv(
      `thumbit-audit-${new Date().toISOString().slice(0, 10)}.csv`,
      logs.map((l) => ({
        action: l.action,
        actor: l.actor_name ?? l.actor_email ?? "",
        estate: l.estate_name ?? "",
        entity_type: l.entity_type,
        entity_id: l.entity_id ?? "",
        created_at: l.created_at,
      })),
    );
  };

  return (
    <AdminShell
      title="Audit log"
      subtitle="Record of platform administrator actions"
      breadcrumbs={[{ label: "Admin", to: "/app/admin" }, { label: "Audit" }]}
      actions={
        <Button variant="outline" onClick={exportAudit}>
          <Download className="mr-2 h-4 w-4" />
          Export CSV
        </Button>
      }
    >
      {error && (
        <AdminCard className="mb-4 text-sm text-destructive">{(error as Error).message}</AdminCard>
      )}

      <AdminCard className="mb-6 grid gap-4 sm:grid-cols-2">
        <div>
          <Label>Estate filter</Label>
          <select
            className="mt-2 w-full rounded-xl border border-border bg-background/60 px-3 py-2.5 text-sm"
            value={estateId}
            onChange={(e) => setEstateId(e.target.value)}
          >
            <option value="">All estates</option>
            {estates.map((e) => (
              <option key={e.id} value={e.id}>
                {e.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <Label>Action prefix</Label>
          <input
            className="mt-2 w-full rounded-xl border border-border bg-background/60 px-3 py-2.5 text-sm"
            placeholder="e.g. wallet, estate, invite"
            value={actionPrefix}
            onChange={(e) => setActionPrefix(e.target.value)}
          />
        </div>
      </AdminCard>

      <AdminCard>
        <AdminTable>
          <thead>
            <tr className="border-b border-border text-xs uppercase text-muted-foreground">
              <th className="px-4 py-3">Action</th>
              <th className="px-4 py-3">Actor</th>
              <th className="px-4 py-3">Estate</th>
              <th className="px-4 py-3">Entity</th>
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
            {logs.map((l) => (
              <tr key={l.id} className="border-b border-border/60">
                <td className="px-4 py-3">
                  <div className="font-mono text-xs text-gold">{l.action}</div>
                </td>
                <td className="px-4 py-3 text-sm">{l.actor_name ?? l.actor_email ?? "System"}</td>
                <td className="px-4 py-3 text-xs">{l.estate_name ?? "—"}</td>
                <td className="px-4 py-3 text-xs text-muted-foreground">
                  {l.entity_type}
                  {l.entity_id ? ` · ${l.entity_id.slice(0, 8)}` : ""}
                </td>
                <td className="px-4 py-3 text-xs text-muted-foreground">{timeAgo(l.created_at)}</td>
              </tr>
            ))}
          </tbody>
        </AdminTable>
      </AdminCard>
    </AdminShell>
  );
}
