import { createFileRoute } from "@tanstack/react-router";
import MyVilaLanding from "@/components/MyVilaLanding";
import { homePageHead } from "@/lib/seo";

export const Route = createFileRoute("/")({
  head: () => homePageHead(),
  component: MyVilaLanding,
});
