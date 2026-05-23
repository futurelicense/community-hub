import { useEffect, useState } from "react";

export type Role = "resident" | "guard" | "manager";

export const ROLES: { id: Role; label: string; tagline: string; home: string }[] = [
  { id: "resident", label: "Resident", tagline: "Household, visitors, wallet, marketplace", home: "/app/resident" },
  { id: "guard", label: "Security", tagline: "Gate scanner, visitor log, incidents", home: "/app/guard" },
  { id: "manager", label: "Estate Manager", tagline: "Residents, levies, notices, analytics", home: "/app/manager" },
];

const KEY = "thumbit-role-v1";

export function getStoredRole(): Role | null {
  if (typeof window === "undefined") return null;
  const v = localStorage.getItem(KEY);
  return v === "resident" || v === "guard" || v === "manager" ? v : null;
}

export function setStoredRole(r: Role | null) {
  if (typeof window === "undefined") return;
  if (r) localStorage.setItem(KEY, r);
  else localStorage.removeItem(KEY);
  window.dispatchEvent(new Event("thumbit:role"));
}

export function useRole() {
  const [role, setRole] = useState<Role | null>(null);
  useEffect(() => {
    setRole(getStoredRole());
    const h = () => setRole(getStoredRole());
    window.addEventListener("thumbit:role", h);
    window.addEventListener("storage", h);
    return () => {
      window.removeEventListener("thumbit:role", h);
      window.removeEventListener("storage", h);
    };
  }, []);
  return {
    role,
    setRole: (r: Role | null) => {
      setStoredRole(r);
      setRole(r);
    },
  };
}

export function roleMeta(r: Role) {
  return ROLES.find((x) => x.id === r)!;
}
