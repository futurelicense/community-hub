import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useState } from "react";
import { AppShell, Card, Button, Input, Label, Badge } from "@/components/AppShell";
import {
  Home,
  Users,
  Car,
  BadgeCheck,
  Check,
  ChevronRight,
  ChevronLeft,
  Plus,
  Trash2,
} from "lucide-react";
import { requireAuth } from "@/lib/guards";
import { supabase } from "@/lib/supabase/client";
import { slugify } from "@/lib/format";
import { useAuth, membershipHome } from "@/contexts/AuthContext";
import type { MemberRole } from "@/lib/supabase/database.types";

export const Route = createFileRoute("/onboarding/resident")({
  beforeLoad: () => requireAuth(),
  component: ResidentOnboarding,
});

const steps = [
  { key: "estate", label: "Find your estate", icon: Home },
  { key: "household", label: "Household", icon: Users },
  { key: "vehicles", label: "Vehicles & staff", icon: Car },
  { key: "review", label: "Review", icon: BadgeCheck },
];

function ResidentOnboarding() {
  const navigate = useNavigate();
  const { refreshMembership } = useAuth();
  const [step, setStep] = useState(0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [d, setD] = useState({
    estateSlug: "verdant-heights",
    joinRole: "resident" as MemberRole,
    inviteCode: "VH-9421",
    phone: "",
    firstName: "",
    lastName: "",
    unit: "",
    household: [{ name: "", relation: "Spouse" }],
    vehicles: [{ plate: "", make: "", color: "" }],
    staff: [{ name: "", role: "Domestic" }],
  });

  const next = () => setStep((s) => Math.min(s + 1, steps.length - 1));
  const back = () => setStep((s) => Math.max(s - 1, 0));

  const finish = async () => {
    setSaving(true);
    setError(null);
    try {
      const slug = slugify(d.estateSlug) || d.estateSlug;
      const unitLabel = d.unit || `Block · ${d.inviteCode}`;
      const { error: rpcError } = await supabase.rpc("join_estate", {
        p_slug: slug,
        p_unit_label: unitLabel,
        p_household: {
          firstName: d.firstName,
          lastName: d.lastName,
          phone: d.phone,
          household: d.household,
          vehicles: d.vehicles,
          staff: d.staff,
        },
        p_role: d.joinRole,
        p_invite_code: d.inviteCode.trim(),
      });
      if (rpcError) throw rpcError;

      await supabase
        .from("profiles")
        .update({ full_name: `${d.firstName} ${d.lastName}`.trim(), phone: d.phone || null })
        .eq("id", (await supabase.auth.getUser()).data.user!.id);

      await refreshMembership();
      navigate({ to: membershipHome(d.joinRole) });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppShell
      title="Welcome to MyVila"
      subtitle="Set up your resident profile"
      actions={
        <Link to="/" className="text-xs text-muted-foreground hover:text-foreground">
          Exit
        </Link>
      }
    >
      <div className="mb-8 grid gap-2 sm:grid-cols-4">
        {steps.map((s, i) => {
          const done = i < step;
          const active = i === step;
          return (
            <div
              key={s.key}
              className={
                "flex items-center gap-3 rounded-2xl border p-3 transition " +
                (active
                  ? "border-primary/50 bg-primary/5"
                  : done
                    ? "border-border bg-card"
                    : "border-border bg-card/40 opacity-60")
              }
            >
              <div
                className={
                  "grid h-9 w-9 place-items-center rounded-lg " +
                  (done
                    ? "bg-success/15 text-success"
                    : active
                      ? "bg-gold-gradient text-primary-foreground shadow-glow"
                      : "bg-muted text-muted-foreground")
                }
              >
                {done ? <Check className="h-4 w-4" /> : <s.icon className="h-4 w-4" />}
              </div>
              <div>
                <div className="text-xs uppercase tracking-wider text-muted-foreground">
                  Step {i + 1}
                </div>
                <div className="text-sm font-medium">{s.label}</div>
              </div>
            </div>
          );
        })}
      </div>

      <Card className="max-w-3xl">
        {step === 0 && (
          <div className="grid gap-4">
            <h2 className="font-display text-2xl">Verify your identity</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label>Estate slug</Label>
                <Input
                  value={d.estateSlug}
                  onChange={(e) => setD({ ...d, estateSlug: e.target.value })}
                  placeholder="verdant-heights"
                />
              </div>
              <div>
                <Label>Join as</Label>
                <select
                  value={d.joinRole}
                  onChange={(e) => setD({ ...d, joinRole: e.target.value as MemberRole })}
                  className="w-full rounded-xl border border-border bg-background/60 px-3 py-2.5 text-sm"
                >
                  <option value="resident">Resident</option>
                  <option value="guard">Security / Guard</option>
                </select>
              </div>
            </div>
            <div>
              <Label hint="Optional reference">Invite code</Label>
              <Input
                value={d.inviteCode}
                onChange={(e) => setD({ ...d, inviteCode: e.target.value })}
              />
            </div>
            <div>
              <Label>Phone (for OTP)</Label>
              <Input
                placeholder="+234..."
                value={d.phone}
                onChange={(e) => setD({ ...d, phone: e.target.value })}
              />
            </div>
            <div className="rounded-xl bg-primary/10 p-4 text-sm text-muted-foreground hairline">
              Demo estate: use slug <span className="font-mono text-gold">verdant-heights</span>.
              Phone is stored on your profile.
            </div>
          </div>
        )}

        {step === 1 && (
          <div className="grid gap-4">
            <h2 className="font-display text-2xl">Your household</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label>First name</Label>
                <Input
                  value={d.firstName}
                  onChange={(e) => setD({ ...d, firstName: e.target.value })}
                />
              </div>
              <div>
                <Label>Last name</Label>
                <Input
                  value={d.lastName}
                  onChange={(e) => setD({ ...d, lastName: e.target.value })}
                />
              </div>
            </div>
            <div>
              <Label>Unit / Apartment number</Label>
              <Input
                placeholder="e.g. Block C, 14B"
                value={d.unit}
                onChange={(e) => setD({ ...d, unit: e.target.value })}
              />
            </div>
            <div className="mt-2 flex items-center justify-between">
              <Label>Household members</Label>
              <Button
                variant="outline"
                onClick={() =>
                  setD({ ...d, household: [...d.household, { name: "", relation: "Child" }] })
                }
              >
                <Plus className="h-3.5 w-3.5" /> Add
              </Button>
            </div>
            <div className="space-y-2">
              {d.household.map((h, i) => (
                <div key={i} className="grid items-end gap-2 sm:grid-cols-[1fr_180px_40px]">
                  <Input
                    placeholder="Full name"
                    value={h.name}
                    onChange={(e) => {
                      const n = [...d.household];
                      n[i] = { ...n[i], name: e.target.value };
                      setD({ ...d, household: n });
                    }}
                  />
                  <select
                    value={h.relation}
                    onChange={(e) => {
                      const n = [...d.household];
                      n[i] = { ...n[i], relation: e.target.value };
                      setD({ ...d, household: n });
                    }}
                    className="rounded-xl border border-border bg-background/60 px-3 py-2.5 text-sm"
                  >
                    <option>Spouse</option>
                    <option>Child</option>
                    <option>Parent</option>
                    <option>Sibling</option>
                    <option>Other</option>
                  </select>
                  <button
                    onClick={() =>
                      setD({ ...d, household: d.household.filter((_, idx) => idx !== i) })
                    }
                    className="grid h-10 w-10 place-items-center rounded-xl text-muted-foreground hover:text-destructive"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="grid gap-6">
            <div>
              <div className="mb-2 flex items-center justify-between">
                <h2 className="font-display text-2xl">Vehicles</h2>
                <Button
                  variant="outline"
                  onClick={() =>
                    setD({ ...d, vehicles: [...d.vehicles, { plate: "", make: "", color: "" }] })
                  }
                >
                  <Plus className="h-3.5 w-3.5" /> Add
                </Button>
              </div>
              <div className="space-y-2">
                {d.vehicles.map((v, i) => (
                  <div key={i} className="grid gap-2 sm:grid-cols-[1fr_1fr_120px_40px]">
                    <Input
                      placeholder="Plate · ABC-123-DE"
                      value={v.plate}
                      onChange={(e) => {
                        const n = [...d.vehicles];
                        n[i] = { ...n[i], plate: e.target.value.toUpperCase() };
                        setD({ ...d, vehicles: n });
                      }}
                    />
                    <Input
                      placeholder="Make / Model"
                      value={v.make}
                      onChange={(e) => {
                        const n = [...d.vehicles];
                        n[i] = { ...n[i], make: e.target.value };
                        setD({ ...d, vehicles: n });
                      }}
                    />
                    <Input
                      placeholder="Colour"
                      value={v.color}
                      onChange={(e) => {
                        const n = [...d.vehicles];
                        n[i] = { ...n[i], color: e.target.value };
                        setD({ ...d, vehicles: n });
                      }}
                    />
                    <button
                      onClick={() =>
                        setD({ ...d, vehicles: d.vehicles.filter((_, idx) => idx !== i) })
                      }
                      className="grid h-10 w-10 place-items-center rounded-xl text-muted-foreground hover:text-destructive"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between">
                <h2 className="font-display text-2xl">Domestic staff</h2>
                <Button
                  variant="outline"
                  onClick={() =>
                    setD({ ...d, staff: [...d.staff, { name: "", role: "Domestic" }] })
                  }
                >
                  <Plus className="h-3.5 w-3.5" /> Add
                </Button>
              </div>
              <div className="space-y-2">
                {d.staff.map((s, i) => (
                  <div key={i} className="grid gap-2 sm:grid-cols-[1fr_180px_40px]">
                    <Input
                      placeholder="Full name"
                      value={s.name}
                      onChange={(e) => {
                        const n = [...d.staff];
                        n[i] = { ...n[i], name: e.target.value };
                        setD({ ...d, staff: n });
                      }}
                    />
                    <select
                      value={s.role}
                      onChange={(e) => {
                        const n = [...d.staff];
                        n[i] = { ...n[i], role: e.target.value };
                        setD({ ...d, staff: n });
                      }}
                      className="rounded-xl border border-border bg-background/60 px-3 py-2.5 text-sm"
                    >
                      <option>Domestic</option>
                      <option>Driver</option>
                      <option>Nanny</option>
                      <option>Cook</option>
                      <option>Gardener</option>
                    </select>
                    <button
                      onClick={() => setD({ ...d, staff: d.staff.filter((_, idx) => idx !== i) })}
                      className="grid h-10 w-10 place-items-center rounded-xl text-muted-foreground hover:text-destructive"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="grid gap-4">
            <h2 className="font-display text-2xl">Review & submit</h2>
            <p className="text-sm text-muted-foreground">
              Your estate admin will approve your profile. You'll get a notification when access is
              granted.
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              {[
                { k: "Estate slug", v: d.estateSlug },
                { k: "Role", v: d.joinRole },
                { k: "Unit", v: d.unit || "—" },
                { k: "Name", v: `${d.firstName} ${d.lastName}`.trim() || "—" },
                { k: "Phone", v: d.phone || "—" },
                { k: "Household members", v: d.household.filter((h) => h.name).length.toString() },
                { k: "Vehicles", v: d.vehicles.filter((v) => v.plate).length.toString() },
              ].map((r) => (
                <div key={r.k} className="rounded-xl bg-background/50 p-3 hairline">
                  <div className="text-xs uppercase tracking-wider text-muted-foreground">
                    {r.k}
                  </div>
                  <div className="mt-1 text-sm">{r.v}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="mt-8 flex items-center justify-between border-t border-border pt-5">
          <Button variant="ghost" onClick={back} disabled={step === 0}>
            <ChevronLeft className="h-4 w-4" /> Back
          </Button>
          <div className="text-xs text-muted-foreground">
            Step {step + 1} of {steps.length}
          </div>
          {step < steps.length - 1 ? (
            <Button onClick={next}>
              Continue <ChevronRight className="h-4 w-4" />
            </Button>
          ) : (
            <Button onClick={finish} disabled={saving || !d.estateSlug}>
              {saving ? "Joining…" : "Join estate"} <Check className="h-4 w-4" />
            </Button>
          )}
        </div>
      </Card>

      {error && <p className="mt-4 max-w-3xl text-sm text-destructive">{error}</p>}
      <div className="mt-6 max-w-3xl">
        <Badge tone="gold">Supabase</Badge>
        <span className="ml-2 text-xs text-muted-foreground">
          Membership and wallet are created in Postgres.
        </span>
      </div>
    </AppShell>
  );
}
