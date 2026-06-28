import { createFileRoute } from "@tanstack/react-router";
import { requireEstateModule } from "@/lib/guards";
import { OyaWashExperience } from "@/components/marketplace/oya-wash/OyaWashExperience";

export const Route = createFileRoute("/app/artisans/wash")({
  beforeLoad: () => requireEstateModule("artisans"),
  component: OyaWashExperience,
});
