import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { AdminCard, AdminShell, AdminTable } from "@/components/admin/AdminShell";
import { requirePlatformAdmin } from "@/lib/guards";
import { usePlatformSearchUsers } from "@/hooks/usePlatformAdmin";
import { Badge, Input, Label } from "@/components/AppShell";

export const Route = createFileRoute("/app/admin/users/")({
  beforeLoad: () => requirePlatformAdmin(),
  component: AdminUsers,
});

function AdminUsers() {
  const [query, setQuery] = useState("");
  const { data: users = [], isLoading } = usePlatformSearchUsers(query);

  return (
    <AdminShell
      title="Users"
      subtitle="Search accounts across all estates"
      breadcrumbs={[{ label: "Admin", to: "/app/admin" }, { label: "Users" }]}
    >
      <AdminCard className="mb-6">
        <Label>Search by name, email, or phone</Label>
        <Input
          className="mt-2"
          placeholder="e.g. richmond@example.com"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <p className="mt-2 text-xs text-muted-foreground">Enter at least 2 characters</p>
      </AdminCard>

      <AdminCard>
        <AdminTable>
          <thead>
            <tr className="border-b border-border text-xs uppercase tracking-wider text-muted-foreground">
              <th className="px-4 py-3">User</th>
              <th className="px-4 py-3">Memberships</th>
              <th className="px-4 py-3">Role</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody>
            {query.trim().length < 2 && (
              <tr>
                <td colSpan={4} className="px-4 py-8 text-muted-foreground">
                  Type to search…
                </td>
              </tr>
            )}
            {query.trim().length >= 2 && isLoading && (
              <tr>
                <td colSpan={4} className="px-4 py-8">
                  Loading…
                </td>
              </tr>
            )}
            {users.map((u) => (
              <tr key={u.user_id} className="border-b border-border/60">
                <td className="px-4 py-3">
                  <div className="font-medium">{u.full_name ?? "—"}</div>
                  <div className="text-xs text-muted-foreground">
                    {u.email ?? u.phone ?? u.user_id.slice(0, 8)}
                  </div>
                </td>
                <td className="px-4 py-3">{u.membership_count}</td>
                <td className="px-4 py-3">
                  {u.is_platform_admin ? (
                    <Badge tone="gold">Platform admin</Badge>
                  ) : (
                    <Badge tone="muted">User</Badge>
                  )}
                </td>
                <td className="px-4 py-3 text-right">
                  <Link
                    to="/app/admin/users/$userId"
                    params={{ userId: u.user_id }}
                    className="text-sm text-gold hover:underline"
                  >
                    View →
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </AdminTable>
      </AdminCard>
    </AdminShell>
  );
}
