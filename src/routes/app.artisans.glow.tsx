import { createFileRoute } from "@tanstack/react-router";
import { requireEstateModule } from "@/lib/guards";
import { OyaGlowExperience } from "@/components/marketplace/oya-glow/OyaGlowExperience";

export const Route = createFileRoute("/app/artisans/glow")({
  beforeLoad: () => requireEstateModule("artisans"),
  component: OyaGlowExperience,
});
