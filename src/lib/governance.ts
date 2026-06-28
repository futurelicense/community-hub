export type GovernanceScope = "estate" | "block" | "finance" | "security" | "maintenance";
export type MeetingCadence = "weekly" | "monthly" | "quarterly" | "one_off";
export type MeetingStatus = "scheduled" | "in_progress" | "completed" | "cancelled";
export type ActionItemStatus = "open" | "in_progress" | "done" | "cancelled";

export const CADENCE_LABELS: Record<MeetingCadence, string> = {
  weekly: "Weekly",
  monthly: "Monthly",
  quarterly: "Quarterly",
  one_off: "One-off",
};

export const MEETING_STATUS_LABELS: Record<MeetingStatus, string> = {
  scheduled: "Scheduled",
  in_progress: "In progress",
  completed: "Completed",
  cancelled: "Cancelled",
};

export const SCOPE_LABELS: Record<GovernanceScope, string> = {
  estate: "Estate-wide",
  block: "Block / street",
  finance: "Finance",
  security: "Security",
  maintenance: "Maintenance",
};

export function formatMeetingWhen(iso: string) {
  return new Date(iso).toLocaleString("en-NG", {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}
