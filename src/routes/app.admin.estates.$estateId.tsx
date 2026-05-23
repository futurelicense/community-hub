import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { AppShell, Card, Button, Input, Label, Badge } from "@/components/AppShell";
import { requirePlatformAdmin } from "@/lib/guards";
import {
  usePlatformAddMember,
  usePlatformAppointManager,
  usePlatformEstates,
  usePlatformMembers,
  usePlatformSetAdmin,
  usePlatformUpdateMember,
} from "@/hooks/usePlatformAdmin";
import type { MemberRole } from "@/lib/supabase/database.types";
import { ArrowLeft, UserPlus, Crown } from "lucide-react";

export const Route = createFileRoute("/app/admin/estates/$estateId")({
  beforeLoad: () => requirePlatformAdmin(),
  component: PlatformEstateMembers,
});

const ROLES: MemberRole[] = ["resident", "guard", "manager"];

function PlatformEstateMembers() {
  const { estateId } = Route.useParams();
  const { data: estates = [] } = usePlatformEstates();
  const estate = estates.find((e) => e.id === estateId);
  const { data: members = [], isLoading, error } = usePlatformMembers(estateId);
  const updateMember = usePlatformUpdateMember(estateId);
  const addMember = usePlatformAddMember(estateId);
  const appointManager = usePlatformAppointManager(estateId);
  const setAdmin = usePlatformSetAdmin();

  const [addEmail, setAddEmail] = useState("");
  const [addRole, setAddRole] = useState<MemberRole>("resident");
  const [addUnit, setAddUnit] = useState("");
  const [managerEmail, setManagerEmail] = useState("");
  const [msg, setMsg] = useState<string | null>(null);

  const flash = (text: string) => {
    setMsg(text);
    setTimeout(() => setMsg(null), 4000);
  };

  const onAdd = async () => {
    try {
      await addMember.mutateAsync({ email: addEmail, role: addRole, unitLabel: addUnit });
      setAddEmail("");
      setAddUnit("");
      flash("Member added.");
    } catch (e) {
      flash((e as Error).message);
    }
  };

  const onAppointManager = async () => {
    try {
      await appointManager.mutateAsync({ email: managerEmail });
      setManagerEmail("");
      flash("Estate manager appointed.");
    } catch (e) {
      flash((e as Error).message);
    }
  };

  const onRoleChange = async (memberId: string, role: MemberRole) => {
    try {
      await updateMember.mutateAsync({ memberId, role });
      flash("Role updated.");
    } catch (e) {
      flash((e as Error).message);
    }
  };

  const onStatusToggle = async (memberId: string, current: string) => {
    try {
      await updateMember.mutateAsync({
        memberId,
        status: current === "active" ? "suspended" : "active",
      });
      flash(current === "active" ? "Member suspended." : "Member reactivated.");
    } catch (e) {
      flash((e as Error).message);
    }
  };

  const onGrantPlatformAdmin = async (email: string | null) => {
    if (!email) return;
    if (!confirm(`Grant platform admin to ${email}?`)) return;
    try {
      await setAdmin.mutateAsync({ email, grant: true });
      flash("Platform admin granted.");
    } catch (e) {
      flash((e as Error).message);
    }
  };

  return (
    <AppShell
      title={estate?.name ?? "Estate members"}
      subtitle={estate ? `${estate.slug} · manage managers, guards, and residents` : estateId}
      actions={
        <Link to="/app/admin" className="text-sm text-gold hover:underline inline-flex items-center gap-1">
          <ArrowLeft className="h-3.5 w-3.5" /> All estates
        </Link>
      }
    >
      {msg && <div className="mb-4 rounded-2xl bg-primary/10 p-3 text-sm hairline">{msg}</div>}
      {error && <div className="mb-4 rounded-2xl bg-destructive/10 p-3 text-sm text-destructive">{(error as Error).message}</div>}

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <div className="flex items-center gap-2">
            <Crown className="h-5 w-5 text-gold" />
            <h2 className="font-display text-xl">Appoint estate manager</h2>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">User must already have signed up.</p>
          <div className="mt-4 grid gap-3">
            <div>
              <Label>Email</Label>
              <Input value={managerEmail} onChange={(e) => setManagerEmail(e.target.value)} placeholder="manager@example.com" />
            </div>
            <Button onClick={onAppointManager} disabled={!managerEmail.trim() || appointManager.isPending}>
              Appoint manager
            </Button>
          </div>
        </Card>

        <Card>
          <div className="flex items-center gap-2">
            <UserPlus className="h-5 w-5 text-gold" />
            <h2 className="font-display text-xl">Add member</h2>
          </div>
          <div className="mt-4 grid gap-3">
            <div>
              <Label>Email</Label>
              <Input value={addEmail} onChange={(e) => setAddEmail(e.target.value)} placeholder="resident@example.com" />
            </div>
            <div>
              <Label>Role</Label>
              <select
                value={addRole}
                onChange={(e) => setAddRole(e.target.value as MemberRole)}
                className="w-full rounded-xl border border-border bg-background/60 px-4 py-2.5 text-sm"
              >
                <option value="resident">Resident</option>
                <option value="guard">Guard / Security</option>
              </select>
            </div>
            <div>
              <Label hint="Optional">Unit label</Label>
              <Input value={addUnit} onChange={(e) => setAddUnit(e.target.value)} placeholder="Block A · 12" />
            </div>
            <Button onClick={onAdd} disabled={!addEmail.trim() || addMember.isPending}>
              Add to estate
            </Button>
          </div>
        </Card>
      </div>

      <Card className="mt-6">
        <h2 className="font-display text-2xl">Members</h2>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead>
              <tr className="border-b border-border text-xs uppercase tracking-wider text-muted-foreground">
                <th className="pb-3 pr-4">Name</th>
                <th className="pb-3 pr-4">Email</th>
                <th className="pb-3 pr-4">Role</th>
                <th className="pb-3 pr-4">Unit</th>
                <th className="pb-3 pr-4">Status</th>
                <th className="pb-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {isLoading && (
                <tr>
                  <td colSpan={6} className="py-6 text-muted-foreground">
                    Loading…
                  </td>
                </tr>
              )}
              {!isLoading && members.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-6 text-muted-foreground">
                    No members in this estate.
                  </td>
                </tr>
              )}
              {members.map((m) => (
                <tr key={m.member_id} className="border-b border-border/60">
                  <td className="py-3 pr-4 font-medium">{m.full_name ?? "—"}</td>
                  <td className="py-3 pr-4 text-muted-foreground">{m.email ?? "—"}</td>
                  <td className="py-3 pr-4">
                    <select
                      value={m.role}
                      onChange={(e) => onRoleChange(m.member_id, e.target.value as MemberRole)}
                      disabled={updateMember.isPending}
                      className="rounded-lg border border-border bg-background/60 px-2 py-1 text-xs capitalize"
                    >
                      {ROLES.map((r) => (
                        <option key={r} value={r}>
                          {r}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="py-3 pr-4 text-muted-foreground">{m.unit_label ?? "—"}</td>
                  <td className="py-3 pr-4">
                    <Badge tone={m.status === "active" ? "success" : "danger"}>{m.status}</Badge>
                  </td>
                  <td className="py-3">
                    <div className="flex flex-wrap gap-2">
                      <Button
                        variant="outline"
                        className="!px-3 !py-1 text-xs"
                        onClick={() => onStatusToggle(m.member_id, m.status)}
                        disabled={updateMember.isPending}
                      >
                        {m.status === "active" ? "Suspend" : "Activate"}
                      </Button>
                      {m.email && (
                        <Button
                          variant="ghost"
                          className="!px-3 !py-1 text-xs"
                          onClick={() => onGrantPlatformAdmin(m.email)}
                          disabled={setAdmin.isPending}
                        >
                          Make platform admin
                        </Button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </AppShell>
  );
}
