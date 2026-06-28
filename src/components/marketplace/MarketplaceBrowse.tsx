import { useState } from "react";
import { Card, Button, Badge } from "@/components/AppShell";
import { formatNaira } from "@/lib/format";
import { ShoppingBag, Plus, Search } from "lucide-react";
import { useProducts, useCartMutations } from "@/hooks/useMarketplace";

type MarketplaceBrowseProps = {
  categories: string[];
  matchProduct: (category: string) => boolean;
  searchPlaceholder?: string;
  emptyTitle?: string;
  emptyHint?: string;
  staggerBase?: number;
};

export function MarketplaceBrowse({
  categories,
  matchProduct,
  searchPlaceholder = "Search products, vendors...",
  emptyTitle = "Nothing matches",
  emptyHint = "Try a different category or search term.",
  staggerBase = 0,
}: MarketplaceBrowseProps) {
  const { data: products = [], isLoading, isError, error, refetch } = useProducts();
  const { addToCart } = useCartMutations();
  const [cat, setCat] = useState("All");
  const [query, setQuery] = useState("");

  const sectionProducts = products.filter((p) => matchProduct(p.category ?? "General"));

  const filtered = sectionProducts.filter((p) => {
    const name = (p.name ?? "").toLowerCase();
    const q = query.toLowerCase();
    return (cat === "All" || p.category === cat) && (!q || name.includes(q));
  });

  return (
    <>
      <div className="mb-6 space-y-4 animate-in fade-in slide-in-from-bottom-3 duration-500 fill-mode-both">
        <div className="relative max-w-md">
          <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-muted-foreground" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={searchPlaceholder}
            className="w-full rounded-full border border-border bg-card/60 py-2.5 pl-10 pr-4 text-sm transition focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          {categories.map((c, i) => (
            <button
              key={c}
              onClick={() => setCat(c)}
              style={{ animationDelay: `${(staggerBase + i) * 60}ms` }}
              className={
                "rounded-full px-4 py-1.5 text-sm transition animate-in fade-in slide-in-from-bottom-2 duration-400 fill-mode-both " +
                (cat === c
                  ? "bg-gold-gradient text-primary-foreground shadow-glow scale-105"
                  : "hairline text-muted-foreground hover:text-foreground hover:bg-card hover:scale-[1.02]")
              }
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      {isError ? (
        <Card className="!p-12 text-center animate-in fade-in duration-500">
          <h2 className="font-display text-xl">Could not load products</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            {(error as Error)?.message ?? "Please check your connection and try again."}
          </p>
          <Button className="mt-6" onClick={() => void refetch()}>
            Try again
          </Button>
        </Card>
      ) : isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div
              key={i}
              className="overflow-hidden rounded-2xl hairline bg-card animate-pulse"
              style={{ animationDelay: `${i * 80}ms` }}
            >
              <div className="h-36 bg-primary/10" />
              <div className="space-y-2 p-4">
                <div className="h-4 w-16 rounded bg-muted" />
                <div className="h-4 w-full rounded bg-muted" />
                <div className="h-4 w-2/3 rounded bg-muted" />
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4">
          {filtered.map((p, i) => (
            <div
              key={p.id}
              style={{ animationDelay: `${(staggerBase + i) * 50}ms` }}
              className="group flex flex-col overflow-hidden rounded-2xl hairline bg-card transition hover:-translate-y-1 hover:shadow-card animate-in fade-in slide-in-from-bottom-4 duration-500 fill-mode-both"
            >
              <div className="relative grid h-36 place-items-center overflow-hidden bg-gradient-to-br from-primary/15 to-background text-6xl">
                <span className="transition-transform duration-500 group-hover:scale-110">
                  {p.emoji}
                </span>
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-card/80 via-transparent to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
              </div>
              <div className="flex flex-1 flex-col p-4">
                <Badge tone="muted">{p.category}</Badge>
                <h3 className="mt-2 text-sm font-medium leading-snug">{p.name}</h3>
                <div className="mt-1 text-xs text-muted-foreground">
                  {p.vendor} · per {p.unit}
                </div>
                <div className="mt-3 flex items-center justify-between">
                  <div className="font-display text-lg text-gold">{formatNaira(p.price)}</div>
                  <button
                    onClick={() => addToCart.mutate(p.id)}
                    className="grid h-9 w-9 place-items-center rounded-full bg-gold-gradient text-primary-foreground shadow-glow transition hover:scale-110 hover:brightness-110 active:scale-95"
                    aria-label="Add to cart"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {!isLoading && !isError && filtered.length === 0 && (
        <Card className="!p-12 text-center animate-in fade-in zoom-in-95 duration-500">
          <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-primary/15 text-gold">
            <ShoppingBag className="h-6 w-6" />
          </div>
          <h2 className="mt-4 font-display text-2xl">{emptyTitle}</h2>
          <p className="mt-2 text-sm text-muted-foreground">{emptyHint}</p>
        </Card>
      )}
    </>
  );
}
