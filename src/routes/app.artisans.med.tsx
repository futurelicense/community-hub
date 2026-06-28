import { createFileRoute } from "@tanstack/react-router";
import { requireEstateModule } from "@/lib/guards";
import { OyaMedExperience } from "@/components/marketplace/oya-med/OyaMedExperience";

export const Route = createFileRoute("/app/artisans/med")({
  beforeLoad: () => requireEstateModule("artisans"),
  component: OyaMedExperience,
});
