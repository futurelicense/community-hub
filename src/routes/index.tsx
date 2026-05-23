import { createFileRoute } from "@tanstack/react-router";
import ThumbItLanding from "@/components/ThumbItLanding";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "ThumbIt — The Operating System for Modern Residential Communities" },
      {
        name: "description",
        content:
          "ThumbIt unifies estate operations, resident life, secure access, commerce, artisans, delivery, payments and real estate intelligence into one ecosystem.",
      },
      { property: "og:title", content: "ThumbIt — Connected living. Smarter communities." },
      {
        property: "og:description",
        content:
          "One platform for residents, estate admins, security, vendors, artisans and delivery agents.",
      },
    ],
  }),
  component: ThumbItLanding,
});
