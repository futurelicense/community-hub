export type Role = "resident" | "guard" | "manager";

export const ROLES: { id: Role; label: string; tagline: string; home: string }[] = [
  { id: "resident", label: "Resident", tagline: "Household, visitors, wallet, marketplace", home: "/app/resident" },
  { id: "guard", label: "Security", tagline: "Gate scanner, visitor log, incidents", home: "/app/guard" },
  { id: "manager", label: "Estate Manager", tagline: "Residents, levies, notices, analytics", home: "/app/manager" },
];

export function roleMeta(r: Role) {
  return ROLES.find((x) => x.id === r)!;
}
