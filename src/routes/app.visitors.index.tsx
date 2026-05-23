import { createFileRoute, Link } from "@tanstack/react-router";
import { AppShell, Card, Button, Badge } from "@/components/AppShell";
import { timeAgo } from "@/lib/format";
import { Plus, QrCode, Phone, Car, Clock } from "lucide-react";
import { requireMembership } from "@/lib/guards";
import { useVisitors } from "@/hooks/useVisitors";
import { useAuth } from "@/contexts/AuthContext";

export const Route = createFileRoute("/app/visitors/")({
  beforeLoad: () => requireMembership(),
  component: VisitorsList,
});

function VisitorsList() {
  const { data: visitors = [], isLoading } = useVisitors();
  const { role } = useAuth();

  return (
    <AppShell
      title="Visitors"
      subtitle="Invite visitors and track gate activity in real time."
      actions={
        role === "resident" ? (
          <Link to="/app/visitors/new">
            <Button>
              <Plus className="h-4 w-4" /> New visitor
            </Button>
          </Link>
        ) : null
      }
    >
      {isLoading ? (
        <Card className="!p-12 text-center text-sm text-muted-foreground">Loading visitors…</Card>
      ) : visitors.length === 0 ? (
        <Card className="!p-12 text-center">
          <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-primary/15 text-gold">
            <QrCode className="h-6 w-6" />
          </div>
          <h2 className="mt-4 font-display text-2xl">No visitor invites yet</h2>
          <p className="mt-2 text-sm text-muted-foreground">Generate a one-time QR code that security scans at the gate.</p>
          {role === "resident" && (
            <Link to="/app/visitors/new">
              <Button className="mt-6">
                <Plus className="h-4 w-4" /> Create invite
              </Button>
            </Link>
          )}
        </Card>
      ) : (
        <div className="grid gap-3">
          {visitors.map((v) => (
            <Card key={v.id} className="!p-4">
              <div className="flex flex-wrap items-center gap-4">
                <div className="grid h-12 w-12 place-items-center rounded-xl bg-primary/15 text-gold">
                  <QrCode className="h-5 w-5" />
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <div className="font-medium">{v.name}</div>
                    <Badge tone={v.status === "arrived" ? "success" : v.status === "exited" ? "muted" : "gold"}>
                      {v.status === "pending" ? "Awaiting arrival" : v.status === "arrived" ? "On premises" : "Exited"}
                    </Badge>
                  </div>
                  <div className="mt-1 flex flex-wrap gap-3 text-xs text-muted-foreground">
                    <span className="inline-flex items-center gap-1">
                      <Phone className="h-3 w-3" /> {v.phone}
                    </span>
                    {v.vehicle && (
                      <span className="inline-flex items-center gap-1">
                        <Car className="h-3 w-3" /> {v.vehicle}
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3 w-3" /> Created {timeAgo(v.created_at)}
                    </span>
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-mono text-lg tracking-[0.3em] text-gold">{v.code}</div>
                  <div className="text-xs text-muted-foreground">Host · {v.host_unit}</div>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </AppShell>
  );
}
