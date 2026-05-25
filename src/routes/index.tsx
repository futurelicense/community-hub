import { createFileRoute } from "@tanstack/react-router";
import MyVilaLanding from "@/components/MyVilaLanding";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "MyVila App — Intelligent operating system for residential estates" },
      {
        name: "description",
        content:
          "MyVila unifies gate security, resident life, levies, and estate operations in one platform. Book a demo for your gated community.",
      },
      { property: "og:title", content: "MyVila App — VilaNow Intelligence for estates" },
      {
        property: "og:description",
        content:
          "Pitch-ready platform for GRCs and estate managers: QR access, digital levies, whitelabel app, and live gate intelligence.",
      },
      { name: "theme-color", content: "#050505" },
    ],
  }),
  component: MyVilaLanding,
});
