import { Link } from "@tanstack/react-router";
import type { LucideIcon } from "lucide-react";
import { ChevronRight } from "lucide-react";

export type QuickAction = {
  to: string;
  icon: LucideIcon;
  label: string;
  desc: string;
  primary?: boolean;
};

export function ResidentQuickActions({ actions }: { actions: QuickAction[] }) {
  if (actions.length === 0) return null;

  return (
    <div className="grid gap-3 md:grid-cols-2">
      {actions.map((a) => (
        <Link key={a.to} to={a.to} className="group block">
          <div className="resident-menu-row flex items-center gap-4 rounded-2xl hairline bg-card px-4 shadow-card transition active:scale-[0.99] hover:bg-card/90">
            <div className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-primary/15 text-gold">
              <a.icon className="h-7 w-7" strokeWidth={2} />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-lg font-semibold leading-tight">{a.label}</div>
              <div className="mt-1 text-sm leading-snug text-muted-foreground">{a.desc}</div>
            </div>
            <ChevronRight className="h-6 w-6 shrink-0 text-gold" />
          </div>
        </Link>
      ))}
    </div>
  );
}
