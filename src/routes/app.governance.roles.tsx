import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { AppShell, Card, Button, Badge, Label, Input } from "@/components/AppShell";
import { requireGovernanceModule } from "@/lib/guards";
import {
  useAssignGovernanceRole,
  useCanManageGovernance,
  useGovernanceAssignments,
  useGovernanceMemberOptions,
  useGovernanceRoles,
  useSeedGovernanceRoles,
  useUnassignGovernanceRole,
} from "@/hooks/useGovernance";
import { SCOPE_LABELS } from "@/lib/governance";
import { Gavel, UserPlus } from "lucide-react";
import { Link, useNavigate } from "@tanstack/react-router";

export const Route = createFileRoute("/app/governance/roles")({
  beforeLoad: () => requireGovernanceModule(),
  component: GovernanceRolesPage,
});

function GovernanceRolesPage() {
  const navigate = useNavigate();
  const { canManage, isLoading: permLoading } = useCanManageGovernance();

  useEffect(() => {
    if (!permLoading && !canManage) navigate({ to: "/app/governance" });
  }, [canManage, permLoading, navigate]);

  if (permLoading || !canManage) return null;
  return <GovernanceRolesContent />;
}

function GovernanceRolesContent() {
  const { data: roles = [], isLoading } = useGovernanceRoles();
  const { data: assignments = [] } = useGovernanceAssignments();
  const { data: members = [] } = useGovernanceMemberOptions();
  const seedRoles = useSeedGovernanceRoles();
  const assignRole = useAssignGovernanceRole();
  const unassign = useUnassignGovernanceRole();
  const [pickRole, setPickRole] = useState<string | null>(null);
  const [memberId, setMemberId] = useState("");

  const assign = async () => {
    if (!pickRole || !memberId) return;
    await assignRole.mutateAsync({ governanceRoleId: pickRole, memberId });
    setPickRole(null);
    setMemberId("");
  };

  return (
    <AppShell
      title="Leadership roles"
      subtitle="Assign heads and chiefs to lead estate committees"
      actions={
        <Link to="/app/governance">
          <Button variant="outline">Back</Button>
        </Link>
      }
    >
      {roles.length === 0 && !isLoading && (
        <Card className="mb-6 !p-8 text-center">
          <Gavel className="mx-auto h-10 w-10 text-gold" />
          <h2 className="mt-4 font-display text-2xl">No roles yet</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Seed default roles (Chairman, Secretary, Treasurer, Security Lead, Block Head) to get
            started.
          </p>
          <Button
            className="mt-4"
            onClick={() => seedRoles.mutate()}
            disabled={seedRoles.isPending}
          >
            Seed default roles
          </Button>
        </Card>
      )}

      <div className="space-y-4">
        {roles.map((role) => {
          const roleAssignments = assignments.filter((a) => a.governance_role_id === role.id);
          return (
            <Card key={role.id} className="!p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-display text-xl">{role.title}</h3>
                    <Badge tone="muted">{SCOPE_LABELS[role.scope]}</Badge>
                  </div>
                  {role.description && (
                    <p className="mt-1 text-sm text-muted-foreground">{role.description}</p>
                  )}
                  {role.block_label && (
                    <p className="mt-1 text-xs text-muted-foreground">Block: {role.block_label}</p>
                  )}
                </div>
                <Button variant="outline" onClick={() => setPickRole(role.id)}>
                  <UserPlus className="h-4 w-4" /> Assign
                </Button>
              </div>

              <div className="mt-4 space-y-2">
                {roleAssignments.length === 0 ? (
                  <p className="text-xs text-muted-foreground">No one assigned yet.</p>
                ) : (
                  roleAssignments.map((a) => (
                    <div
                      key={a.id}
                      className="flex items-center justify-between rounded-xl bg-background/50 px-3 py-2 text-sm hairline"
                    >
                      <span>
                        {a.member?.full_name ?? "Member"}
                        {a.member?.unit_label ? ` · Unit ${a.member.unit_label}` : ""}
                      </span>
                      <Button
                        variant="ghost"
                        className="!px-2 !py-1 text-xs"
                        onClick={() => unassign.mutate(a.id)}
                      >
                        Remove
                      </Button>
                    </div>
                  ))
                )}
              </div>
            </Card>
          );
        })}
      </div>

      {pickRole && (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-background/70 backdrop-blur-sm p-4"
          onClick={() => setPickRole(null)}
        >
          <Card className="w-full max-w-md">
            <div onClick={(e) => e.stopPropagation()}>
              <h3 className="font-display text-2xl">Assign role</h3>
              <div className="mt-4">
                <Label>Resident</Label>
                <select
                  value={memberId}
                  onChange={(e) => setMemberId(e.target.value)}
                  className="w-full rounded-xl border border-border bg-background/60 px-3 py-2.5 text-sm"
                >
                  <option value="">Select member…</option>
                  {members.map((m) => (
                    <option key={m.member_id} value={m.member_id}>
                      {m.full_name ?? m.member_id.slice(0, 8)} · {m.unit_label ?? m.role}
                    </option>
                  ))}
                </select>
              </div>
              <div className="mt-5 flex justify-end gap-2">
                <Button variant="ghost" onClick={() => setPickRole(null)}>
                  Cancel
                </Button>
                <Button onClick={assign} disabled={!memberId || assignRole.isPending}>
                  Assign
                </Button>
              </div>
            </div>
          </Card>
        </div>
      )}
    </AppShell>
  );
}
