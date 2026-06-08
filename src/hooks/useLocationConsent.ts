import { useState, useCallback, useEffect } from "react";

type ConsentState = "granted" | "denied" | null;

const KEY = "myvila_location_consent";

function readConsent(): ConsentState {
  try {
    const v = localStorage.getItem(KEY);
    if (v === "granted" || v === "denied") return v;
  } catch {
    // SSR / private browsing
  }
  return null;
}

function writeConsent(value: "granted" | "denied") {
  try {
    localStorage.setItem(KEY, value);
  } catch {
    // ignore
  }
}

export function useLocationConsent() {
  const [consent, setConsent] = useState<ConsentState>(null);

  useEffect(() => {
    setConsent(readConsent());
  }, []);

  const grant = useCallback(() => {
    writeConsent("granted");
    setConsent("granted");
  }, []);

  const deny = useCallback(() => {
    writeConsent("denied");
    setConsent("denied");
  }, []);

  return { consent, grant, deny };
}
