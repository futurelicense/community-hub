import { createFileRoute, Link } from "@tanstack/react-router";
import { AdminCard, AdminShell, AdminStat } from "@/components/admin/AdminShell";
import { requirePlatformAdmin } from "@/lib/guards";
import {
  usePlatformActivity,
  usePlatformAudit,
  usePlatformOverview,
  usePlatformSupportTickets,
  usePlatformUpdateSupportTicket,
} from "@/hooks/usePlatformAdmin";
import { formatNaira, timeAgo } from "@/lib/format";
import { Badge, Button } from "@/components/AppShell";
import { AlertTriangle, ScrollText, Ticket, Wallet } from "lucide-react";

export const Route = createFileRoute("/app/admin/operations/")({
  beforeLoad: () => requirePlatformAdmin(),
  component: AdminOperations,
});

function AdminOperations() {
  const { data: stats, isLoading } = usePlatformOverview();
  const { data: tickets = [] } = usePlatformSupportTickets("open");
  const { data: audit = [] } = usePlatformAudit("", "");
  const { data: activity = [] } = usePlatformActivity();
  const updateTicket = usePlatformUpdateSupportTicket();

  return (
    <AdminShell
      title="Operations"
      subtitle="Observability, support queue, and platform health"
      breadcrumbs={[{ label: "Admin", to: "/app/admin" }, { label: "Operations" }]}
    >
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <AdminStat
          label="Open tickets"
          value={isLoading ? "…" : (stats?.open_tickets ?? 0)}
          hint="Resident & estate support"
        />
        <AdminStat
          label="Audit events (24h)"
          value={isLoading ? "…" : (stats?.audit_24h ?? 0)}
          hint="Admin actions logged"
        />
        <AdminStat
          label="Paystack top-ups (24h)"
          value={isLoading ? "…" : (stats?.paystack_topups_24h ?? 0)}
          hint="Completed references"
        />
        <AdminStat
          label="Levy collected (30d)"
          value={isLoading ? "…" : formatNaira(stats?.levy_collected_30d ?? 0)}
          hint={`${stats?.estates_suspended ?? 0} estates suspended`}
        />
      </div>

      <div className="mt-8 grid gap-6 md:grid-cols-2">
        <AdminCard>
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-display text-xl">
              <Ticket className="h-5 w-5 text-gold" />
              Support inbox
            </h2>
            <Badge tone={tickets.length ? "danger" : "success"}>{tickets.length} open</Badge>
          </div>
          <ul className="mt-4 max-h-80 space-y-2 overflow-y-auto">
            {tickets.length === 0 ? (
              <li className="text-sm text-muted-foreground">No open tickets.</li>
            ) : (
              tickets.map((t) => (
                <li key={t.id} className="rounded-xl bg-background/50 p-4 hairline">
                  <div className="font-medium">{t.subject}</div>
                  <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{t.description}</p>
                  <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                    {t.estate_name && <span>{t.estate_name}</span>}
                    {t.user_email && <span>· {t.user_email}</span>}
                    <span>· {timeAgo(t.created_at)}</span>
                  </div>
                  <div className="mt-3 flex gap-2">
                    <Button
                      variant="outline"
                      className="!px-2 !py-1 !text-xs"
                      onClick={() =>
                        updateTicket
                          .mutateAsync({ ticketId: t.id, status: "in_progress" })
                          .catch(() => {})
                      }
                    >
                      In progress
                    </Button>
                    <Button
                      className="!px-2 !py-1 !text-xs"
                      onClick={() =>
                        updateTicket
                          .mutateAsync({ ticketId: t.id, status: "resolved" })
                          .catch(() => {})
                      }
                    >
                      Resolve
                    </Button>
                  </div>
                </li>
              ))
            )}
          </ul>
        </AdminCard>

        <AdminCard>
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-display text-xl">
              <ScrollText className="h-5 w-5 text-gold" />
              Recent audit
            </h2>
            <Link to="/app/admin/audit" className="text-xs text-gold hover:underline">
              Full log
            </Link>
          </div>
          <ul className="mt-4 max-h-80 space-y-2 overflow-y-auto">
            {audit.slice(0, 12).map((l) => (
              <li
                key={l.id}
                className="flex items-center gap-3 rounded-xl bg-background/50 px-3 py-2 hairline"
              >
                <div className="min-w-0 flex-1">
                  <div className="font-mono text-xs text-gold">{l.action}</div>
                  <div className="text-xs text-muted-foreground">
                    {l.actor_name ?? l.actor_email ?? "System"}
                    {l.estate_name ? ` · ${l.estate_name}` : ""}
                  </div>
                </div>
                <span className="text-xs text-muted-foreground">{timeAgo(l.created_at)}</span>
              </li>
            ))}
          </ul>
        </AdminCard>
      </div>

      <AdminCard className="mt-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-xl">Quick ops</h2>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link
            to="/app/admin/security"
            className="inline-flex items-center gap-2 rounded-xl bg-background/50 px-4 py-3 text-sm hairline hover:bg-background"
          >
            <AlertTriangle className="h-4 w-4 text-gold" />
            Security ({stats?.open_incidents ?? 0} open)
          </Link>
          <Link
            to="/app/admin/finance"
            className="inline-flex items-center gap-2 rounded-xl bg-background/50 px-4 py-3 text-sm hairline hover:bg-background"
          >
            <Wallet className="h-4 w-4 text-gold" />
            Finance & Paystack
          </Link>
        </div>
        <ul className="mt-6 max-h-48 space-y-2 overflow-y-auto">
          {activity.slice(0, 8).map((a) => (
            <li key={a.id} className="text-sm text-muted-foreground">
              <span className="text-foreground">{a.title}</span> — {a.estate_name} · {timeAgo(a.at)}
            </li>
          ))}
        </ul>
      </AdminCard>
    </AdminShell>
  );
}
