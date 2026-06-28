import { createFileRoute } from "@tanstack/react-router";
import { requireEstateModule } from "@/lib/guards";
import { OyaEatPage } from "@/components/marketplace/oya-eat/OyaEatExperience";

export const Route = createFileRoute("/app/marketplace/eat")({
  beforeLoad: () => requireEstateModule("marketplace"),
  component: OyaEatPage,
});
