import { useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import {
  applyEstateBrandingToDocument,
  clearEstateBrandingFromDocument,
  parseEstateBranding,
} from "@/lib/estate-branding";

/** Applies per-estate whitelabel CSS variables for signed-in estate members. */
export function EstateBrandingEffect() {
  const { estate, membership } = useAuth();

  useEffect(() => {
    if (!estate) {
      clearEstateBrandingFromDocument();
      return;
    }
    const branding = parseEstateBranding((estate as { branding?: unknown }).branding);
    applyEstateBrandingToDocument(branding, estate.name);
    return () => clearEstateBrandingFromDocument();
  }, [estate, membership?.estate_id]);

  return null;
}
