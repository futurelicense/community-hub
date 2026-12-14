import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { ArrowLeft, Copy } from "lucide-react";
import { AppShell, Button, Card, Input, Label, Textarea } from "@/components/AppShell";
import { requireRole } from "@/lib/guards";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/lib/supabase/client";
import { parseEstateBranding } from "@/lib/estate-branding";

export const Route = createFileRoute("/app/manager/settings")({
  beforeLoad: () => requireRole("manager"),
  component: EstateSettingsPage,
});

function EstateSettingsPage() {
  const { estate, refreshMembership } = useAuth();
  const branding = parseEstateBranding(estate?.branding);
  const rules = (estate?.security_rules as { rules?: string } | undefined)?.rules ?? "";

  const [form, setForm] = useState({
    name: "",
    address: "",
    city: "",
    rules: "",
    phone: "",
    email: "",
  });
  useEffect(() => {
    if (!estate) return;
    setForm({
      name: estate.name ?? "",
      address: estate.address ?? "",
      city: estate.city ?? "",
      rules,
      phone: branding.support_phone ?? "",
      email: branding.support_email ?? "",
    });
    // Reset only when a different estate loads, not on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [estate?.id]);

  const save = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.rpc("manager_update_estate", {
        p_name: form.name,
        p_address: form.address,
        p_city: form.city,
        p_rules: form.rules,
        p_contact_phone: form.phone || null,
        p_contact_email: form.email || null,
      });
      if (error) throw error;
    },
    onSuccess: async () => {
      await refreshMembership();
      toast.success("Estate details saved. Residents see the new rules and contacts.");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const joinBase = typeof window === "undefined" ? "" : window.location.origin;
  const set = (key: keyof typeof form) => (value: string) =>
    setForm((f) => ({ ...f, [key]: value }));

  return (
    <AppShell
      title="Estate settings"
      subtitle="Details, house rules and contacts residents see"
      actions={
        <Link to="/app/manager">
          <Button variant="outline" aria-label="Back to overview">
            <ArrowLeft className="h-4 w-4" /> <span className="hidden sm:inline">Overview</span>
          </Button>
        </Link>
      }
    >
      <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
        <Card>
          <form
            className="grid gap-4"
            aria-label="Estate details"
            onSubmit={(e) => {
              e.preventDefault();
              save.mutate();
            }}
          >
            <div>
              <Label>Estate name</Label>
              <Input required value={form.name} onChange={(e) => set("name")(e.target.value)} />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label>Address</Label>
                <Input value={form.address} onChange={(e) => set("address")(e.target.value)} />
              </div>
              <div>
                <Label>City</Label>
                <Input value={form.city} onChange={(e) => set("city")(e.target.value)} />
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label hint="Shown to residents">Estate office phone</Label>
                <Input
                  type="tel"
                  value={form.phone}
                  onChange={(e) => set("phone")(e.target.value)}
                  placeholder="+234…"
                />
              </div>
              <div>
                <Label hint="Shown to residents">Estate office email</Label>
                <Input
                  type="email"
                  value={form.email}
                  onChange={(e) => set("email")(e.target.value)}
                  placeholder="office@…"
                />
              </div>
            </div>
            <div>
              <Label hint="Residents see these under More">House rules</Label>
              <Textarea
                rows={7}
                value={form.rules}
                onChange={(e) => set("rules")(e.target.value)}
                placeholder={"e.g.\nNo unregistered visitors after 10pm.\nSpeed limit 20 km/h."}
              />
            </div>
            <Button type="submit" disabled={save.isPending} className="justify-self-start">
              {save.isPending ? "Saving…" : "Save estate details"}
            </Button>
          </form>
        </Card>

        <Card className="self-start">
          <h2 className="font-display text-xl">Estate link name</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Fixed when the estate was created. Join links and invite codes already include it, so
            residents rarely need to type it.
          </p>
          <div className="mt-3 flex items-center gap-2 rounded-xl bg-background/60 px-3 py-2 hairline">
            <code className="flex-1 truncate text-gold">{estate?.slug}</code>
            <button
              type="button"
              aria-label="Copy estate link name"
              className="rounded-lg p-1.5 text-muted-foreground hover:text-foreground"
              onClick={() =>
                navigator.clipboard
                  .writeText(estate?.slug ?? "")
                  .then(() => toast.success("Copied."))
                  .catch(() => toast(estate?.slug ?? ""))
              }
            >
              <Copy className="h-4 w-4" />
            </button>
          </div>
          <p className="mt-4 text-sm text-muted-foreground">
            To bring people in, create a code on the{" "}
            <Link to="/app/manager" className="text-gold hover:underline">
              overview
            </Link>{" "}
            and copy its join link, or add them on{" "}
            <Link to="/app/manager/people" className="text-gold hover:underline">
              Residents & guards
            </Link>
            .
          </p>
          {joinBase && (
            <p className="mt-3 break-all text-xs text-muted-foreground">
              Residents without a link can open {joinBase}/onboarding/resident and enter their code.
            </p>
          )}
        </Card>
      </div>
    </AppShell>
  );
}
