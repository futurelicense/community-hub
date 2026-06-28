import { createFileRoute } from "@tanstack/react-router";
import { requireEstateModule } from "@/lib/guards";
import { OyaBuyExperience } from "@/components/marketplace/oya-buy/OyaBuyExperience";

export const Route = createFileRoute("/app/marketplace/buy")({
  beforeLoad: () => requireEstateModule("marketplace"),
  component: OyaBuyPage,
});

function OyaBuyPage() {
  return <OyaBuyExperience />;
}
