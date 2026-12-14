import { UnitField } from "@/components/UnitField";
import { LoadingRows } from "@/components/states";
import { toast } from "sonner";
import { useConfirm } from "@/hooks/useConfirm";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useRef, useState } from "react";
import { AppShell, Badge, Button, Card, Input, Select } from "@/components/AppShell";
import {
  ArrowLeft,
  Check,
  Pencil,
  Search,
  Shield,
  Upload,
  UserPlus,
  Users,
  X,
  Download,
} from "lucide-react";
import { requireRole } from "@/lib/guards";
import { timeAgo } from "@/lib/format";
import { parseMemberCsv } from "@/lib/member-csv";
import { downloadCsv } from "@/lib/csv";
import {
  useManagerAddMember,
  useManagerBulkAddMembers,
  useManagerCancelInvitation,
  useManagerPeople,
  useManagerUpdateMember,
  type ManagerPerson,
} from "@/hooks/useManagerPeople";

export const Route = createFileRoute("/app/manager/people")({
  beforeLoad: () => requireRole("manager"),
  component: ManagerPeoplePage,
});

type Tab = "resident" | "guard" | "pending" | "manager";

function matches(person: ManagerPerson, q: string) {
  if (!q) return true;
  return [person.full_name, person.email, person.phone, person.unit_label]
    .filter(Boolean)
    .some((v) => v!.toLowerCase().includes(q));
}

function ManagerPeoplePage() {
  const confirm = useConfirm();
  const { data, isLoading, error } = useManagerPeople();
  const members = useMemo(() => data?.members ?? [], [data]);
  const invitations = data?.invitations ?? [];
  const addMember = useManagerAddMember();
  const bulkAdd = useManagerBulkAddMembers();
  const updateMember = useManagerUpdateMember();
  const cancelInvitation = useManagerCancelInvitation();
  const fileRef = useRef<HTMLInputElement>(null);

  const [tab, setTab] = useState<Tab>("resident");
  const [query, setQuery] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<"resident" | "guard">("resident");
  const [unit, setUnit] = useState("");
  const [editing, setEditing] = useState<{ id: string; unit: string } | null>(null);

  const flash = (text: string) => toast(text);

  const counts = useMemo(
    () => ({
      resident: members.filter((m) => m.role === "resident").length,
      guard: members.filter((m) => m.role === "guard").length,
      manager: members.filter((m) => m.role === "manager").length,
      suspended: members.filter((m) => m.status !== "active").length,
    }),
    [members],
  );

  const q = query.trim().toLowerCase();
  const visible = members.filter((m) => m.role === tab && matches(m, q));
  const visibleInvites = invitations.filter(
    (i) => !q || [i.email, i.unit_label].some((v) => v?.toLowerCase().includes(q)),
  );

  const tabs: { id: Tab; label: string; count: number }[] = [
    { id: "resident", label: "Residents", count: counts.resident },
    { id: "guard", label: "Guards", count: counts.guard },
    { id: "pending", label: "Pending invites", count: invitations.length },
    { id: "manager", label: "Estate office", count: counts.manager },
  ];

  const toggleAccess = async (person: ManagerPerson) => {
    const suspend = person.status === "active";
    const name = person.full_name || person.email || "this person";
    if (
      suspend &&
      !(await confirm({
        title: `Suspend ${name}?`,
        description:
          "They lose access to the estate app, and the gate refuses their visitors and vehicle sticker, until you reactivate them.",
        confirmLabel: "Suspend",
        destructive: true,
      }))
    ) {
      return;
    }
    updateMember
      .mutateAsync({ memberId: person.member_id, status: suspend ? "suspended" : "active" })
      .then(() => flash(`${name} ${suspend ? "suspended" : "reactivated"}.`))
      .catch((e: Error) => toast.error(e.message));
  };

  const saveUnit = () => {
    if (!editing) return;
    const value = editing.unit.trim();
    if (!value) {
      flash("Unit cannot be empty.");
      return;
    }
    updateMember
      .mutateAsync({ memberId: editing.id, unitLabel: value })
      .then(() => {
        setEditing(null);
        flash("Unit updated.");
      })
      .catch((e: Error) => toast.error(e.message));
  };

  return (
    <AppShell
      title="Residents & guards"
      subtitle="Add people, keep units up to date, and suspend or restore access"
      actions={
        <Link to="/app/manager">
          <Button variant="outline" aria-label="Back to overview">
            <ArrowLeft className="h-4 w-4" /> <span className="hidden sm:inline">Overview</span>
          </Button>
        </Link>
      }
    >
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
        {[
          { label: "Residents", value: counts.resident, icon: Users },
          { label: "Guards", value: counts.guard, icon: Shield },
          { label: "Pending invites", value: invitations.length, icon: UserPlus },
          { label: "Suspended", value: counts.suspended, icon: X },
        ].map((s) => (
          <Card key={s.label} className="!p-4">
            <div className="flex items-center gap-3">
              <div className="grid h-9 w-9 place-items-center rounded-lg bg-primary/15 text-gold">
                <s.icon className="h-4 w-4" />
              </div>
              <div>
                <div className="font-display text-2xl">{s.value}</div>
                <div className="text-xs text-muted-foreground">{s.label}</div>
              </div>
            </div>
          </Card>
        ))}
      </div>

      <Card className="mt-6">
        <div className="flex items-center gap-2">
          <UserPlus className="h-5 w-5 text-gold" />
          <h2 className="font-display text-xl">Add a resident or guard</h2>
        </div>
        <p className="mt-1 text-sm text-muted-foreground">
          People who already have a MyVila account are added straight away. Anyone else gets a
          pending invitation: they join automatically when they sign up and verify that email. No
          email is sent, so tell them to sign up.
        </p>
        <form
          aria-label="Add person"
          className="mt-4 grid gap-2 sm:grid-cols-[2fr_1fr_1.5fr_auto]"
          onSubmit={(event) => {
            event.preventDefault();
            if (role === "resident" && !unit.trim()) {
              flash("Enter the resident's unit or house number.");
              return;
            }
            addMember
              .mutateAsync({ email, role, unitLabel: unit })
              .then((result) => {
                flash(
                  result.invited
                    ? `Invitation saved for ${email.trim().toLowerCase()}. Ask them to sign up with that email.`
                    : `${role === "guard" ? "Guard" : "Resident"} added.`,
                );
                setEmail("");
                setUnit("");
              })
              .catch((e: Error) => toast.error(e.message));
          }}
        >
          <Input
            aria-label="Email"
            type="email"
            required
            placeholder="Email address"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <Select
            aria-label="Role"

            value={role}
            onChange={(e) => setRole(e.target.value as "resident" | "guard")}
          >
            <option value="resident">Resident</option>
            <option value="guard">Guard</option>
          </Select>
          {role === "guard" ? (
            <Input
              aria-label="Post or gate"
              placeholder="Post / gate (optional)"
              value={unit}
              onChange={(e) => setUnit(e.target.value)}
            />
          ) : (
            <UnitField value={unit} onChange={setUnit} />
          )}
          <Button type="submit" disabled={addMember.isPending}>
            Add
          </Button>
        </form>
        <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-border pt-4">
          <input
            ref={fileRef}
            type="file"
            accept=".csv,text/csv"
            className="hidden"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (!file) return;
              const { rows, errors } = parseMemberCsv(await file.text());
              if (errors.length) {
                flash(errors.slice(0, 3).join(" "));
                return;
              }
              bulkAdd
                .mutateAsync(rows)
                .then((r) => {
                  const firstError = r.errors[0];
                  flash(
                    `Added ${r.added}, invited ${r.invited}, skipped ${r.skipped}.` +
                      (firstError
                        ? ` First problem: ${firstError.email}: ${firstError.error}`
                        : ""),
                  );
                })
                .catch((err: Error) => toast.error(err.message));
            }}
          />
          <Button
            variant="outline"
            onClick={() => fileRef.current?.click()}
            disabled={bulkAdd.isPending}
          >
            <Upload className="h-4 w-4" /> {bulkAdd.isPending ? "Importing…" : "Import CSV"}
          </Button>
          <Button
            variant="outline"
            disabled={members.length === 0}
            onClick={() =>
              downloadCsv(
                `residents-and-guards-${new Date().toISOString().slice(0, 10)}.csv`,
                members.map((m) => ({
                  name: m.full_name ?? "",
                  email: m.email ?? "",
                  phone: m.phone ?? "",
                  role: m.role,
                  unit: m.unit_label ?? "",
                  access: m.status,
                  levy_overdue: m.service_overdue ? "yes" : "no",
                  joined: m.created_at.slice(0, 10),
                })),
              )
            }
          >
            <Download className="h-4 w-4" /> Export CSV
          </Button>
          <span className="text-xs text-muted-foreground">
            Columns <code className="text-gold">email,role,unit</code>; role is resident or guard.
            Quote units that contain commas, e.g. <code className="text-gold">"Block A, 4"</code>.
            Up to 500 rows.
          </span>
        </div>
      </Card>
      {error && <p className="mt-4 text-sm text-destructive">{(error as Error).message}</p>}

      <div className="mt-6 flex flex-wrap items-center gap-2">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={
              "rounded-full px-4 py-2 text-sm font-medium transition hairline " +
              (tab === t.id
                ? "bg-gold-gradient text-primary-foreground"
                : "bg-card text-muted-foreground hover:text-foreground")
            }
          >
            {t.label} <span className="opacity-70">({t.count})</span>
          </button>
        ))}
        <div className="relative ml-auto w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            aria-label="Search people"
            placeholder="Search name, email, unit"
            className="!pl-9"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
      </div>

      <Card className="mt-4 overflow-x-auto !p-0">
        {isLoading && <LoadingRows rows={4} className="p-5" />}

        {!isLoading && tab === "pending" && (
          <ul className="divide-y divide-border">
            {visibleInvites.length === 0 && (
              <li className="p-6 text-sm text-muted-foreground">No pending invitations.</li>
            )}
            {visibleInvites.map((inv) => (
              <li key={inv.id} className="flex flex-wrap items-center gap-3 px-5 py-4">
                <div className="min-w-0 flex-1">
                  <div className="font-medium">{inv.email}</div>
                  <div className="text-xs text-muted-foreground">
                    {inv.unit_label && inv.unit_label !== "—" ? `${inv.unit_label} · ` : ""}
                    invited {timeAgo(inv.created_at)}
                  </div>
                </div>
                <Badge tone="muted">{inv.role}</Badge>
                <Button
                  variant="ghost"
                  className="!px-3 !py-1 !text-xs"
                  onClick={() =>
                    cancelInvitation
                      .mutateAsync(inv.id)
                      .then(() => flash(`Invitation for ${inv.email} cancelled.`))
                      .catch((e: Error) => toast.error(e.message))
                  }
                >
                  Cancel
                </Button>
              </li>
            ))}
          </ul>
        )}

        {!isLoading && tab !== "pending" && (
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-border text-xs uppercase tracking-wider text-muted-foreground">
                <th className="px-5 py-3">Name</th>
                <th className="px-5 py-3">{tab === "guard" ? "Post" : "Unit"}</th>
                <th className="px-5 py-3">Access</th>
                <th className="px-5 py-3">Joined</th>
                <th className="px-5 py-3" />
              </tr>
            </thead>
            <tbody>
              {visible.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-5 py-6 text-muted-foreground">
                    {q
                      ? "Nobody matches that search."
                      : tab === "guard"
                        ? "No guards yet. Add one above or create a guard invite code."
                        : tab === "resident"
                          ? "No residents yet. Add them above, import a CSV, or share a resident invite code."
                          : "No managers."}
                  </td>
                </tr>
              )}
              {visible.map((m) => {
                const editable = m.role !== "manager" && !m.is_self;
                const isEditing = editing?.id === m.member_id;
                return (
                  <tr key={m.member_id} className="border-b border-border/60 align-middle">
                    <td className="px-5 py-3">
                      <div className="font-medium">
                        {m.full_name || "—"}
                        {m.is_self && <span className="ml-2 text-xs text-gold">you</span>}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {[m.email, m.phone].filter(Boolean).join(" · ")}
                      </div>
                      <HouseholdDetails person={m} />
                    </td>
                    <td className="px-5 py-3">
                      {isEditing ? (
                        <form
                          className="flex items-center gap-1"
                          onSubmit={(e) => {
                            e.preventDefault();
                            saveUnit();
                          }}
                        >
                          {m.role === "resident" ? (
                            <UnitField
                              autoFocus
                              value={editing.unit}
                              onChange={(value) => setEditing({ id: m.member_id, unit: value })}
                            />
                          ) : (
                            <Input
                              aria-label="Post or gate"
                              autoFocus
                              className="!py-1.5"
                              value={editing.unit}
                              onChange={(e) =>
                                setEditing({ id: m.member_id, unit: e.target.value })
                              }
                            />
                          )}
                          <Button
                            type="submit"
                            variant="ghost"
                            className="!px-2 !py-1"
                            aria-label="Save unit"
                            disabled={updateMember.isPending}
                          >
                            <Check className="h-4 w-4" />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            className="!px-2 !py-1"
                            aria-label="Cancel"
                            onClick={() => setEditing(null)}
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        </form>
                      ) : (
                        <span className="inline-flex items-center gap-1">
                          {m.unit_label || "—"}
                          {editable && (
                            <button
                              type="button"
                              className="rounded p-1 text-muted-foreground hover:text-foreground"
                              aria-label={`Edit unit for ${m.full_name ?? m.email ?? "member"}`}
                              onClick={() =>
                                setEditing({
                                  id: m.member_id,
                                  unit: m.unit_label === "—" ? "" : (m.unit_label ?? ""),
                                })
                              }
                            >
                              <Pencil className="h-3 w-3" />
                            </button>
                          )}
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex flex-wrap gap-1">
                        <Badge tone={m.status === "active" ? "success" : "danger"}>
                          {m.status}
                        </Badge>
                        {m.service_overdue && <Badge tone="gold">levy overdue</Badge>}
                      </div>
                    </td>
                    <td className="px-5 py-3 text-xs text-muted-foreground">
                      {timeAgo(m.created_at)}
                    </td>
                    <td className="px-5 py-3 text-right">
                      {editable && (
                        <Button
                          variant={m.status === "active" ? "outline" : "primary"}
                          className="!px-3 !py-1 !text-xs"
                          disabled={updateMember.isPending}
                          onClick={() => void toggleAccess(m)}
                        >
                          {m.status === "active" ? "Suspend" : "Reactivate"}
                        </Button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </Card>
      {tab === "manager" && (
        <p className="mt-3 text-xs text-muted-foreground">
          Managers are appointed and changed by the MyVila platform admin.
        </p>
      )}
      {tab === "resident" && counts.resident > 0 && (
        <p className="mt-3 text-xs text-muted-foreground">
          &ldquo;Levy overdue&rdquo; residents can only use their wallet until they pay. Restore
          them early from{" "}
          <Link to="/app/manager/operations" className="text-gold hover:underline">
            Panic &amp; suspensions
          </Link>
          .
        </p>
      )}
    </AppShell>
  );
}

/** A resident's household and vehicles, folded away until the manager opens it. */
function HouseholdDetails({ person }: { person: ManagerPerson }) {
  const people = (person.household?.household ?? []).filter((h) => h.name);
  const vehicles = (person.household?.vehicles ?? []).filter((v) => v.plate);
  if (person.role !== "resident" || (people.length === 0 && vehicles.length === 0)) return null;
  const summary = [
    people.length ? `${people.length} in household` : null,
    vehicles.length ? `${vehicles.length} vehicle${vehicles.length === 1 ? "" : "s"}` : null,
  ]
    .filter(Boolean)
    .join(" · ");
  return (
    <details className="mt-1 text-xs">
      <summary className="cursor-pointer text-gold">{summary}</summary>
      <ul className="mt-1 space-y-0.5 text-muted-foreground">
        {people.map((h, i) => (
          <li key={`p${i}`}>
            {h.name}
            {h.relation ? ` · ${h.relation}` : ""}
          </li>
        ))}
        {vehicles.map((v, i) => (
          <li key={`v${i}`} className="font-mono">
            {v.plate}
            {v.make ? ` · ${v.make}` : ""}
            {v.color ? ` · ${v.color}` : ""}
          </li>
        ))}
      </ul>
    </details>
  );
}
