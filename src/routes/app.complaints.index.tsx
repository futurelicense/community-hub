import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { AppShell, Card, Button, Input, Label, Badge } from "@/components/AppShell";
import { timeAgo } from "@/lib/format";
import { Megaphone, Plus } from "lucide-react";
import { requireMembership } from "@/lib/guards";
import { useAuth } from "@/contexts/AuthContext";
import { useComplaints, useCreateComplaint, useUpdateComplaintStatus } from "@/hooks/useComplaints";

export const Route = createFileRoute("/app/complaints/")({
  beforeLoad: () => requireMembership(),
  component: ComplaintsPage,
});

function ComplaintsPage() {
  const { role } = useAuth();
  const { data: complaints = [], isLoading } = useComplaints();
  const createComplaint = useCreateComplaint();
  const updateStatus = useUpdateComplaintStatus();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("general");

  const isManager = role === "manager";

  const submit = async () => {
    await createComplaint.mutateAsync({ title, description, category });
    setOpen(false);
    setTitle("");
    setDescription("");
  };

  return (
    <AppShell
      title="Complaints"
      subtitle={isManager ? "Review and resolve resident issues." : "Report issues to estate management."}
      actions={
        !isManager ? (
          <Button onClick={() => setOpen(true)}>
            <Plus className="h-4 w-4" /> New complaint
          </Button>
        ) : null
      }
    >
      {isLoading ? (
        <Card className="!p-8 text-center text-sm text-muted-foreground">Loading…</Card>
      ) : complaints.length === 0 ? (
        <Card className="!p-12 text-center">
          <Megaphone className="mx-auto h-10 w-10 text-gold" />
          <h2 className="mt-4 font-display text-2xl">No complaints yet</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            {isManager ? "Residents can submit complaints from their dashboard." : "Tap New complaint to report an issue."}
          </p>
        </Card>
      ) : (
        <div className="space-y-3">
          {complaints.map((c) => (
            <Card key={c.id} className="!p-4">
              <div className="flex flex-wrap items-start gap-3">
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-medium">{c.title}</span>
                    <Badge tone={c.status === "resolved" ? "success" : c.status === "in_progress" ? "gold" : "danger"}>
                      {c.status.replace("_", " ")}
                    </Badge>
                  </div>
                  <p className="mt-1 text-sm text-muted-foreground">{c.description}</p>
                  <p className="mt-2 text-xs text-muted-foreground capitalize">
                    {c.category} · {timeAgo(c.created_at)}
                  </p>
                </div>
                {isManager && c.status !== "resolved" && (
                  <div className="flex flex-wrap gap-2">
                    {c.status === "open" && (
                      <Button variant="outline" onClick={() => updateStatus.mutate({ id: c.id, status: "in_progress" })}>
                        In progress
                      </Button>
                    )}
                    <Button onClick={() => updateStatus.mutate({ id: c.id, status: "resolved" })}>Resolve</Button>
                  </div>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}

      {open && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-background/70 backdrop-blur-sm p-4" onClick={() => setOpen(false)}>
          <Card className="w-full max-w-md" >
            <div onClick={(e) => e.stopPropagation()}>
              <h3 className="font-display text-2xl">New complaint</h3>
              <div className="mt-4 grid gap-4">
                <div>
                  <Label>Title</Label>
                  <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Brief summary" />
                </div>
                <div>
                  <Label>Category</Label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full rounded-xl border border-border bg-background/60 px-3 py-2.5 text-sm"
                  >
                    <option value="general">General</option>
                    <option value="maintenance">Maintenance</option>
                    <option value="security">Security</option>
                    <option value="noise">Noise</option>
                    <option value="billing">Billing</option>
                  </select>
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
                <Button onClick={submit} disabled={!title.trim() || !description.trim() || createComplaint.isPending}>
                  Submit
                </Button>
              </div>
            </div>
          </Card>
        </div>
      )}
    </AppShell>
  );
}
