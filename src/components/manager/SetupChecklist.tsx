import { Link } from "@tanstack/react-router";
import { CheckCircle2, ChevronRight, Circle, Hourglass } from "lucide-react";
import { Card } from "@/components/AppShell";
import { useAuth } from "@/contexts/AuthContext";
import { useSetupChecklist } from "@/hooks/useEstateSetup";

/**
 * First-day guide for estate managers: shown until every step is done, and always while the
 * estate is waiting for platform approval.
 */
export function SetupChecklist() {
  const { estate } = useAuth();
  const { data: steps = [], isLoading } = useSetupChecklist();
  const pending = estate?.status === "pending";
  const done = steps.filter((s) => s.done).length;
  if (isLoading || (!pending && steps.length > 0 && done === steps.length)) return null;

  return (
    <div className="mb-6 space-y-4">
      {pending && (
        <div
          className="flex items-start gap-3 rounded-2xl border border-gold/40 bg-primary/10 p-4"
          role="status"
        >
          <Hourglass className="mt-0.5 h-5 w-5 shrink-0 text-gold" />
          <div className="text-sm">
            <p className="font-medium">Waiting for MyVila to approve your estate</p>
            <p className="mt-0.5 text-muted-foreground">
              Finish the steps below meanwhile. Residents and guards can join as soon as it's
              approved, usually within a working day.
            </p>
          </div>
        </div>
      )}
      {steps.length > 0 && (
        <Card>
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display text-xl">Get your estate ready</h2>
            <span className="text-sm text-muted-foreground">
              {done} of {steps.length} done
            </span>
          </div>
          <div
            className="mt-3 h-1.5 overflow-hidden rounded-full bg-muted"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={steps.length}
            aria-valuenow={done}
            aria-label="Setup progress"
          >
            <div
              className="h-full rounded-full bg-gold-gradient transition-all"
              style={{ width: `${(done / steps.length) * 100}%` }}
            />
          </div>
          <ol className="mt-4 divide-y divide-border">
            {steps.map((s) => (
              <li key={s.key}>
                <Link to={s.to} className="flex items-center gap-3 py-3 group">
                  {s.done ? (
                    <CheckCircle2 className="h-5 w-5 shrink-0 text-success" aria-label="Done" />
                  ) : (
                    <Circle className="h-5 w-5 shrink-0 text-muted-foreground" aria-label="To do" />
                  )}
                  <div className="min-w-0 flex-1">
                    <div
                      className={
                        "text-sm font-medium " +
                        (s.done ? "text-muted-foreground line-through" : "")
                      }
                    >
                      {s.label}
                    </div>
                    {!s.done && <div className="text-xs text-muted-foreground">{s.hint}</div>}
                  </div>
                  {!s.done && (
                    <ChevronRight className="h-4 w-4 text-muted-foreground transition group-hover:translate-x-0.5" />
                  )}
                </Link>
              </li>
            ))}
          </ol>
        </Card>
      )}
    </div>
  );
}
