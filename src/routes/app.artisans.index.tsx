import { createFileRoute, Link } from "@tanstack/react-router";
import { AppShell, Badge, Card } from "@/components/AppShell";
import { requireEstateModule } from "@/lib/guards";
import { ARTISAN_VERTICAL_LIST } from "@/lib/artisan-verticals";
import { useBookings } from "@/hooks/useArtisans";
import { ChevronRight, Sparkles, ShieldCheck, Clock } from "lucide-react";
import { timeAgo } from "@/lib/format";

export const Route = createFileRoute("/app/artisans/")({
  beforeLoad: () => requireEstateModule("artisans"),
  component: ArtisansHubPage,
});

function ArtisansHubPage() {
  const { data: bookings = [] } = useBookings();
  const recent = bookings.slice(0, 3);

  return (
    <AppShell title="Home services" subtitle="Book trusted pros — health, beauty & cleaning.">
      <div className="mb-8 animate-in fade-in slide-in-from-bottom-3 duration-500">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Sparkles className="h-4 w-4 text-gold" />
          <span>What do you need help with?</span>
        </div>
        <p className="mt-1 max-w-lg text-sm leading-relaxed text-muted-foreground">
          Choose a service below. All providers are verified and estate access is handled
          automatically.
        </p>
      </div>

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:max-w-5xl">
        {ARTISAN_VERTICAL_LIST.map((vertical, index) => {
          const Icon = vertical.icon;
          return (
            <Link
              key={vertical.id}
              to={vertical.route}
              className="group block animate-in fade-in slide-in-from-bottom-6 duration-700 fill-mode-both"
              style={{ animationDelay: `${index * 80}ms` }}
            >
              <article
                className={
                  "relative flex h-full min-h-[240px] flex-col overflow-hidden rounded-3xl hairline bg-card p-6 transition-all duration-500 " +
                  "hover:-translate-y-1.5 hover:shadow-card active:scale-[0.99] " +
                  vertical.glow
                }
              >
                <div
                  className={
                    "pointer-events-none absolute inset-0 bg-gradient-to-br opacity-60 transition-opacity duration-500 group-hover:opacity-100 " +
                    vertical.gradient
                  }
                />
                <div className="relative flex flex-1 flex-col">
                  <div className="flex items-start justify-between gap-3">
                    <div className="grid h-14 w-14 place-items-center rounded-2xl text-2xl shadow-card transition-transform duration-500 group-hover:scale-110">
                      {vertical.emoji}
                    </div>
                    <span className="rounded-full bg-background/60 px-3 py-1 text-xs font-medium hairline backdrop-blur-sm">
                      {vertical.chip}
                    </span>
                  </div>

                  <div className="mt-5 flex items-center gap-2">
                    <Icon className={`h-4 w-4 ${vertical.accent}`} />
                    <span
                      className={`text-xs font-semibold uppercase tracking-widest ${vertical.accent}`}
                    >
                      {vertical.tagline}
                    </span>
                  </div>

                  <h2 className="mt-2 font-display text-3xl transition-colors duration-300 group-hover:text-gold">
                    {vertical.title}
                  </h2>
                  <p className="mt-2 flex-1 text-sm leading-relaxed text-muted-foreground">
                    {vertical.description}
                  </p>

                  <div className="mt-6 flex items-center justify-between">
                    <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      <ShieldCheck className="h-3.5 w-3.5" />
                      Verified providers
                    </span>
                    <span
                      className={
                        "flex items-center gap-1 text-sm font-semibold transition-transform duration-300 group-hover:translate-x-1 " +
                        vertical.accent
                      }
                    >
                      Browse
                      <ChevronRight className="h-4 w-4" />
                    </span>
                  </div>
                </div>
              </article>
            </Link>
          );
        })}
      </div>

      {recent.length > 0 && (
        <Card className="mt-10">
          <h2 className="font-display text-xl">Recent bookings</h2>
          <ul className="mt-4 space-y-2">
            {recent.map((b) => (
              <li
                key={b.id}
                className="flex items-center gap-3 rounded-xl bg-background/50 p-3 hairline"
              >
                <Clock className="h-4 w-4 text-muted-foreground" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">
                    {b.artisanName} · {b.category}
                  </p>
                  <p className="text-xs text-muted-foreground">{timeAgo(b.createdAt)}</p>
                </div>
                <Badge tone={b.status === "completed" ? "success" : "gold"}>{b.status}</Badge>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </AppShell>
  );
}
