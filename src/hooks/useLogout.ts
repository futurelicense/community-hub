import { useCallback } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useAuth } from "@/contexts/AuthContext";

/** Sign out and return to login (works from any app shell). */
export function useLogout() {
  const { signOut } = useAuth();
  const navigate = useNavigate();

  return useCallback(async () => {
    await signOut();
    navigate({ to: "/login", replace: true });
  }, [signOut, navigate]);
}
