import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { AppShell, Card, Button, Badge, Input, Label } from "@/components/AppShell";
import { requireGovernanceModule } from "@/lib/guards";
import {
  useAddAgendaItem,
  useCanManageGovernance,
  useCreateActionItem,
  useMeeting,
  useMeetingActionItems,
  useMeetingAgenda,
  useMeetingMinutes,
  useSaveMeetingMinutes,
  useUpdateActionItemStatus,
  useUpdateMeeting,
} from "@/hooks/useGovernance";
import { CADENCE_LABELS, formatMeetingWhen, MEETING_STATUS_LABELS } from "@/lib/governance";
import { ExternalLink, Video } from "lucide-react";

export const Route = createFileRoute("/app/governance/meetings/$meetingId")({
  beforeLoad: () => requireGovernanceModule(),
  component: MeetingDetailPage,
});

function MeetingDetailPage() {
  const { meetingId } = Route.useParams();
  const { canManage } = useCanManageGovernance();
  const { data: meeting, isLoading } = useMeeting(meetingId);
  const { data: agenda = [] } = useMeetingAgenda(meetingId);
  const { data: minutes } = useMeetingMinutes(meetingId);
  const { data: actionItems = [] } = useMeetingActionItems(meetingId);

  const updateMeeting = useUpdateMeeting();
  const addAgenda = useAddAgendaItem();
  const saveMinutes = useSaveMeetingMinutes();
  const createAction = useCreateActionItem();
  const updateAction = useUpdateActionItemStatus();

  const [agendaTitle, setAgendaTitle] = useState("");
  const [minutesText, setMinutesText] = useState("");
  const [actionTitle, setActionTitle] = useState("");
  const [initializedMinutes, setInitializedMinutes] = useState(false);

  useEffect(() => {
    if (minutes && !initializedMinutes) {
      setMinutesText(minutes.content);
      setInitializedMinutes(true);
    }
  }, [minutes, initializedMinutes]);

  if (isLoading) {
    return (
      <AppShell title="Meeting" subtitle="Loading…">
        <Card className="!p-8 text-center text-sm text-muted-foreground">Loading…</Card>
      </AppShell>
    );
  }

  if (!meeting) {
    return (
      <AppShell title="Meeting not found">
        <Link to="/app/governance">
          <Button variant="outline">Back to governance</Button>
        </Link>
      </AppShell>
    );
  }

  const addAgendaItem = async () => {
    if (!agendaTitle.trim()) return;
    await addAgenda.mutateAsync({ meetingId, title: agendaTitle, sortOrder: agenda.length });
    setAgendaTitle("");
  };

  const saveMinutesDraft = async (publish?: boolean) => {
    await saveMinutes.mutateAsync({ meetingId, content: minutesText, publish });
  };

  const addAction = async () => {
    if (!actionTitle.trim()) return;
    await createAction.mutateAsync({ meetingId, title: actionTitle });
    setActionTitle("");
  };

  return (
    <AppShell
      title={meeting.title}
      subtitle={`${formatMeetingWhen(meeting.scheduled_at)} · ${CADENCE_LABELS[meeting.cadence]}`}
      actions={
        <Link to="/app/governance">
          <Button variant="outline">Back</Button>
        </Link>
      }
    >
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={meeting.status === "completed" ? "success" : "gold"}>
              {MEETING_STATUS_LABELS[meeting.status]}
            </Badge>
            {meeting.governance_roles && <Badge tone="muted">{meeting.governance_roles.title}</Badge>}
          </div>

          {meeting.agenda_notes && (
            <p className="mt-4 text-sm text-muted-foreground">{meeting.agenda_notes}</p>
          )}

          <div className="mt-4 flex flex-wrap gap-3 text-sm">
            {meeting.location && <span>📍 {meeting.location}</span>}
            {meeting.meeting_link && (
              <a
                href={meeting.meeting_link}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-gold hover:underline"
              >
                <Video className="h-4 w-4" /> Join video call
                <ExternalLink className="h-3 w-3" />
              </a>
            )}
          </div>

          {canManage && meeting.status === "scheduled" && (
            <div className="mt-4 flex flex-wrap gap-2">
              <Button variant="outline" onClick={() => updateMeeting.mutate({ id: meetingId, status: "in_progress" })}>
                Start meeting
              </Button>
              <Button variant="outline" onClick={() => updateMeeting.mutate({ id: meetingId, status: "completed" })}>
                Mark completed
              </Button>
              <Button variant="ghost" onClick={() => updateMeeting.mutate({ id: meetingId, status: "cancelled" })}>
                Cancel
              </Button>
            </div>
          )}
        </Card>

        <Card>
          <h2 className="text-lg">Details</h2>
          <dl className="mt-3 space-y-2 text-sm">
            <div>
              <dt className="text-xs uppercase text-muted-foreground">Duration</dt>
              <dd>{meeting.duration_minutes} minutes</dd>
            </div>
            <div>
              <dt className="text-xs uppercase text-muted-foreground">Cadence</dt>
              <dd>{CADENCE_LABELS[meeting.cadence]}</dd>
            </div>
          </dl>
        </Card>
      </div>

      <Card className="mt-6">
        <h2 className="text-lg">Agenda</h2>
        <ul className="mt-4 space-y-2">
          {agenda.length === 0 ? (
            <li className="text-sm text-muted-foreground">No agenda items yet.</li>
          ) : (
            agenda.map((item, i) => (
              <li key={item.id} className="rounded-xl bg-background/50 px-4 py-3 text-sm hairline">
                <span className="font-medium">
                  {i + 1}. {item.title}
                </span>
                {item.description && <p className="mt-1 text-muted-foreground">{item.description}</p>}
              </li>
            ))
          )}
        </ul>
        {canManage && (
          <div className="mt-4 flex gap-2">
            <Input
              value={agendaTitle}
              onChange={(e) => setAgendaTitle(e.target.value)}
              placeholder="Add agenda item…"
              className="flex-1"
            />
            <Button onClick={addAgendaItem} disabled={!agendaTitle.trim() || addAgenda.isPending}>
              Add
            </Button>
          </div>
        )}
      </Card>

      <Card className="mt-6">
        <div className="flex items-center justify-between">
          <h2 className="text-lg">Minutes</h2>
          {minutes?.published_at && <Badge tone="success">Published</Badge>}
        </div>
        {canManage ? (
          <>
            <textarea
              value={minutesText}
              onChange={(e) => setMinutesText(e.target.value)}
              rows={6}
              className="mt-4 w-full rounded-xl border border-border bg-background/60 px-4 py-2.5 text-sm"
              placeholder="Record decisions and discussion points…"
            />
            <div className="mt-3 flex gap-2">
              <Button variant="outline" onClick={() => saveMinutesDraft(false)} disabled={saveMinutes.isPending}>
                Save draft
              </Button>
              <Button onClick={() => saveMinutesDraft(true)} disabled={saveMinutes.isPending || !minutesText.trim()}>
                Publish minutes
              </Button>
            </div>
          </>
        ) : minutes?.published_at ? (
          <p className="mt-4 whitespace-pre-wrap text-sm">{minutes.content}</p>
        ) : (
          <p className="mt-4 text-sm text-muted-foreground">Minutes not published yet.</p>
        )}
      </Card>

      <Card className="mt-6">
        <h2 className="text-lg">Action items</h2>
        <ul className="mt-4 space-y-2">
          {actionItems.length === 0 ? (
            <li className="text-sm text-muted-foreground">No action items.</li>
          ) : (
            actionItems.map((a) => (
              <li key={a.id} className="flex flex-wrap items-center gap-2 rounded-xl bg-background/50 px-4 py-3 text-sm hairline">
                <Badge tone={a.status === "done" ? "success" : a.status === "in_progress" ? "gold" : "muted"}>
                  {a.status.replace("_", " ")}
                </Badge>
                <span className="flex-1">{a.title}</span>
                {a.status !== "done" && (
                  <Button
                    variant="outline"
                    className="!px-2 !py-1 text-xs"
                    onClick={() => updateAction.mutate({ id: a.id, status: "done", meetingId })}
                  >
                    Done
                  </Button>
                )}
              </li>
            ))
          )}
        </ul>
        {canManage && (
          <div className="mt-4 flex gap-2">
            <Input
              value={actionTitle}
              onChange={(e) => setActionTitle(e.target.value)}
              placeholder="New action item…"
              className="flex-1"
            />
            <Button onClick={addAction} disabled={!actionTitle.trim() || createAction.isPending}>
              Add
            </Button>
          </div>
        )}
      </Card>
    </AppShell>
  );
}
