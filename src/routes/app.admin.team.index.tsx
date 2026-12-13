import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { AdminCard, AdminShell, AdminTable } from "@/components/admin/AdminShell";
import { requirePlatformAdmin } from "@/lib/guards";
import { usePlatformAdmins, usePlatformSetAdmin } from "@/hooks/usePlatformAdmin";
import { Button, Input, Label } from "@/components/AppShell";

export const Route = createFileRoute("/app/admin/team/")({
  beforeLoad: () => requirePlatformAdmin(),
  component: AdminTeam,
});

function AdminTeam() {
  const { data: admins = [], isLoading } = usePlatformAdmins();
  const setAdmin = usePlatformSetAdmin();
  const [email, setEmail] = useState("");
  const [msg, setMsg] = useState<string | null>(null);

  const grant = async () => {
    try {
      await setAdmin.mutateAsync({ email, grant: true });
      setEmail("");
      setMsg("Admin access granted.");
      setTimeout(() => setMsg(null), 3000);
    } catch (e) {
      setMsg((e as Error).message);
    }
  };

  return (
    <AdminShell
      title="Platform team"
      subtitle="Users with full platform administration access"
      breadcrumbs={[{ label: "Admin", to: "/app/admin" }, { label: "Team" }]}
    >
      {msg && <div className="mb-4 rounded-xl bg-primary/10 p-3 text-sm hairline">{msg}</div>}

      <AdminCard className="mb-6 max-w-md">
        <h2 className="font-display text-xl">Grant admin</h2>
        <p className="mt-1 text-xs text-muted-foreground">User must already have signed up.</p>
        <div className="mt-4 flex gap-2">
          <Input
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="admin@estate.com"
            className="flex-1"
          />
          <Button onClick={grant} disabled={!email.trim() || setAdmin.isPending}>
            Grant
          </Button>
        </div>
      </AdminCard>

      <AdminCard>
        <AdminTable>
          <thead>
            <tr className="border-b border-border text-xs uppercase text-muted-foreground">
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Email</th>
              <th className="px-4 py-3">Since</th>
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
            {admins.map((a) => (
              <tr key={a.user_id} className="border-b border-border/60">
                <td className="px-4 py-3 font-medium">{a.full_name ?? "—"}</td>
                <td className="px-4 py-3 text-sm">{a.email ?? "—"}</td>
                <td className="px-4 py-3 text-xs text-muted-foreground">
                  {new Date(a.created_at).toLocaleDateString()}
                </td>
              </tr>
            ))}
          </tbody>
        </AdminTable>
      </AdminCard>
    </AdminShell>
  );
}
