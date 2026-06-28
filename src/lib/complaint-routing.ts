export const COMPLAINT_CATEGORIES = [
  { value: "general", label: "General", routedTo: "Chairman" },
  { value: "maintenance", label: "Maintenance", routedTo: "Block Head" },
  { value: "security", label: "Security", routedTo: "Security Lead" },
  { value: "noise", label: "Noise", routedTo: "Block Head" },
  { value: "billing", label: "Billing", routedTo: "Treasurer" },
] as const;

export type ComplaintCategory = (typeof COMPLAINT_CATEGORIES)[number]["value"];

export function complaintRouteLabel(category: string) {
  return COMPLAINT_CATEGORIES.find((c) => c.value === category)?.routedTo ?? "Estate management";
}
