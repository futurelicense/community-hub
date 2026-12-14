import { LoadingRows } from "@/components/states";
import { createFileRoute, Link } from "@tanstack/react-router";
import { AppShell, Card, Button, Badge } from "@/components/AppShell";
import { requireGovernanceModule } from "@/lib/guards";
import { useAuth } from "@/contexts/AuthContext";
import {
  useCanManageGovernance,
  useMeetings,
  useMeetingActionItems,
  useMyGovernanceRoles,
  useSeedGovernanceRoles,
} from "@/hooks/useGovernance";
import { useMyAssignedComplaints } from "@/hooks/useComplaints";
import { CADENCE_LABELS, formatMeetingWhen, MEETING_STATUS_LABELS } from "@/lib/governance";
import { ArrowRight, Calendar, Gavel, MessageSquare, Plus, Users } from "lucide-react";

export const Route = createFileRoute("/app/governance/")({
  beforeLoad: () => requireGovernanceModule(),
  component: GovernanceHome,
});

function GovernanceHome() {
  const { estate, role } = useAuth();
  const { canManageMeetings, canManageRoles } = useCanManageGovernance();
  const { data: meetings = [], isLoading } = useMeetings();
  const { data: actionItems = [] } = useMeetingActionItems();
  const myRoles = useMyGovernanceRoles();
  const assignedComplaints = useMyAssignedComplaints();
  const seedRoles = useSeedGovernanceRoles();

  const upcoming = meetings
    .filter((m) => m.status === "scheduled" && new Date(m.scheduled_at) >= new Date())
    .sort((a, b) => new Date(a.scheduled_at).getTime() - new Date(b.scheduled_at).getTime())
    .slice(0, 5);

  const myOpenActions = actionItems
    .filter((a) => a.status !== "done" && a.status !== "cancelled")
    .slice(0, 5);

  return (
    <AppShell
      title="Governance"
      subtitle={`${estate?.name ?? "Estate"} · meetings & leadership`}
      actions={
        canManageMeetings ? (
          <Link to="/app/governance/meetings/new">
            <Button>
              <Plus className="h-4 w-4" /> Schedule meeting
            </Button>
          </Link>
        ) : null
      }
    >
      {myRoles.length > 0 && (
        <Card className="mb-6 !p-5">
          <div className="flex items-center gap-2 text-sm font-medium">
            <Users className="h-4 w-4 text-gold" />
            Your leadership roles
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {myRoles.map((a) => (
              <Badge key={a.id} tone="gold">
                {a.governance_roles?.title}
                {a.governance_roles?.block_label ? ` · ${a.governance_roles.block_label}` : ""}
              </Badge>
            ))}
          </div>
        </Card>
      )}

      {assignedComplaints.length > 0 && (
        <Card className="mb-6 !p-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="text-sm font-medium">Complaints assigned to you</div>
              <p className="mt-1 text-xs text-muted-foreground">
                {assignedComplaints.length} open item{assignedComplaints.length === 1 ? "" : "s"}{" "}
                routed to your portfolio
              </p>
            </div>
            <Link to="/app/complaints">
              <Button variant="outline">Review</Button>
            </Link>
          </div>
        </Card>
      )}

      <div className="grid gap-4 md:grid-cols-3">
        <Card className="lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg">Upcoming meetings</h2>
            <Calendar className="h-4 w-4 text-gold" />
          </div>
          {isLoading ? (
            <LoadingRows rows={2} />
          ) : upcoming.length === 0 ? (
            <div className="rounded-xl bg-background/50 p-8 text-center hairline">
              <Calendar className="mx-auto h-8 w-8 text-muted-foreground" />
              <p className="mt-3 text-sm text-muted-foreground">No upcoming meetings scheduled.</p>
              {canManageMeetings && (
                <Link to="/app/governance/meetings/new" className="mt-4 inline-block">
                  <Button variant="outline">Schedule first meeting</Button>
                </Link>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              {upcoming.map((m) => (
                <Link
                  key={m.id}
                  to="/app/governance/meetings/$meetingId"
                  params={{ meetingId: m.id }}
                  className="flex items-center gap-3 rounded-xl bg-background/50 p-4 hairline transition hover:border-primary/40"
                >
                  <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-primary/15 text-gold">
                    <Calendar className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="font-medium">{m.title}</div>
                    <div className="text-xs text-muted-foreground">
                      {formatMeetingWhen(m.scheduled_at)} · {CADENCE_LABELS[m.cadence]}
                    </div>
                  </div>
                  <Badge tone="muted">{MEETING_STATUS_LABELS[m.status]}</Badge>
                  <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground" />
                </Link>
              ))}
            </div>
          )}
        </Card>

        <Card>
          <h2 className="text-lg">Quick links</h2>
          <div className="mt-4 space-y-2">
            {canManageRoles && (
              <Link
                to="/app/governance/roles"
                className="flex items-center gap-3 rounded-xl hairline bg-background/60 p-3 text-sm hover:text-gold"
              >
                <Gavel className="h-4 w-4" />
                Leadership roles
                <ArrowRight className="ml-auto h-3 w-3" />
              </Link>
            )}
            <Link
              to="/app/governance/chat"
              className="flex items-center gap-3 rounded-xl hairline bg-background/60 p-3 text-sm hover:text-gold"
            >
              <MessageSquare className="h-4 w-4" />
              Committee chat
              <ArrowRight className="ml-auto h-3 w-3" />
            </Link>
          </div>
          {/* Seeding the default committee is an estate-manager action in the database. */}
          {role === "manager" && (
            <Button
              variant="outline"
              className="mt-4 w-full"
              onClick={() => seedRoles.mutate()}
              disabled={seedRoles.isPending}
            >
              Seed default roles
            </Button>
          )}
        </Card>
      </div>

      {myOpenActions.length > 0 && (
        <Card className="mt-6">
          <h2 className="text-lg">Open action items</h2>
          <ul className="mt-4 divide-y divide-border">
            {myOpenActions.map((a) => (
              <li key={a.id} className="flex items-center gap-3 py-3 text-sm">
                <Badge tone={a.status === "in_progress" ? "gold" : "muted"}>
                  {a.status.replace("_", " ")}
                </Badge>
                <span className="flex-1">{a.title}</span>
                <Link
                  to="/app/governance/meetings/$meetingId"
                  params={{ meetingId: a.meeting_id }}
                  className="text-xs text-gold"
                >
                  View meeting
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      )}

      {meetings.length > 0 && (
        <Card className="mt-6">
          <h2 className="mb-4 text-lg">All meetings</h2>
          <div className="space-y-2">
            {meetings.slice(0, 10).map((m) => (
              <Link
                key={m.id}
                to="/app/governance/meetings/$meetingId"
                params={{ meetingId: m.id }}
                className="flex items-center justify-between rounded-xl px-3 py-2 text-sm hover:bg-background/60"
              >
                <span>{m.title}</span>
                <span className="text-xs text-muted-foreground">
                  {formatMeetingWhen(m.scheduled_at)}
                </span>
              </Link>
            ))}
          </div>
        </Card>
      )}
    </AppShell>
  );
}
