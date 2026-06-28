import type { LucideIcon } from "lucide-react";

type MarketplaceSectionHeroProps = {
  emoji: string;
  title: string;
  subtitle: string;
  icon: LucideIcon;
  variant: "buy" | "eat";
  stats?: { label: string; value: string }[];
};

export function MarketplaceSectionHero({
  emoji,
  title,
  subtitle,
  icon: Icon,
  variant,
  stats,
}: MarketplaceSectionHeroProps) {
  const isBuy = variant === "buy";

  return (
    <div
      className={
        "relative mb-8 overflow-hidden rounded-3xl hairline p-5 sm:p-6 md:p-8 animate-in fade-in slide-in-from-bottom-4 duration-700 fill-mode-both " +
        (isBuy
          ? "bg-gradient-to-br from-primary/20 via-card to-background"
          : "bg-gradient-to-br from-accent/20 via-card to-background")
      }
    >
      <div className="pointer-events-none absolute -right-8 -top-8 h-40 w-40 rounded-full bg-primary/10 blur-3xl animate-pulse" />
      <div
        className={
          "pointer-events-none absolute -bottom-12 -left-12 h-48 w-48 rounded-full blur-3xl " +
          (isBuy ? "bg-primary/15" : "bg-accent/15")
        }
      />

      <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-4">
          <div
            className={
              "grid h-16 w-16 shrink-0 place-items-center rounded-2xl text-3xl shadow-card transition-transform duration-500 hover:scale-105 " +
              (isBuy ? "bg-gold-gradient" : "bg-accent-gradient")
            }
          >
            {emoji}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <Icon className={"h-5 w-5 " + (isBuy ? "text-gold" : "text-accent")} />
              <span
                className={
                  "text-xs font-semibold uppercase tracking-widest " +
                  (isBuy ? "text-gold" : "text-accent")
                }
              >
                {isBuy ? "Shop & essentials" : "Food & dining"}
              </span>
            </div>
            <h2 className="mt-1 font-display text-3xl sm:text-4xl">{title}</h2>
            <p className="mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
              {subtitle}
            </p>
          </div>
        </div>

        {stats && stats.length > 0 && (
          <div className="flex gap-3 sm:flex-col sm:gap-2">
            {stats.map((s) => (
              <div
                key={s.label}
                className="rounded-xl bg-background/50 px-4 py-2.5 hairline backdrop-blur-sm"
              >
                <div className="text-xs text-muted-foreground">{s.label}</div>
                <div className={"font-display text-lg " + (isBuy ? "text-gold" : "text-accent")}>
                  {s.value}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
