import { toast } from "sonner";
import { Modal } from "@/components/Modal";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { AdminCard, AdminShell, AdminTable } from "@/components/admin/AdminShell";
import { requirePlatformAdmin } from "@/lib/guards";
import {
  usePlatformCreateEstate,
  usePlatformEstates,
  usePlatformUpdateEstate,
} from "@/hooks/usePlatformAdmin";
import { slugify } from "@/lib/format";
import { Badge, Button, Input, Label } from "@/components/AppShell";
import { Building2, Plus } from "lucide-react";

export const Route = createFileRoute("/app/admin/estates/")({
  beforeLoad: () => requirePlatformAdmin(),
  component: AdminEstates,
});

function AdminEstates() {
  const { data: estates = [], isLoading, error } = usePlatformEstates();
  const createEstate = usePlatformCreateEstate();
  const approveEstate = usePlatformUpdateEstate();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [city, setCity] = useState("Lagos");

  const submit = async () => {
    try {
      const s = slug.trim() || slugify(name);
      await createEstate.mutateAsync({ name, slug: s, city });
      setOpen(false);
      setName("");
      setSlug("");
      toast.success("Estate created.");
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  return (
    <AdminShell
      title="Estates"
      subtitle="Create, configure, and suspend estates on the platform"
      breadcrumbs={[{ label: "Admin", to: "/app/admin" }, { label: "Estates" }]}
      actions={
        <Button onClick={() => setOpen(true)}>
          <Plus className="h-4 w-4" /> New estate
        </Button>
      }
    >
      {error && (
        <AdminCard className="mb-4 text-sm text-destructive">{(error as Error).message}</AdminCard>
      )}

      <AdminCard>
        <AdminTable>
          <thead>
            <tr className="border-b border-border text-xs uppercase tracking-wider text-muted-foreground">
              <th className="px-4 py-3">Estate</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Members</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody>
            {isLoading && (
              <tr>
                <td colSpan={4} className="px-4 py-8 text-muted-foreground">
                  Loading…
                </td>
              </tr>
            )}
            {!isLoading && estates.length === 0 && (
              <tr>
                <td colSpan={4} className="px-4 py-8 text-muted-foreground">
                  No estates yet.
                </td>
              </tr>
            )}
            {estates.map((e) => (
              <tr key={e.id} className="border-b border-border/60 hover:bg-background/40">
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <Building2 className="h-4 w-4 text-gold" />
                    <div>
                      <div className="font-medium">{e.name}</div>
                      <div className="font-mono text-xs text-gold">{e.slug}</div>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3">
                  <Badge
                    tone={
                      e.status === "active" || !e.status
                        ? "success"
                        : e.status === "pending"
                          ? "gold"
                          : "danger"
                    }
                  >
                    {e.status === "pending" ? "awaiting approval" : (e.status ?? "active")}
                  </Badge>
                  {e.status === "pending" && (
                    <Button
                      className="ml-2 !px-3 !py-1 !text-xs"
                      disabled={approveEstate.isPending}
                      onClick={() =>
                        approveEstate
                          .mutateAsync({ estateId: e.id, status: "active" })
                          .then(() => toast.success(`${e.name} approved. Residents can now join.`))
                          .catch((err: Error) => toast.error(err.message))
                      }
                    >
                      Approve
                    </Button>
                  )}
                </td>
                <td className="px-4 py-3 text-sm text-muted-foreground">
                  {e.member_count} · {e.manager_count} mgr · {e.resident_count} res
                </td>
                <td className="px-4 py-3 text-right">
                  <Link
                    to="/app/admin/estates/$estateId"
                    params={{ estateId: e.id }}
                    className="text-sm text-gold hover:underline"
                  >
                    Manage →
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </AdminTable>
      </AdminCard>

      {open && (
        <Modal
          open
          onOpenChange={(next) => {
            if (!next) setOpen(false);
          }}
          title="Create estate"
        >
          <div className="mt-4 grid gap-4">
            <div>
              <Label>Name</Label>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Verdant Heights"
              />
            </div>
            <div>
              <Label hint="auto from name">Slug</Label>
              <Input
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                placeholder={slugify(name) || "verdant-heights"}
              />
            </div>
            <div>
              <Label>City</Label>
              <Input value={city} onChange={(e) => setCity(e.target.value)} />
            </div>
          </div>
          <div className="mt-5 flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button onClick={submit} disabled={!name.trim() || createEstate.isPending}>
              Create
            </Button>
          </div>
        </Modal>
      )}
    </AdminShell>
  );
}
