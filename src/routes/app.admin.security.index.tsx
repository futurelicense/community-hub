import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { AdminCard, AdminShell, AdminTable } from "@/components/admin/AdminShell";
import { requirePlatformAdmin } from "@/lib/guards";
import {
  usePlatformAcknowledgeIncident,
  usePlatformEntryLogs,
  usePlatformEstates,
  usePlatformIncidents,
} from "@/hooks/usePlatformAdmin";
import { timeAgo } from "@/lib/format";
import { Badge, Button, Input, Label } from "@/components/AppShell";

export const Route = createFileRoute("/app/admin/security/")({
  beforeLoad: () => requirePlatformAdmin(),
  component: AdminSecurity,
});

function AdminSecurity() {
  const [tab, setTab] = useState<"incidents" | "entries">("incidents");
  const [entryQ, setEntryQ] = useState("");
  const [estateFilter, setEstateFilter] = useState("");
  const { data: incidents = [], isLoading: incLoading } = usePlatformIncidents("open");
  const { data: entries = [], isLoading: entLoading } = usePlatformEntryLogs(entryQ, estateFilter);
  const { data: estates = [] } = usePlatformEstates();
  const ack = usePlatformAcknowledgeIncident();

  return (
    <AdminShell
      title="Security"
      subtitle="Cross-estate incidents and gate entry search"
      breadcrumbs={[{ label: "Admin", to: "/app/admin" }, { label: "Security" }]}
    >
      <div className="mb-6 flex rounded-xl bg-card p-1 hairline">
        {(["incidents", "entries"] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={
              "flex-1 rounded-lg py-2.5 text-sm font-medium capitalize transition " +
              (tab === t ? "bg-gold-gradient text-primary-foreground" : "text-muted-foreground")
            }
          >
            {t}
          </button>
        ))}
      </div>

      {tab === "incidents" && (
        <AdminCard>
          <h2 className="font-display text-xl">Open incidents & panic</h2>
          <AdminTable>
            <thead>
              <tr className="border-b border-border text-xs uppercase text-muted-foreground">
                <th className="px-4 py-3">Estate</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Title</th>
                <th className="px-4 py-3">When</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody>
              {incLoading && (
                <tr>
                  <td colSpan={5} className="px-4 py-8">
                    Loading…
                  </td>
                </tr>
              )}
              {incidents.map((inc) => (
                <tr key={inc.id} className="border-b border-border/60">
                  <td className="px-4 py-3 text-sm">{inc.estate_name}</td>
                  <td className="px-4 py-3">
                    <Badge tone={inc.incident_type === "panic" ? "danger" : "gold"}>
                      {inc.incident_type}
                    </Badge>
                  </td>
                  <td className="px-4 py-3">
                    <div className="text-sm font-medium">{inc.title}</div>
                    <div className="text-xs text-muted-foreground">{inc.location}</div>
                  </td>
                  <td className="px-4 py-3 text-xs text-muted-foreground">
                    {timeAgo(inc.created_at)}
                  </td>
                  <td className="px-4 py-3">
                    <Button
                      variant="outline"
                      className="!text-xs"
                      onClick={() => ack.mutate(inc.id)}
                      disabled={ack.isPending}
                    >
                      Acknowledge
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </AdminTable>
        </AdminCard>
      )}

      {tab === "entries" && (
        <AdminCard>
          <div className="mb-4 flex flex-wrap gap-4">
            <div className="min-w-[200px] flex-1">
              <Label>Search name or code</Label>
              <Input
                className="mt-1"
                value={entryQ}
                onChange={(e) => setEntryQ(e.target.value)}
                placeholder="Visitor name"
              />
            </div>
            <div className="min-w-[180px]">
              <Label>Estate</Label>
              <select
                className="mt-1 w-full rounded-xl border border-border bg-background/60 px-3 py-2.5 text-sm"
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
            </div>
          </div>
          <AdminTable>
            <thead>
              <tr className="border-b border-border text-xs uppercase text-muted-foreground">
                <th className="px-4 py-3">Who</th>
                <th className="px-4 py-3">Estate</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">When</th>
              </tr>
            </thead>
            <tbody>
              {entLoading && (
                <tr>
                  <td colSpan={4} className="px-4 py-8">
                    Loading…
                  </td>
                </tr>
              )}
              {entries.map((e) => (
                <tr key={e.id} className="border-b border-border/60">
                  <td className="px-4 py-3">
                    <div className="text-sm font-medium">{e.who}</div>
                    {e.code && <div className="font-mono text-xs text-gold">{e.code}</div>}
                  </td>
                  <td className="px-4 py-3 text-sm">{e.estate_name}</td>
                  <td className="px-4 py-3 text-xs capitalize">
                    {e.entry_type} · {e.direction}
                  </td>
                  <td className="px-4 py-3 text-xs text-muted-foreground">{timeAgo(e.at)}</td>
                </tr>
              ))}
            </tbody>
          </AdminTable>
        </AdminCard>
      )}
    </AdminShell>
  );
}
