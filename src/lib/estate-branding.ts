export type EstateBranding = {
  display_name?: string;
  logo_url?: string;
  favicon_url?: string;
  primary_color?: string;
  accent_color?: string;
  custom_domain?: string;
  support_email?: string;
  support_phone?: string;
  welcome_tagline?: string;
  hide_powered_by?: boolean;
};

export function parseEstateBranding(raw: unknown): EstateBranding {
  if (!raw || typeof raw !== "object") return {};
  return raw as EstateBranding;
}

function hexToHslChannels(hex: string): string | null {
  const h = hex.replace("#", "").trim();
  if (!/^[0-9a-f]{6}$/i.test(h)) return null;
  const r = parseInt(h.slice(0, 2), 16) / 255;
  const g = parseInt(h.slice(2, 4), 16) / 255;
  const b = parseInt(h.slice(4, 6), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let hue = 0;
  let sat = 0;
  const lum = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    sat = lum > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r:
        hue = ((g - b) / d + (g < b ? 6 : 0)) / 6;
        break;
      case g:
        hue = ((b - r) / d + 2) / 6;
        break;
      default:
        hue = ((r - g) / d + 4) / 6;
    }
  }
  return `${Math.round(hue * 360)} ${Math.round(sat * 100)}% ${Math.round(lum * 100)}%`;
}

export function applyEstateBrandingToDocument(branding: EstateBranding, estateName?: string) {
  const root = document.documentElement;
  const primary = branding.primary_color ? hexToHslChannels(branding.primary_color) : null;
  const accent = branding.accent_color ? hexToHslChannels(branding.accent_color) : null;

  if (primary) root.style.setProperty("--primary", primary);
  else root.style.removeProperty("--primary");

  if (accent) root.style.setProperty("--accent", accent);
  else root.style.removeProperty("--accent");

  const title = branding.display_name?.trim() || estateName;
  if (title) document.title = title;
}

export function clearEstateBrandingFromDocument() {
  const root = document.documentElement;
  root.style.removeProperty("--primary");
  root.style.removeProperty("--accent");
}
