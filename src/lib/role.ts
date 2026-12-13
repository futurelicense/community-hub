export type Role = "resident" | "guard" | "manager";
export type AppPersona = Role | "platform_admin";

export const ROLES: { id: Role; label: string; tagline: string; home: string }[] = [
  {
    id: "resident",
    label: "Resident",
    tagline: "Household, visitors, wallet, marketplace",
    home: "/app/resident",
  },
  {
    id: "guard",
    label: "Security",
    tagline: "Gate scanner, visitor log, incidents",
    home: "/app/guard",
  },
  {
    id: "manager",
    label: "Estate Manager",
    tagline: "Residents, levies, notices, analytics",
    home: "/app/manager",
  },
];

export const PLATFORM_ADMIN_HOME = "/app/admin";

export function roleMeta(r: AppPersona) {
  if (r === "platform_admin") {
    return {
      id: "platform_admin" as const,
      label: "Platform Admin",
      tagline: "Manage estates, managers, and residents",
      home: PLATFORM_ADMIN_HOME,
    };
  }
  return ROLES.find((x) => x.id === r)!;
}
