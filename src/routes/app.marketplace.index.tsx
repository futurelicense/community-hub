import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { AppShell, Button } from "@/components/AppShell";
import {
  ShoppingCart,
  ShoppingBag,
  UtensilsCrossed,
  ChevronRight,
  Sparkles,
  Truck,
} from "lucide-react";
import { requireEstateModule } from "@/lib/guards";
import { useCart } from "@/hooks/useMarketplace";
import {
  MarketplaceCartSheet,
  MarketplaceSuccessBanner,
} from "@/components/marketplace/MarketplaceCartSheet";

export const Route = createFileRoute("/app/marketplace/")({
  beforeLoad: () => requireEstateModule("marketplace"),
  component: MarketplaceHub,
});

const SECTIONS = [
  {
    to: "/app/marketplace/buy" as const,
    title: "Oya Buy",
    tagline: "Groceries, gas, pharmacy & home essentials",
    desc: "Stock up from verified estate vendors. Same-day delivery by your estate rider.",
    emoji: "🛒",
    icon: ShoppingBag,
    gradient: "from-primary/25 via-primary/10 to-background",
    glow: "shadow-[0_0_40px_-8px] shadow-primary/30",
    accent: "text-gold",
    chip: "Always Open",
    delay: "0ms",
  },
  {
    to: "/app/marketplace/eat" as const,
    title: "Oya Eat",
    tagline: "Hot meals, snacks & local favourites",
    desc: "Order from estate kitchens and food vendors. Fresh meals delivered to your door.",
    emoji: "🍲",
    icon: UtensilsCrossed,
    gradient: "from-accent/25 via-accent/10 to-background",
    glow: "shadow-[0_0_40px_-8px] shadow-accent/30",
    accent: "text-accent",
    chip: "30 min avg",
    delay: "120ms",
  },
];

function MarketplaceHub() {
  const { data: cart = [] } = useCart();
  const [cartOpen, setCartOpen] = useState(false);
  const [success, setSuccess] = useState<string | null>(null);

  const cartCount = cart.reduce((s, i) => s + i.qty, 0);

  return (
    <AppShell
      title="Community marketplace"
      subtitle="Verified vendors. Estate-scoped delivery."
      actions={
        <Button onClick={() => setCartOpen(true)}>
          <ShoppingCart className="h-4 w-4" /> Cart ({cartCount})
        </Button>
      }
    >
      {success && <MarketplaceSuccessBanner message={success} onDismiss={() => setSuccess(null)} />}

      <div className="mb-8 animate-in fade-in slide-in-from-bottom-3 duration-500 fill-mode-both">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Sparkles className="h-4 w-4 text-gold" />
          <span>What do you need today?</span>
        </div>
        <p className="mt-1 max-w-lg text-sm leading-relaxed text-muted-foreground">
          Choose a section below — everything is delivered within your estate by trusted riders.
        </p>
      </div>

      <div className="grid gap-5 sm:grid-cols-2 md:grid-cols-2 lg:max-w-4xl">
        {SECTIONS.map((section) => (
          <Link
            key={section.to}
            to={section.to}
            className="group block animate-in fade-in slide-in-from-bottom-6 duration-700 fill-mode-both"
            style={{ animationDelay: section.delay }}
          >
            <article
              className={
                "relative flex h-full min-h-[280px] flex-col overflow-hidden rounded-3xl hairline bg-card p-6 transition-all duration-500 " +
                "hover:-translate-y-1.5 hover:shadow-card active:scale-[0.99] " +
                section.glow
              }
            >
              <div
                className={
                  "pointer-events-none absolute inset-0 bg-gradient-to-br opacity-60 transition-opacity duration-500 group-hover:opacity-100 " +
                  section.gradient
                }
              />
              <div className="pointer-events-none absolute -right-6 top-1/2 h-32 w-32 -translate-y-1/2 rounded-full bg-primary/5 blur-2xl transition-transform duration-700 group-hover:scale-150" />

              <div className="relative flex flex-1 flex-col">
                <div className="flex items-start justify-between gap-3">
                  <div
                    className={
                      "grid h-14 w-14 place-items-center rounded-2xl text-2xl shadow-card transition-transform duration-500 group-hover:scale-110 group-hover:rotate-3 " +
                      (section.to.includes("buy") ? "bg-gold-gradient" : "bg-accent-gradient")
                    }
                  >
                    {section.emoji}
                  </div>
                  <span className="rounded-full bg-background/60 px-3 py-1 text-xs font-medium hairline backdrop-blur-sm">
                    {section.chip}
                  </span>
                </div>

                <div className="mt-5 flex items-center gap-2">
                  <section.icon className={"h-4 w-4 " + section.accent} />
                  <span
                    className={"text-xs font-semibold uppercase tracking-widest " + section.accent}
                  >
                    {section.tagline}
                  </span>
                </div>

                <h2 className="mt-2 font-display text-3xl transition-colors duration-300 group-hover:text-gold">
                  {section.title}
                </h2>
                <p className="mt-2 flex-1 text-sm leading-relaxed text-muted-foreground">
                  {section.desc}
                </p>

                <div className="mt-6 flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <Truck className="h-3.5 w-3.5" />
                    Estate rider delivery
                  </span>
                  <span
                    className={
                      "flex items-center gap-1 text-sm font-semibold transition-transform duration-300 group-hover:translate-x-1 " +
                      section.accent
                    }
                  >
                    Browse
                    <ChevronRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5" />
                  </span>
                </div>
              </div>
            </article>
          </Link>
        ))}
      </div>

      <MarketplaceCartSheet
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        onSuccess={(msg) => {
          setSuccess(msg);
          setTimeout(() => setSuccess(null), 6000);
        }}
      />
    </AppShell>
  );
}
