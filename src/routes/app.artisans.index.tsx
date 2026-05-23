import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { AppShell, Card, Button, Input, Label, Badge } from "@/components/AppShell";
import { useStore, formatNaira, timeAgo } from "@/lib/store";
import { Wrench, Star, Clock, MapPin, X, Check, Zap } from "lucide-react";

export const Route = createFileRoute("/app/artisans/")({
  component: Artisans,
});

type Artisan = {
  id: string;
  name: string;
  category: string;
  rating: number;
  jobs: number;
  rate: number;
  eta: string;
  distance: string;
  verified: boolean;
  emergency: boolean;
  emoji: string;
};

const CATEGORIES = ["All", "Plumbing", "Electrical", "AC Repair", "Cleaning", "Carpentry", "Painting", "Locksmith"];

const ARTISANS: Artisan[] = [
  { id: "a1", name: "Tunde Okafor", category: "AC Repair", rating: 4.9, jobs: 142, rate: 8000, eta: "25 min", distance: "1.2km", verified: true, emergency: true, emoji: "🧊" },
  { id: "a2", name: "Bola Adekunle", category: "Plumbing", rating: 4.8, jobs: 211, rate: 6500, eta: "35 min", distance: "2.1km", verified: true, emergency: true, emoji: "🔧" },
  { id: "a3", name: "Chinedu Eze", category: "Electrical", rating: 4.9, jobs: 178, rate: 7500, eta: "20 min", distance: "0.8km", verified: true, emergency: true, emoji: "⚡" },
  { id: "a4", name: "Funmi Ade", category: "Cleaning", rating: 5.0, jobs: 86, rate: 12000, eta: "1 hr", distance: "3.4km", verified: true, emergency: false, emoji: "🧽" },
  { id: "a5", name: "Kola Bamidele", category: "Carpentry", rating: 4.7, jobs: 64, rate: 9000, eta: "45 min", distance: "1.8km", verified: true, emergency: false, emoji: "🪚" },
  { id: "a6", name: "Ahmed Yusuf", category: "Painting", rating: 4.8, jobs: 38, rate: 15000, eta: "Tomorrow", distance: "4.0km", verified: true, emergency: false, emoji: "🎨" },
  { id: "a7", name: "Segun Ola", category: "Locksmith", rating: 4.9, jobs: 92, rate: 5500, eta: "30 min", distance: "1.5km", verified: true, emergency: true, emoji: "🔐" },
];

function Artisans() {
  const { store, update } = useStore();
  const [cat, setCat] = useState("All");
  const [emergency, setEmergency] = useState(false);
  const [selected, setSelected] = useState<Artisan | null>(null);
  const [description, setDescription] = useState("");
  const [when, setWhen] = useState(new Date(Date.now() + 1000 * 60 * 60 * 2).toISOString().slice(0, 16));
  const [success, setSuccess] = useState<string | null>(null);

  const filtered = ARTISANS.filter((a) => (cat === "All" || a.category === cat) && (!emergency || a.emergency));

  const book = () => {
    if (!selected) return;
    update((s) => ({
      ...s,
      bookings: [
        {
          id: crypto.randomUUID(),
          artisanId: selected.id,
          artisanName: selected.name,
          category: selected.category,
          description,
          scheduledFor: when,
          status: "pending",
          createdAt: Date.now(),
        },
        ...s.bookings,
      ],
    }));
    setSelected(null);
    setDescription("");
    setSuccess(`${selected.name} has been notified. ETA ${selected.eta}.`);
    setTimeout(() => setSuccess(null), 4000);
  };

  return (
    <AppShell title="Verified artisans" subtitle="Trusted plumbers, electricians, AC techs and more — booked in seconds.">
      {success && (
        <div className="mb-6 flex items-center gap-3 rounded-2xl bg-success/10 p-4 hairline border-success/30">
          <div className="grid h-9 w-9 place-items-center rounded-lg bg-success/20 text-success"><Check className="h-4 w-4" /></div>
          <div className="text-sm">{success}</div>
        </div>
      )}

      {/* Filters */}
      <div className="mb-6 flex flex-wrap items-center gap-3">
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((c) => (
            <button
              key={c}
              onClick={() => setCat(c)}
              className={"rounded-full px-4 py-1.5 text-sm transition " + (cat === c ? "bg-gold-gradient text-primary-foreground shadow-glow" : "hairline text-muted-foreground hover:text-foreground hover:bg-card")}
            >
              {c}
            </button>
          ))}
        </div>
        <button
          onClick={() => setEmergency((v) => !v)}
          className={"ml-auto inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-sm transition " + (emergency ? "bg-destructive text-destructive-foreground" : "hairline text-muted-foreground hover:text-foreground")}
        >
          <Zap className="h-3.5 w-3.5" /> Emergency only
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((a) => (
          <Card key={a.id} className="!p-5">
            <div className="flex items-start gap-3">
              <div className="grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br from-primary/20 to-background text-3xl">{a.emoji}</div>
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <div className="font-medium">{a.name}</div>
                  {a.verified && <Badge tone="gold">Verified</Badge>}
                </div>
                <div className="text-xs text-muted-foreground">{a.category}</div>
                <div className="mt-1 flex items-center gap-1 text-xs">
                  <Star className="h-3 w-3 fill-current text-gold" />
                  <span className="text-foreground">{a.rating}</span>
                  <span className="text-muted-foreground">· {a.jobs} jobs</span>
                </div>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl bg-background/50 p-3 hairline text-center text-xs">
              <div><Clock className="mx-auto h-3.5 w-3.5 text-gold" /><div className="mt-1">{a.eta}</div></div>
              <div><MapPin className="mx-auto h-3.5 w-3.5 text-gold" /><div className="mt-1">{a.distance}</div></div>
              <div><div className="font-display text-sm text-gold">{formatNaira(a.rate)}</div><div className="mt-0.5 text-muted-foreground">from</div></div>
            </div>

            <div className="mt-4 flex gap-2">
              <Button className="flex-1" onClick={() => setSelected(a)}>Book</Button>
              {a.emergency && <Button variant="outline"><Zap className="h-3.5 w-3.5" /></Button>}
            </div>
          </Card>
        ))}
      </div>

      {/* My bookings */}
      {store.bookings.length > 0 && (
        <Card className="mt-8">
          <h2 className="font-display text-2xl">Your bookings</h2>
          <ul className="mt-4 space-y-2">
            {store.bookings.map((b) => (
              <li key={b.id} className="flex items-center gap-3 rounded-xl bg-background/50 p-3 hairline">
                <div className="grid h-10 w-10 place-items-center rounded-lg bg-primary/15 text-gold"><Wrench className="h-4 w-4" /></div>
                <div className="flex-1">
                  <div className="text-sm font-medium">{b.artisanName} · {b.category}</div>
                  <div className="text-xs text-muted-foreground">{b.description || "No description"} · {timeAgo(b.createdAt)}</div>
                </div>
                <Badge tone={b.status === "completed" ? "success" : "gold"}>{b.status}</Badge>
              </li>
            ))}
          </ul>
        </Card>
      )}

      {/* Booking modal */}
      {selected && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-background/70 backdrop-blur-sm p-4" onClick={() => setSelected(null)}>
          <Card className="w-full max-w-lg" >
            <div onClick={(e) => e.stopPropagation()}>
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br from-primary/20 to-background text-2xl">{selected.emoji}</div>
                  <div>
                    <div className="font-display text-xl">{selected.name}</div>
                    <div className="text-xs text-muted-foreground">{selected.category} · ★ {selected.rating}</div>
                  </div>
                </div>
                <button onClick={() => setSelected(null)} className="grid h-9 w-9 place-items-center rounded-lg hairline"><X className="h-4 w-4" /></button>
              </div>

              <div className="mt-5 grid gap-4">
                <div>
                  <Label>Describe the issue</Label>
                  <textarea
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    rows={3}
                    placeholder="e.g. AC unit in master bedroom not cooling, started yesterday."
                    className="w-full rounded-xl border border-border bg-background/60 px-4 py-2.5 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30"
                  />
                </div>
                <div>
                  <Label>Preferred time</Label>
                  <Input type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} />
                </div>
                <div className="rounded-xl bg-primary/10 p-4 hairline text-sm">
                  <div className="flex justify-between"><span className="text-muted-foreground">Service fee (from)</span><span className="font-display text-gold">{formatNaira(selected.rate)}</span></div>
                  <div className="mt-1 flex justify-between"><span className="text-muted-foreground">Estate access</span><span className="text-success">Auto-generated</span></div>
                </div>
              </div>

              <div className="mt-5 flex justify-end gap-2">
                <Button variant="ghost" onClick={() => setSelected(null)}>Cancel</Button>
                <Button onClick={book}>Confirm booking</Button>
              </div>
            </div>
          </Card>
        </div>
      )}
    </AppShell>
  );
}
