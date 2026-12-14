import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { AppShell, Button, Card, Input, Label, Select } from "@/components/AppShell";
import { ChevronDown, Plus, Trash2 } from "lucide-react";
import { requireJoinableAccount } from "@/lib/guards";
import { supabase } from "@/lib/supabase/client";
import { slugify } from "@/lib/format";
import { useAuth, membershipHome } from "@/contexts/AuthContext";
import { useLogout } from "@/hooks/useLogout";

type JoinSearch = { estate?: string; code?: string };

export const Route = createFileRoute("/onboarding/resident")({
  validateSearch: (search: Record<string, unknown>): JoinSearch => ({
    estate: typeof search.estate === "string" ? search.estate.slice(0, 80) : undefined,
    code: typeof search.code === "string" ? search.code.slice(0, 40) : undefined,
  }),
  beforeLoad: ({ location }) => requireJoinableAccount(location.href),
  component: JoinEstate,
});

type Person = { name: string; relation: string };
type Vehicle = { plate: string; make: string; color: string };

/** Turns database errors into something a resident can act on. */
function friendlyJoinError(message: string): string {
  if (/Estate not found/i.test(message)) {
    return "We couldn't find an estate with that link name. Check it with your estate office.";
  }
  if (/Invalid or expired invite code/i.test(message)) {
    return "That invite code isn't valid for this estate and role, or it has expired. Ask your estate office for a new one.";
  }
  if (/Invite code is required/i.test(message))
    return "Enter the invite code from your estate office.";
  if (/Already a member/i.test(message)) {
    return "This account is already a member of this estate. Residents and guards each join with their own account.";
  }
  return message;
}

function JoinEstate() {
  const navigate = useNavigate();
  const search = Route.useSearch();
  const { profile: guardProfile, existing } = Route.useRouteContext();
  const logout = useLogout();
  const { refreshMembership, profile } = useAuth();
  const knownName = profile?.full_name ?? guardProfile?.full_name ?? "";

  const initialCode = (search.code ?? "").toUpperCase();
  const [estate, setEstate] = useState(search.estate ?? "");
  const [code, setCode] = useState(initialCode);
  const [role, setRole] = useState<"resident" | "guard">(
    initialCode.startsWith("GRD-") ? "guard" : "resident",
  );
  const [fullName, setFullName] = useState(knownName);
  const [phone, setPhone] = useState(profile?.phone ?? "");
  const [unit, setUnit] = useState("");
  const [showExtras, setShowExtras] = useState(false);
  const [household, setHousehold] = useState<Person[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const slug = slugify(estate);
  const isResident = role === "resident";
  // The estate link name is optional: the invite code identifies the estate.
  const canSubmit = Boolean(code.trim() && (!isResident || unit.trim())) && !saving;

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!canSubmit) return;
    setSaving(true);
    setError(null);
    try {
      const { error: rpcError } = await supabase.rpc("join_estate", {
        p_slug: slug || null,
        p_unit_label: unit.trim(),
        p_household: isResident
          ? {
              household: household.filter((h) => h.name.trim()),
              vehicles: vehicles.filter((v) => v.plate.trim()),
            }
          : {},
        p_role: role,
        p_invite_code: code.trim(),
      });
      if (rpcError) throw rpcError;

      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user && (fullName.trim() || phone.trim())) {
        const { error: profileError } = await supabase
          .from("profiles")
          .update({
            ...(fullName.trim() ? { full_name: fullName.trim() } : {}),
            phone: phone.trim() || null,
          })
          .eq("id", user.id);
        if (profileError) console.warn("[MyVila] profile update failed:", profileError.message);
      }

      await refreshMembership();
      toast.success("Welcome! You've joined your estate.");
      navigate({ to: membershipHome(role) });
    } catch (e) {
      setError(friendlyJoinError((e as Error).message));
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppShell
      title="Join your estate"
      subtitle="Enter the invite code from your estate office."
      actions={
        <Link to="/" className="text-sm text-muted-foreground hover:text-foreground">
          Exit
        </Link>
      }
    >
      {existing ? (
        <Card className="mx-auto max-w-xl text-center">
          <h2 className="font-display text-2xl">You're already in {existing.estateName}</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            This account is the estate's {existing.role === "manager" ? "manager" : existing.role}.
            Each resident and guard joins with their own account, so share the join link with them,
            or sign out to join as someone else.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            <Button onClick={() => navigate({ href: existing.home })}>Go to my dashboard</Button>
            <Button variant="outline" onClick={() => void logout()}>
              Sign out
            </Button>
          </div>
        </Card>
      ) : (
        <Card className="mx-auto max-w-xl">
          <form onSubmit={submit} className="grid gap-5" aria-label="Join your estate">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label>Invite code</Label>
                <Input
                  required
                  autoCapitalize="characters"
                  autoCorrect="off"
                  value={code}
                  onChange={(e) => {
                    const next = e.target.value.toUpperCase();
                    setCode(next);
                    if (next.startsWith("GRD-")) setRole("guard");
                    if (next.startsWith("RES-")) setRole("resident");
                  }}
                  placeholder="e.g. RES-7KQ4-M9TX"
                />
              </div>
              <div>
                <Label hint="Optional">Estate link name</Label>
                <Input
                  autoCapitalize="none"
                  autoCorrect="off"
                  value={estate}
                  onChange={(e) => setEstate(e.target.value)}
                  placeholder="e.g. palm-court-lekki"
                />
              </div>
            </div>

            <div>
              <Label>I am joining as</Label>
              <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Join as">
                {(
                  [
                    ["resident", "Resident", "I live in the estate"],
                    ["guard", "Security guard", "I work at the gate"],
                  ] as const
                ).map(([value, label, hint]) => (
                  <button
                    key={value}
                    type="button"
                    role="radio"
                    aria-checked={role === value}
                    onClick={() => setRole(value)}
                    className={
                      "rounded-xl border p-3 text-left transition " +
                      (role === value
                        ? "border-primary bg-primary/10"
                        : "border-border bg-background/40 hover:bg-background/70")
                    }
                  >
                    <div className="text-sm font-medium">{label}</div>
                    <div className="text-xs text-muted-foreground">{hint}</div>
                  </button>
                ))}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label>Your full name</Label>
                <Input
                  autoComplete="name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g. Adaeze Johnson"
                />
              </div>
              <div>
                <Label hint="Optional">Phone</Label>
                <Input
                  type="tel"
                  autoComplete="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+234…"
                />
              </div>
            </div>

            <div>
              <Label hint={isResident ? undefined : "Optional"}>
                {isResident ? "Unit or house number" : "Gate or post"}
              </Label>
              <Input
                required={isResident}
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                placeholder={isResident ? "e.g. Block C, 14B" : "e.g. Main gate"}
              />
            </div>

            {isResident && (
              <div className="rounded-xl hairline bg-background/40">
                <button
                  type="button"
                  aria-expanded={showExtras}
                  onClick={() => setShowExtras((v) => !v)}
                  className="flex w-full items-center justify-between px-4 py-3 text-left text-sm"
                >
                  <span>
                    Household & vehicles{" "}
                    <span className="text-muted-foreground">(optional, or later in Settings)</span>
                  </span>
                  <ChevronDown
                    className={"h-4 w-4 transition " + (showExtras ? "rotate-180" : "")}
                  />
                </button>
                {showExtras && (
                  <div className="grid gap-4 border-t border-border p-4">
                    <div className="grid gap-2">
                      <Label>Household members</Label>
                      {household.map((h, i) => (
                        <div key={i} className="grid grid-cols-[1fr_8rem_2.5rem] gap-2">
                          <Input
                            aria-label="Household member name"
                            placeholder="Full name"
                            value={h.name}
                            onChange={(e) =>
                              setHousehold(
                                household.map((x, j) =>
                                  j === i ? { ...x, name: e.target.value } : x,
                                ),
                              )
                            }
                          />
                          <Select
                            aria-label="Relationship"
                            value={h.relation}
                            onChange={(e) =>
                              setHousehold(
                                household.map((x, j) =>
                                  j === i ? { ...x, relation: e.target.value } : x,
                                ),
                              )
                            }
                          >
                            {["Spouse", "Child", "Parent", "Sibling", "Other"].map((r) => (
                              <option key={r}>{r}</option>
                            ))}
                          </Select>
                          <button
                            type="button"
                            aria-label="Remove household member"
                            onClick={() => setHousehold(household.filter((_, j) => j !== i))}
                            className="grid place-items-center rounded-xl text-muted-foreground hover:text-destructive"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      ))}
                      <Button
                        type="button"
                        variant="outline"
                        className="justify-self-start"
                        onClick={() =>
                          setHousehold([...household, { name: "", relation: "Spouse" }])
                        }
                      >
                        <Plus className="h-3.5 w-3.5" /> Add person
                      </Button>
                    </div>
                    <div className="grid gap-2">
                      <Label>Vehicles</Label>
                      {vehicles.map((v, i) => (
                        <div key={i} className="grid grid-cols-[1fr_1fr_2.5rem] gap-2">
                          <Input
                            aria-label="Plate number"
                            placeholder="Plate · ABC-123-DE"
                            value={v.plate}
                            onChange={(e) =>
                              setVehicles(
                                vehicles.map((x, j) =>
                                  j === i ? { ...x, plate: e.target.value.toUpperCase() } : x,
                                ),
                              )
                            }
                          />
                          <Input
                            aria-label="Make and colour"
                            placeholder="Make, colour"
                            value={v.make}
                            onChange={(e) =>
                              setVehicles(
                                vehicles.map((x, j) =>
                                  j === i ? { ...x, make: e.target.value } : x,
                                ),
                              )
                            }
                          />
                          <button
                            type="button"
                            aria-label="Remove vehicle"
                            onClick={() => setVehicles(vehicles.filter((_, j) => j !== i))}
                            className="grid place-items-center rounded-xl text-muted-foreground hover:text-destructive"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      ))}
                      <Button
                        type="button"
                        variant="outline"
                        className="justify-self-start"
                        onClick={() =>
                          setVehicles([...vehicles, { plate: "", make: "", color: "" }])
                        }
                      >
                        <Plus className="h-3.5 w-3.5" /> Add vehicle
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {error && (
              <p className="rounded-xl bg-destructive/10 p-3 text-sm text-destructive" role="alert">
                {error}
              </p>
            )}

            <Button type="submit" disabled={!canSubmit} className="w-full py-3 text-base">
              {saving ? "Joining…" : "Join estate"}
            </Button>
            <p className="text-center text-xs text-muted-foreground">
              Setting up a new estate instead?{" "}
              <Link to="/onboarding/estate" className="text-gold hover:underline">
                Start here
              </Link>
            </p>
          </form>
        </Card>
      )}
    </AppShell>
  );
}
