import { createFileRoute, Link } from "@tanstack/react-router";
import { AppShell, Button, Badge } from "@/components/AppShell";
import { MobileCard } from "@/components/resident/MobileCard";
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
  const isResident = role === "resident";

  return (
    <AppShell
      title="Visitors"
      subtitle={isResident ? "Tap + for a new gate invite" : "Invite visitors and track gate activity"}
      actions={
        role === "resident" ? (
          <Link to="/app/visitors/new">
            <Button className="!h-10 !w-10 !rounded-xl !p-0">
              <Plus className="h-5 w-5" />
            </Button>
          </Link>
        ) : null
      }
    >
      {isLoading ? (
        <MobileCard className="!py-12 text-center text-sm text-muted-foreground">Loading visitors…</MobileCard>
      ) : visitors.length === 0 ? (
        <MobileCard className="!py-12 text-center">
          <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-primary/15 text-gold">
            <QrCode className="h-6 w-6" />
          </div>
          <h2 className="mt-4 font-display text-xl">No invites yet</h2>
          <p className="mt-2 text-sm text-muted-foreground">Create a QR code for guests at the gate.</p>
          {role === "resident" && (
            <Link to="/app/visitors/new">
              <Button className="mt-6">
                <Plus className="h-4 w-4" /> Create invite
              </Button>
            </Link>
          )}
        </MobileCard>
      ) : (
        <div className="space-y-3">
          {visitors.map((v) => (
            <MobileCard key={v.id} className="!p-4">
              <div className="flex items-start gap-3">
                <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-primary/15 text-gold">
                  <QrCode className="h-5 w-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-medium">{v.name}</span>
                    <Badge tone={v.status === "arrived" ? "success" : v.status === "exited" ? "muted" : "gold"}>
                      {v.status === "pending" ? "Awaiting" : v.status === "arrived" ? "On site" : "Exited"}
                    </Badge>
                  </div>
                  <div className="mt-2 font-mono text-lg tracking-[0.2em] text-gold">{v.code}</div>
                  <div className="mt-2 flex flex-wrap gap-3 text-xs text-muted-foreground">
                    <span className="inline-flex items-center gap-1">
                      <Phone className="h-3 w-3" /> {v.phone}
                    </span>
                    {v.vehicle && (
                      <span className="inline-flex items-center gap-1">
                        <Car className="h-3 w-3" /> {v.vehicle}
                      </span>
                    )}
                  </div>
                  <div className="mt-1 text-xs text-muted-foreground">
                    Unit {v.host_unit} · {timeAgo(v.created_at)}
                  </div>
                </div>
              </div>
              {role === "resident" && v.status !== "exited" && (
                <Link to="/app/visitors/new" className="mt-3 block text-center text-xs text-gold">
                  View QR on invite screen →
                </Link>
              )}
            </MobileCard>
          ))}
        </div>
      )}
    </AppShell>
  );
}
