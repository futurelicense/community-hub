import type { LucideIcon } from "lucide-react";
import { Sparkles, Stethoscope, Droplets } from "lucide-react";

export type ArtisanVerticalId = "med" | "glow" | "wash";

export type ArtisanVerticalConfig = {
  id: ArtisanVerticalId;
  title: string;
  tagline: string;
  description: string;
  emoji: string;
  icon: LucideIcon;
  gradient: string;
  glow: string;
  accent: string;
  chip: string;
  route: `/app/artisans/${ArtisanVerticalId}`;
  categories: string[];
  emergencyLabel?: string;
};

export const ARTISAN_VERTICALS: Record<ArtisanVerticalId, ArtisanVerticalConfig> = {
  med: {
    id: "med",
    title: "Oya Med",
    tagline: "Pharmacy & medications",
    description:
      "Browse verified pharmacies, order OTC and prescription medications with delivery or pickup.",
    emoji: "💊",
    icon: Stethoscope,
    gradient: "from-emerald-500/20 via-emerald-500/5 to-background",
    glow: "shadow-[0_0_40px_-8px] shadow-emerald-500/25",
    accent: "text-emerald-500",
    chip: "Licensed pharmacies",
    route: "/app/artisans/med",
    categories: ["All", "OTC", "Prescription", "Controlled"],
  },
  glow: {
    id: "glow",
    title: "Oya Glow",
    tagline: "Beauty & wellness",
    description: "Browse salons and book hair, nails, makeup and spa — walk-in or at-home service.",
    emoji: "✨",
    icon: Sparkles,
    gradient: "from-fuchsia-500/20 via-fuchsia-500/5 to-background",
    glow: "shadow-[0_0_40px_-8px] shadow-fuchsia-500/25",
    accent: "text-fuchsia-400",
    chip: "At-home glam",
    route: "/app/artisans/glow",
    categories: ["All", "Hair", "Braids", "Makeup", "Nails", "Spa & massage"],
  },
  wash: {
    id: "wash",
    title: "Oya Wash",
    tagline: "Laundry & cleaning",
    description:
      "Pick a laundry shop, add items, schedule pickup — we collect, clean and deliver back.",
    emoji: "🧺",
    icon: Droplets,
    gradient: "from-sky-500/20 via-sky-500/5 to-background",
    glow: "shadow-[0_0_40px_-8px] shadow-sky-500/25",
    accent: "text-sky-400",
    chip: "Pickup & delivery",
    route: "/app/artisans/wash",
    categories: ["All", "Wash & fold", "Wash & iron", "Dry cleaning", "Express"],
  },
};

export const ARTISAN_VERTICAL_LIST = Object.values(ARTISAN_VERTICALS);

export function getArtisanVertical(id: string): ArtisanVerticalConfig | undefined {
  return ARTISAN_VERTICALS[id as ArtisanVerticalId];
}
