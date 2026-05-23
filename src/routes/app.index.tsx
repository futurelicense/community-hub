import { createFileRoute, redirect, Link } from "@tanstack/react-router";
import { AppShell, Card } from "@/components/AppShell";
import { ROLES, getStoredRole, setStoredRole, type Role } from "@/lib/role";
import { ArrowRight, Building2, ShieldCheck, Users } from "lucide-react";

export const Route = createFileRoute("/app/")({
  beforeLoad: () => {
    const r = getStoredRole();
    if (r) throw redirect({ to: ROLES.find((x) => x.id === r)!.home });
  },
  component: RolePicker,
});

const iconFor: Record<Role, React.ComponentType<{ className?: string }>> = {
  resident: Users,
  guard: ShieldCheck,
  manager: Building2,
};

function RolePicker() {
  const pick = (r: Role) => {
    setStoredRole(r);
    window.location.href = ROLES.find((x) => x.id === r)!.home;
  };

  return (
    <AppShell title="Choose your workspace" subtitle="Pick the dashboard that matches your role in the estate.">
      <div className="mx-auto grid max-w-4xl gap-4 sm:grid-cols-3">
        {ROLES.map((r) => {
          const Icon = iconFor[r.id];
          return (
            <button
              key={r.id}
              onClick={() => pick(r.id)}
              className="group text-left"
            >
              <Card className="h-full transition hover:-translate-y-0.5 hover:shadow-card">
                <div className="grid h-11 w-11 place-items-center rounded-xl bg-gold-gradient text-primary-foreground shadow-glow">
                  <Icon className="h-5 w-5" />
                </div>
                <div className="mt-4 font-display text-xl">{r.label}</div>
                <p className="mt-1 text-sm text-muted-foreground">{r.tagline}</p>
                <div className="mt-6 inline-flex items-center gap-1.5 text-sm text-gold">
                  Enter dashboard <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" />
                </div>
              </Card>
            </button>
          );
        })}
      </div>

      <div className="mx-auto mt-8 max-w-4xl text-center text-xs text-muted-foreground">
        Need to set up an estate first? <Link to="/onboarding/estate" className="text-gold hover:underline">Start onboarding →</Link>
      </div>
    </AppShell>
  );
}
