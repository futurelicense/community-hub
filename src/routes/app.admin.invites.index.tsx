import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { AdminCard, AdminShell, AdminTable } from "@/components/admin/AdminShell";
import { requirePlatformAdmin } from "@/lib/guards";
import {
  usePlatformCreateInvite,
  usePlatformEstates,
  usePlatformInvites,
} from "@/hooks/usePlatformAdmin";
import type { MemberRole } from "@/lib/supabase/database.types";
import { Badge, Button, Input, Label } from "@/components/AppShell";

export const Route = createFileRoute("/app/admin/invites/")({
  beforeLoad: () => requirePlatformAdmin(),
  component: AdminInvites,
});

function AdminInvites() {
  const [estateId, setEstateId] = useState("");
  const { data: estates = [] } = usePlatformEstates();
  const { data: invites = [], isLoading } = usePlatformInvites(estateId);
  const createInvite = usePlatformCreateInvite();
  const [code, setCode] = useState("");
  const [role, setRole] = useState<MemberRole>("resident");
  const [msg, setMsg] = useState<string | null>(null);

  const submit = async () => {
    if (!estateId || !code) return;
    try {
      await createInvite.mutateAsync({ estateId, code, role, maxUses: 100 });
      setCode("");
      setMsg("Invite created.");
      setTimeout(() => setMsg(null), 3000);
    } catch (e) {
      setMsg((e as Error).message);
    }
  };

  return (
    <AdminShell
      title="Invites"
      subtitle="Onboarding codes for residents, guards, and managers"
      breadcrumbs={[{ label: "Admin", to: "/app/admin" }, { label: "Invites" }]}
    >
      {msg && <div className="mb-4 rounded-xl bg-primary/10 p-3 text-sm hairline">{msg}</div>}

      <div className="grid gap-6 md:grid-cols-2">
        <AdminCard>
          <h2 className="font-display text-xl">Create invite</h2>
          <div className="mt-4 grid gap-3">
            <div>
              <Label>Estate</Label>
              <select
                className="mt-1 w-full rounded-xl border border-border bg-background/60 px-3 py-2.5 text-sm"
                value={estateId}
                onChange={(e) => setEstateId(e.target.value)}
              >
                <option value="">Select estate</option>
                {estates.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <Label>Code</Label>
              <Input
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                placeholder="VH-9421"
              />
            </div>
            <div>
              <Label>Role</Label>
              <select
                className="mt-1 w-full rounded-xl border border-border bg-background/60 px-3 py-2.5 text-sm capitalize"
                value={role}
                onChange={(e) => setRole(e.target.value as MemberRole)}
              >
                <option value="resident">Resident</option>
                <option value="guard">Guard</option>
                <option value="manager">Manager</option>
              </select>
            </div>
            <Button onClick={submit} disabled={!estateId || !code || createInvite.isPending}>
              Create invite
            </Button>
          </div>
        </AdminCard>

        <AdminCard>
          <h2 className="font-display text-xl">Active invites</h2>
          <AdminTable>
            <thead>
              <tr className="border-b border-border text-xs uppercase text-muted-foreground">
                <th className="px-4 py-3">Code</th>
                <th className="px-4 py-3">Estate</th>
                <th className="px-4 py-3">Uses</th>
              </tr>
            </thead>
            <tbody>
              {isLoading && (
                <tr>
                  <td colSpan={3} className="px-4 py-8">
                    Loading…
                  </td>
                </tr>
              )}
              {invites.map((inv) => (
                <tr key={inv.id} className="border-b border-border/60">
                  <td className="px-4 py-3">
                    <span className="font-mono text-gold">{inv.code}</span>
                    <span className="ml-2">
                      <Badge tone="muted">{inv.role}</Badge>
                    </span>
                  </td>
                  <td className="px-4 py-3 text-sm">{inv.estate_name}</td>
                  <td className="px-4 py-3 text-sm">
                    {inv.uses_count}/{inv.max_uses}
                  </td>
                </tr>
              ))}
            </tbody>
          </AdminTable>
        </AdminCard>
      </div>
    </AdminShell>
  );
}
