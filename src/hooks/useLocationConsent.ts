import { useCallback, useSyncExternalStore } from "react";
import { useAuth } from "@/contexts/AuthContext";

type ConsentState = "granted" | "denied" | null;
const EVENT = "myvila-location-consent-changed";

export function locationConsentKey(userId: string) {
  return `myvila_location_consent:${userId}`;
}

function subscribe(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(EVENT, callback);
  };
}

export function useLocationConsent() {
  const { user } = useAuth();
  const userId = user?.id;
  const read = useCallback((): ConsentState => {
    if (!userId) return null;
    try {
      const value = localStorage.getItem(locationConsentKey(userId));
      return value === "granted" || value === "denied" ? value : null;
    } catch {
      return null;
    }
  }, [userId]);
  const consent = useSyncExternalStore(subscribe, read, () => null);
  const write = useCallback(
    (value: Exclude<ConsentState, null>) => {
      if (!userId) return;
      try {
        localStorage.setItem(locationConsentKey(userId), value);
      } catch {
        return;
      }
      window.dispatchEvent(new Event(EVENT));
    },
    [userId],
  );
  const grant = useCallback(() => write("granted"), [write]);
  const deny = useCallback(() => write("denied"), [write]);
  return { consent, grant, deny };
}
