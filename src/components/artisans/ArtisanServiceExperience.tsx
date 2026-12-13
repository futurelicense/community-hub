import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { AppShell, Card, Button, Input, Label, Badge } from "@/components/AppShell";
import { formatNaira, timeAgo } from "@/lib/format";
import { ArrowLeft, Star, Clock, MapPin, X, Check, Zap, Wrench } from "lucide-react";
import { useArtisans, useBookings, useCreateBooking } from "@/hooks/useArtisans";
import type { ArtisanVerticalConfig } from "@/lib/artisan-verticals";
import type { Artisan } from "@/lib/supabase/database.types";

type Props = {
  vertical: ArtisanVerticalConfig;
};

export function ArtisanServiceExperience({ vertical }: Props) {
  const { data: artisans = [], isLoading } = useArtisans(vertical.id);
  const { data: bookings = [] } = useBookings();
  const createBooking = useCreateBooking();
  const [cat, setCat] = useState("All");
  const [emergency, setEmergency] = useState(false);
  const [selected, setSelected] = useState<Artisan | null>(null);
  const [description, setDescription] = useState("");
  const [address, setAddress] = useState("");
  const [when, setWhen] = useState(
    new Date(Date.now() + 1000 * 60 * 60 * 2).toISOString().slice(0, 16),
  );
  const [success, setSuccess] = useState<string | null>(null);

  const filtered = artisans.filter(
    (a) => (cat === "All" || a.category === cat) && (!emergency || a.emergency),
  );

  const verticalBookings = bookings.filter((b) => b.vertical === vertical.id);

  const book = async () => {
    if (!selected) return;
    const fullDescription = [
      description.trim(),
      address.trim() ? `Location: ${address.trim()}` : "",
    ]
      .filter(Boolean)
      .join("\n");
    await createBooking.mutateAsync({
      artisanId: selected.id,
      description: fullDescription || `${vertical.title} service request`,
      scheduledFor: when,
    });
    setSelected(null);
    setDescription("");
    setAddress("");
    setSuccess(`${selected.name} has been notified. ETA ${selected.eta ?? "soon"}.`);
    setTimeout(() => setSuccess(null), 5000);
  };

  const Icon = vertical.icon;

  return (
    <AppShell
      title={vertical.title}
      subtitle={vertical.tagline}
      actions={
        <Link
          to="/app/artisans"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          All services
        </Link>
      }
    >
      <div className="mb-6 flex items-start gap-3 rounded-2xl hairline bg-card p-4">
        <div className="grid h-12 w-12 place-items-center rounded-xl bg-gradient-to-br from-primary/20 to-background text-2xl">
          {vertical.emoji}
        </div>
        <div>
          <p className="text-sm text-muted-foreground">{vertical.description}</p>
          <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
            <Icon className={`h-3.5 w-3.5 ${vertical.accent}`} />
            Powered by MyVila · verified providers
          </p>
        </div>
      </div>

      {success && (
        <div className="mb-6 flex items-center gap-3 rounded-2xl bg-success/10 p-4 hairline border-success/30">
          <div className="grid h-9 w-9 place-items-center rounded-lg bg-success/20 text-success">
            <Check className="h-4 w-4" />
          </div>
          <div className="text-sm">{success}</div>
        </div>
      )}

      <div className="mb-6 flex flex-wrap items-center gap-3">
        <div className="flex flex-wrap gap-2">
          {vertical.categories.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCat(c)}
              className={
                "rounded-full px-4 py-1.5 text-sm transition " +
                (cat === c
                  ? "bg-gold-gradient text-primary-foreground shadow-glow"
                  : "hairline text-muted-foreground hover:text-foreground hover:bg-card")
              }
            >
              {c}
            </button>
          ))}
        </div>
        {vertical.id === "med" && (
          <button
            type="button"
            onClick={() => setEmergency((v) => !v)}
            className={
              "ml-auto inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-sm transition " +
              (emergency
                ? "bg-destructive text-destructive-foreground"
                : "hairline text-muted-foreground hover:text-foreground")
            }
          >
            <Zap className="h-3.5 w-3.5" /> {vertical.emergencyLabel ?? "Emergency only"}
          </button>
        )}
      </div>

      {isLoading ? (
        <Card className="!p-12 text-center text-sm text-muted-foreground">Loading providers…</Card>
      ) : filtered.length === 0 ? (
        <Card className="!p-12 text-center text-sm text-muted-foreground">
          No providers match your filters. Try another category or check back soon.
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3">
          {filtered.map((a) => (
            <Card key={a.id} className="!p-5">
              <div className="flex items-start gap-3">
                <div className="grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br from-primary/20 to-background text-3xl">
                  {a.emoji}
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <div className="font-medium">{a.name}</div>
                    {a.verified && <Badge tone="gold">Verified</Badge>}
                  </div>
                  <div className="text-xs text-muted-foreground">{a.category}</div>
                  <div className="mt-1 flex items-center gap-1 text-xs">
                    <Star className="h-3 w-3 fill-current text-gold" />
                    <span className="text-foreground">{a.rating}</span>
                    <span className="text-muted-foreground">· {a.jobs_count} jobs</span>
                  </div>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl bg-background/50 p-3 hairline text-center text-xs">
                <div>
                  <Clock className="mx-auto h-3.5 w-3.5 text-gold" />
                  <div className="mt-1">{a.eta}</div>
                </div>
                <div>
                  <MapPin className="mx-auto h-3.5 w-3.5 text-gold" />
                  <div className="mt-1">{a.distance}</div>
                </div>
                <div>
                  <div className={`font-display text-sm ${vertical.accent}`}>
                    {formatNaira(a.rate_from)}
                  </div>
                  <div className="mt-0.5 text-muted-foreground">from</div>
                </div>
              </div>

              <div className="mt-4 flex gap-2">
                <Button className="flex-1" onClick={() => setSelected(a)}>
                  Book
                </Button>
                {a.emergency && (
                  <Button
                    variant="outline"
                    onClick={() => {
                      setSelected(a);
                      setDescription(`URGENT ${vertical.title}: immediate assistance required.`);
                    }}
                    aria-label="Emergency book"
                  >
                    <Zap className="h-3.5 w-3.5" />
                  </Button>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}

      {verticalBookings.length > 0 && (
        <Card className="mt-8">
          <h2 className="font-display text-2xl">Your {vertical.title} bookings</h2>
          <ul className="mt-4 space-y-2">
            {verticalBookings.map((b) => (
              <li
                key={b.id}
                className="flex items-center gap-3 rounded-xl bg-background/50 p-3 hairline"
              >
                <div className="grid h-10 w-10 place-items-center rounded-lg bg-primary/15 text-gold">
                  <Wrench className="h-4 w-4" />
                </div>
                <div className="flex-1">
                  <div className="text-sm font-medium">
                    {b.artisanName} · {b.category}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {b.description || "No description"} · {timeAgo(b.createdAt)}
                  </div>
                </div>
                <Badge tone={b.status === "completed" ? "success" : "gold"}>{b.status}</Badge>
              </li>
            ))}
          </ul>
        </Card>
      )}

      {selected && (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-background/70 backdrop-blur-sm p-4"
          onClick={() => setSelected(null)}
        >
          <Card className="w-full max-w-lg">
            <div onClick={(e) => e.stopPropagation()}>
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br from-primary/20 to-background text-2xl">
                    {selected.emoji}
                  </div>
                  <div>
                    <div className="font-display text-xl">{selected.name}</div>
                    <div className="text-xs text-muted-foreground">
                      {selected.category} · ★ {selected.rating}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  className="grid h-9 w-9 place-items-center rounded-lg hairline"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-5 grid gap-4">
                <div>
                  <Label>Describe what you need</Label>
                  <textarea
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    rows={3}
                    placeholder={
                      vertical.id === "med"
                        ? "e.g. Post-surgery wound dressing, vitals check for elderly parent."
                        : vertical.id === "glow"
                          ? "e.g. Bridal makeup trial, silk press, full spa package."
                          : vertical.id === "wash"
                            ? "e.g. 2 bags laundry pickup, 3-bedroom deep clean Saturday."
                            : "Describe the service you need."
                    }
                    className="w-full rounded-xl border border-border bg-background/60 px-4 py-2.5 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30"
                  />
                </div>
                <div>
                  <Label>Service location</Label>
                  <Input
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="Unit / block / pickup point"
                  />
                </div>
                <div>
                  <Label>Preferred time</Label>
                  <Input
                    type="datetime-local"
                    value={when}
                    onChange={(e) => setWhen(e.target.value)}
                  />
                </div>
                <div className="rounded-xl bg-primary/10 p-4 hairline text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Service fee (from)</span>
                    <span className={`font-display ${vertical.accent}`}>
                      {formatNaira(selected.rate_from)}
                    </span>
                  </div>
                  <div className="mt-1 flex justify-between">
                    <span className="text-muted-foreground">Estate access</span>
                    <span className="text-success">Auto-generated</span>
                  </div>
                </div>
              </div>

              <div className="mt-5 flex justify-end gap-2">
                <Button variant="ghost" onClick={() => setSelected(null)}>
                  Cancel
                </Button>
                <Button onClick={() => void book()} disabled={createBooking.isPending}>
                  Confirm booking
                </Button>
              </div>
            </div>
          </Card>
        </div>
      )}
    </AppShell>
  );
}
