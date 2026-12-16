import { LoadingRows } from "@/components/states";
import { Modal } from "@/components/Modal";
import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { AppShell, Card, Button, Input, Label, Badge, Select } from "@/components/AppShell";
import { timeAgo } from "@/lib/format";
import { Megaphone, Plus } from "lucide-react";
import { requireMembership } from "@/lib/guards";
import { useAuth } from "@/contexts/AuthContext";
import { useComplaints, useCreateComplaint, useUpdateComplaintStatus } from "@/hooks/useComplaints";
import { useMyGovernanceRoles } from "@/hooks/useGovernance";
import { COMPLAINT_CATEGORIES, complaintRouteLabel } from "@/lib/complaint-routing";

export const Route = createFileRoute("/app/complaints/")({
  beforeLoad: () => requireMembership(),
  component: ComplaintsPage,
});

function ComplaintsPage() {
  const { role, membership } = useAuth();
  const myRoles = useMyGovernanceRoles();
  const myRoleIds = useMemo(() => new Set(myRoles.map((r) => r.governance_role_id)), [myRoles]);
  const { data: complaints = [], isLoading, error } = useComplaints();
  const createComplaint = useCreateComplaint();
  const updateStatus = useUpdateComplaintStatus();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("general");

  const isManager = role === "manager";

  const canHandle = (c: (typeof complaints)[0]) => {
    if (isManager) return true;
    if (c.assigned_member_id === membership?.id) return true;
    if (c.assigned_governance_role_id && myRoleIds.has(c.assigned_governance_role_id)) return true;
    return false;
  };

  const submit = async () => {
    try {
      await createComplaint.mutateAsync({ title, description, category });
      setOpen(false);
      setTitle("");
      setDescription("");
      setCategory("general");
    } catch {
      // Keep the form and show the mutation error for retry.
    }
  };

  return (
    <AppShell
      title="Complaints"
      subtitle={
        isManager
          ? "Review issues — auto-routed to portfolio heads."
          : "Report issues privately — only you and the person handling it can see them."
      }
      actions={
        !isManager ? (
          <Button onClick={() => setOpen(true)}>
            <Plus className="h-4 w-4" /> New complaint
          </Button>
        ) : null
      }
    >
      {(error || createComplaint.error || updateStatus.error) && (
        <p role="alert" className="mb-4 text-sm text-destructive">
          {(error || createComplaint.error || updateStatus.error)?.message}
        </p>
      )}
      {isLoading ? (
        <LoadingRows rows={3} />
      ) : complaints.length === 0 ? (
        <Card className="!p-12 text-center">
          <Megaphone className="mx-auto h-10 w-10 text-gold" />
          <h2 className="mt-4 font-display text-2xl">No complaints yet</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            {isManager
              ? "Residents can submit complaints — they route to Security Lead, Treasurer, Block Head, etc."
              : "Tap New complaint to report an issue."}
          </p>
        </Card>
      ) : (
        <div className="space-y-3">
          {complaints.map((c) => (
            <Card key={c.id} className="!p-4">
              <div className="flex flex-wrap items-start gap-3">
                <div className="flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-medium">{c.title}</span>
                    <Badge
                      tone={
                        c.status === "resolved"
                          ? "success"
                          : c.status === "in_progress"
                            ? "gold"
                            : "danger"
                      }
                    >
                      {c.status.replace("_", " ")}
                    </Badge>
                  </div>
                  <p className="mt-1 text-sm text-muted-foreground">{c.description}</p>
                  <p className="mt-2 text-xs text-muted-foreground capitalize">
                    {c.category} · {timeAgo(c.created_at)}
                  </p>
                  <p className="mt-1 text-xs text-gold">
                    Routed to {c.assigned_role?.title ?? complaintRouteLabel(c.category)}
                    {c.assignee?.full_name ? ` · ${c.assignee.full_name}` : ""}
                    {!c.assignee?.full_name && c.assigned_role ? " (awaiting assignee)" : ""}
                  </p>
                </div>
                {canHandle(c) && c.status !== "resolved" && (
                  <div className="flex flex-wrap gap-2">
                    {c.status === "open" && (
                      <Button
                        variant="outline"
                        disabled={updateStatus.isPending}
                        onClick={() => updateStatus.mutate({ id: c.id, status: "in_progress" })}
                      >
                        In progress
                      </Button>
                    )}
                    <Button
                      disabled={updateStatus.isPending}
                      onClick={() => updateStatus.mutate({ id: c.id, status: "resolved" })}
                    >
                      Resolve
                    </Button>
                  </div>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}

      {open && (
        <Modal
          open
          onOpenChange={(next) => {
            if (!next) setOpen(false);
          }}
          title="New complaint"
        >
          <div className="mt-4 grid gap-4">
            <div>
              <Label>Title</Label>
              <Input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Brief summary"
              />
            </div>
            <div>
              <Label>Category</Label>
              <Select value={category} onChange={(e) => setCategory(e.target.value)}>
                {COMPLAINT_CATEGORIES.map((cat) => (
                  <option key={cat.value} value={cat.value}>
                    {cat.label} → {cat.routedTo}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label>Description</Label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={4}
                className="w-full rounded-xl border border-border bg-background/60 px-4 py-2.5 text-sm"
              />
            </div>
          </div>
          <div className="mt-5 flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={submit}
              disabled={!title.trim() || !description.trim() || createComplaint.isPending}
            >
              Submit
            </Button>
          </div>
        </Modal>
      )}
    </AppShell>
  );
}
