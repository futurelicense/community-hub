import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { AppShell, Card, Button, Input, Label } from "@/components/AppShell";
import { requireGovernanceModule } from "@/lib/guards";
import {
  useCanManageGovernance,
  useCreateMeeting,
  useGovernanceRoles,
} from "@/hooks/useGovernance";
import type { MeetingCadence } from "@/lib/governance";

export const Route = createFileRoute("/app/governance/meetings/new")({
  beforeLoad: () => requireGovernanceModule(),
  component: NewMeetingPage,
});

function NewMeetingPage() {
  const navigate = useNavigate();
  const { canManage, isLoading: permLoading } = useCanManageGovernance();
  const { data: roles = [] } = useGovernanceRoles();
  const createMeeting = useCreateMeeting();

  const [title, setTitle] = useState("");
  const [cadence, setCadence] = useState<MeetingCadence>("monthly");
  const [scheduledAt, setScheduledAt] = useState("");
  const [durationMinutes, setDurationMinutes] = useState("60");
  const [location, setLocation] = useState("");
  const [meetingLink, setMeetingLink] = useState("");
  const [governanceRoleId, setGovernanceRoleId] = useState("");
  const [agendaNotes, setAgendaNotes] = useState("");
  const [remind24h, setRemind24h] = useState(true);
  const [remind1h, setRemind1h] = useState(true);

  useEffect(() => {
    if (!permLoading && !canManage) navigate({ to: "/app/governance" });
  }, [canManage, permLoading, navigate]);

  const submit = async () => {
    const id = await createMeeting.mutateAsync({
      title,
      cadence,
      scheduledAt: new Date(scheduledAt).toISOString(),
      durationMinutes: Number(durationMinutes) || 60,
      location: location || undefined,
      meetingLink: meetingLink || undefined,
      governanceRoleId: governanceRoleId || undefined,
      agendaNotes: agendaNotes || undefined,
      remind24h,
      remind1h,
    });
    navigate({ to: "/app/governance/meetings/$meetingId", params: { meetingId: id } });
  };

  if (permLoading || !canManage) return null;

  return (
    <AppShell
      title="Schedule meeting"
      subtitle="Weekly, monthly, or quarterly estate meeting"
      actions={
        <Link to="/app/governance">
          <Button variant="outline">Cancel</Button>
        </Link>
      }
    >
      <Card className="mx-auto max-w-xl">
        <div className="grid gap-4">
          <div>
            <Label>Title</Label>
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Monthly residents meeting"
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label>Cadence</Label>
              <select
                value={cadence}
                onChange={(e) => setCadence(e.target.value as MeetingCadence)}
                className="w-full rounded-xl border border-border bg-background/60 px-3 py-2.5 text-sm"
              >
                <option value="weekly">Weekly</option>
                <option value="monthly">Monthly</option>
                <option value="quarterly">Quarterly</option>
                <option value="one_off">One-off</option>
              </select>
            </div>
            <div>
              <Label>Duration (minutes)</Label>
              <Input
                type="number"
                min={15}
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(e.target.value)}
              />
            </div>
          </div>
          <div>
            <Label>Date & time</Label>
            <Input
              type="datetime-local"
              value={scheduledAt}
              onChange={(e) => setScheduledAt(e.target.value)}
            />
          </div>
          <div>
            <Label>Committee (optional)</Label>
            <select
              value={governanceRoleId}
              onChange={(e) => setGovernanceRoleId(e.target.value)}
              className="w-full rounded-xl border border-border bg-background/60 px-3 py-2.5 text-sm"
            >
              <option value="">Estate-wide</option>
              {roles.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.title}
                </option>
              ))}
            </select>
          </div>
          <div>
            <Label>Location</Label>
            <Input
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Clubhouse / Block A"
            />
          </div>
          <div>
            <Label>Zoom / Meet link</Label>
            <Input
              value={meetingLink}
              onChange={(e) => setMeetingLink(e.target.value)}
              placeholder="https://zoom.us/j/..."
            />
          </div>
          <div>
            <Label>Agenda notes</Label>
            <textarea
              value={agendaNotes}
              onChange={(e) => setAgendaNotes(e.target.value)}
              rows={4}
              className="w-full rounded-xl border border-border bg-background/60 px-4 py-2.5 text-sm"
              placeholder="Key topics for this meeting…"
            />
          </div>
          <div className="rounded-xl bg-background/50 p-4 hairline">
            <div className="text-sm font-medium">In-app reminders</div>
            <p className="mt-1 text-xs text-muted-foreground">
              Residents get notified in the bell icon — schedule a cron job for 24h/1h reminders
              (see SUPABASE.md).
            </p>
            <label className="mt-3 flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={remind24h}
                onChange={(e) => setRemind24h(e.target.checked)}
              />
              Remind 24 hours before
            </label>
            <label className="mt-2 flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={remind1h}
                onChange={(e) => setRemind1h(e.target.checked)}
              />
              Remind 1 hour before
            </label>
          </div>
        </div>
        <div className="mt-6 flex justify-end">
          <Button
            onClick={submit}
            disabled={!title.trim() || !scheduledAt || createMeeting.isPending}
          >
            Create meeting
          </Button>
        </div>
      </Card>
    </AppShell>
  );
}
