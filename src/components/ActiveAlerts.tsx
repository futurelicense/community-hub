import { useQuery } from "@tanstack/react-query";
import { AlertTriangle, MapPin } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/AppShell";
import { supabase } from "@/lib/supabase/client";
import { timeAgo } from "@/lib/format";
import { openStreetMapUrl } from "@/lib/location";
import { useAcknowledgeIncident, useIncidents } from "@/hooks/useIncidents";

/**
 * Open panic alerts and incidents, pinned to the top of staff screens until someone
 * acknowledges them. Renders nothing when all is clear.
 */
export function ActiveAlerts({ className = "" }: { className?: string }) {
  const { data: incidents = [] } = useIncidents();
  const acknowledge = useAcknowledgeIncident();
  const open = incidents
    .filter((i) => i.status === "open")
    .sort((a, b) =>
      a.incident_type === b.incident_type
        ? b.created_at.localeCompare(a.created_at)
        : a.incident_type === "panic"
          ? -1
          : 1,
    );
  const reporterIds = [...new Set(open.map((i) => i.reported_by))];

  const { data: reporters = {} } = useQuery({
    queryKey: ["incident-reporters", reporterIds.join(",")],
    enabled: reporterIds.length > 0,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("estate_members")
        .select("id, unit_label, role, profiles(full_name)")
        .in("id", reporterIds);
      if (error) throw error;
      const map: Record<string, string> = {};
      for (const m of data ?? []) {
        const name = (m.profiles as { full_name: string | null } | null)?.full_name;
        const where = m.role === "resident" && m.unit_label ? `Unit ${m.unit_label}` : m.role;
        map[m.id] = [name, where].filter(Boolean).join(" · ");
      }
      return map;
    },
  });

  if (open.length === 0) return null;

  return (
    <section aria-label="Active alerts" aria-live="assertive" className={"space-y-3 " + className}>
      {open.map((inc) => {
        const panic = inc.incident_type === "panic";
        return (
          <div
            key={inc.id}
            className={
              "rounded-2xl border p-4 " +
              (panic
                ? "border-destructive/60 bg-destructive/15 shadow-[0_0_40px_-12px] shadow-destructive"
                : "border-gold/40 bg-primary/10")
            }
          >
            <div className="flex items-start gap-3">
              <div
                className={
                  "grid h-11 w-11 shrink-0 place-items-center rounded-xl " +
                  (panic
                    ? "animate-pulse bg-destructive text-destructive-foreground"
                    : "bg-primary/20 text-gold")
                }
              >
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1">
                <div className={"font-semibold " + (panic ? "text-destructive" : "")}>
                  {panic ? "PANIC ALERT" : inc.title}
                </div>
                <div className="text-sm">
                  {reporters[inc.reported_by] ?? "Reported by a member"}
                </div>
                {inc.description && (
                  <p className="mt-1 text-sm text-muted-foreground">{inc.description}</p>
                )}
                <div className="mt-1 text-xs text-muted-foreground">
                  {timeAgo(inc.created_at)}
                  {inc.location ? ` · ${inc.location}` : ""}
                </div>
              </div>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {inc.latitude != null && inc.longitude != null && (
                <a
                  href={openStreetMapUrl(inc.latitude, inc.longitude)}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-medium hairline hover:bg-background/60"
                >
                  <MapPin className="h-4 w-4" /> Open map
                </a>
              )}
              <Button
                variant={panic ? "danger" : "primary"}
                disabled={acknowledge.isPending}
                onClick={() =>
                  acknowledge
                    .mutateAsync(inc.id)
                    .then(() => toast.success("Acknowledged. Others can see you're responding."))
                    .catch((e: Error) => toast.error(e.message))
                }
              >
                I'm responding
              </Button>
            </div>
          </div>
        );
      })}
    </section>
  );
}
