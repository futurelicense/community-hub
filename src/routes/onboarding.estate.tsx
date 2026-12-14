import { toast } from "sonner";
import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useState } from "react";
import { AppShell, Card, Button, Input, Label, Badge, Select } from "@/components/AppShell";
import {
  Building2,
  MapPin,
  Shield,
  Receipt,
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

export const Route = createFileRoute("/onboarding/estate")({
  beforeLoad: () => requireAuth(),
  component: EstateOnboarding,
});

const steps = [
  { key: "profile", label: "Estate profile", icon: Building2 },
  { key: "location", label: "Blocks & units", icon: MapPin },
  { key: "rules", label: "Security & rules", icon: Shield },
  { key: "levies", label: "Levies", icon: Receipt },
];

function EstateOnboarding() {
  const navigate = useNavigate();
  const { refreshMembership } = useAuth();
  const [step, setStep] = useState(0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState({
    name: "",
    address: "",
    city: "Lagos",
    units: "120",
    blocks: "4",
    contact: "",
    rules: "No unregistered visitors after 10 PM. Speed limit 20km/h.",
    securityTeam: "8",
    levies: [
      { name: "Monthly service charge", amount: "25000", frequency: "Monthly" },
      { name: "Security levy", amount: "18000", frequency: "Quarterly" },
    ],
  });

  const set = <K extends keyof typeof data>(k: K, v: (typeof data)[K]) =>
    setData((d) => ({ ...d, [k]: v }));

  const next = () => setStep((s) => Math.min(s + 1, steps.length - 1));
  const back = () => setStep((s) => Math.max(s - 1, 0));

  const finish = async () => {
    setSaving(true);
    setError(null);
    try {
      const slug = slugify(data.name);
      if (!slug) throw new Error("Enter an estate name using letters or numbers.");
      const levies = data.levies.filter((l) => l.name.trim());
      const badLevy = levies.find((l) => !(Number(l.amount) > 0));
      if (badLevy) throw new Error(`Levy "${badLevy.name}" needs an amount above zero.`);
      const { data: estateId, error: rpcError } = await supabase.rpc("create_estate_with_manager", {
        p_name: data.name,
        p_slug: slug,
        p_city: data.city,
        p_address: data.address,
        p_layout: { blocks: Number(data.blocks), units: Number(data.units) },
        p_security_rules: { rules: data.rules, securityTeam: data.securityTeam },
        // Levies are created by the RPC in the same transaction as the estate.
        p_levy_config: { levies },
      });
      if (rpcError) throw rpcError;
      if (!estateId) throw new Error("Estate was not created.");
      // Contact and house rules become the estate's details residents see.
      await supabase.rpc("manager_update_estate", {
        p_name: data.name,
        p_address: data.address,
        p_city: data.city,
        p_rules: data.rules,
        p_contact_phone: data.contact || null,
        p_contact_email: null,
      });

      await refreshMembership();
      toast.success("Estate created", {
        description: "MyVila will review and approve it. Finish setting it up meanwhile.",
      });
      navigate({ to: membershipHome("manager") });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppShell
      title="Set up your estate"
      subtitle="Configure MyVila for your community in 4 steps."
      actions={
        <Link to="/" className="text-xs text-muted-foreground hover:text-foreground">
          Exit
        </Link>
      }
    >
      {/* Stepper */}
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
            <h2 className="font-display text-2xl">Tell us about your estate</h2>
            <div>
              <Label>Estate name</Label>
              <Input
                placeholder="e.g. Verdant Heights"
                value={data.name}
                onChange={(e) => set("name", e.target.value)}
              />
              {slugify(data.name) && (
                <p className="mt-1.5 text-xs text-muted-foreground">
                  Residents join with the estate link{" "}
                  <span className="font-mono text-gold">{slugify(data.name)}</span>. If it is taken,
                  add your area or street to the name.
                </p>
              )}
            </div>
            <div>
              <Label>Address</Label>
              <Input
                placeholder="Street, neighbourhood"
                value={data.address}
                onChange={(e) => set("address", e.target.value)}
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label>City</Label>
                <Input value={data.city} onChange={(e) => set("city", e.target.value)} />
              </div>
              <div>
                <Label>Admin contact</Label>
                <Input
                  placeholder="+234..."
                  value={data.contact}
                  onChange={(e) => set("contact", e.target.value)}
                />
              </div>
            </div>
          </div>
        )}

        {step === 1 && (
          <div className="grid gap-4">
            <h2 className="font-display text-2xl">Layout & capacity</h2>
            <p className="text-sm text-muted-foreground">
              We'll use this to organise residents, visitors, and security routes.
            </p>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label>Number of blocks / streets</Label>
                <Input
                  type="number"
                  value={data.blocks}
                  onChange={(e) => set("blocks", e.target.value)}
                />
              </div>
              <div>
                <Label>Total units</Label>
                <Input
                  type="number"
                  value={data.units}
                  onChange={(e) => set("units", e.target.value)}
                />
              </div>
            </div>
            <div className="rounded-xl bg-primary/10 p-4 hairline text-sm text-muted-foreground">
              You'll be able to add individual unit numbers, residents, and household members after
              onboarding.
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="grid gap-4">
            <h2 className="font-display text-2xl">Security & house rules</h2>
            <div>
              <Label>Security team size</Label>
              <Input
                type="number"
                value={data.securityTeam}
                onChange={(e) => set("securityTeam", e.target.value)}
              />
            </div>
            <div>
              <Label>Estate rules (visible to residents)</Label>
              <textarea
                value={data.rules}
                onChange={(e) => set("rules", e.target.value)}
                rows={5}
                className="w-full rounded-xl border border-border bg-background/60 px-4 py-2.5 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30"
              />
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="grid gap-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-2xl">Levies & fees</h2>
              <Button
                variant="outline"
                onClick={() =>
                  set("levies", [...data.levies, { name: "", amount: "", frequency: "Monthly" }])
                }
              >
                <Plus className="h-3.5 w-3.5" /> Add
              </Button>
            </div>
            <div className="space-y-3">
              {data.levies.map((l, i) => (
                <div
                  key={i}
                  className="grid items-end gap-3 rounded-xl hairline bg-background/50 p-3 sm:grid-cols-[1fr_140px_140px_40px]"
                >
                  <div>
                    <Label>Name</Label>
                    <Input
                      value={l.name}
                      onChange={(e) => {
                        const next = [...data.levies];
                        next[i] = { ...next[i], name: e.target.value };
                        set("levies", next);
                      }}
                    />
                  </div>
                  <div>
                    <Label>Amount (₦)</Label>
                    <Input
                      type="number"
                      value={l.amount}
                      onChange={(e) => {
                        const next = [...data.levies];
                        next[i] = { ...next[i], amount: e.target.value };
                        set("levies", next);
                      }}
                    />
                  </div>
                  <div>
                    <Label>Frequency</Label>
                    <Select
                      value={l.frequency}
                      onChange={(e) => {
                        const next = [...data.levies];
                        next[i] = { ...next[i], frequency: e.target.value };
                        set("levies", next);
                      }}
                    >
                      <option>Monthly</option>
                      <option>Quarterly</option>
                      <option>Annually</option>
                      <option>One-off</option>
                    </Select>
                  </div>
                  <button
                    onClick={() =>
                      set(
                        "levies",
                        data.levies.filter((_, idx) => idx !== i),
                      )
                    }
                    className="grid h-10 w-10 place-items-center rounded-xl text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                    aria-label="Remove"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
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
            <Button onClick={finish} disabled={saving || !slugify(data.name)}>
              {saving ? "Activating…" : "Activate estate"} <Check className="h-4 w-4" />
            </Button>
          )}
        </div>
      </Card>

      {error && <p className="mt-4 max-w-3xl text-sm text-destructive">{error}</p>}
    </AppShell>
  );
}
