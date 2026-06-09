import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { AppShell, Button, Input, Label, Badge } from "@/components/AppShell";
import { MobileCard, SectionTitle } from "@/components/resident/MobileCard";
import { GatePassPreview } from "@/components/resident/GatePassPreview";
import { Check, Copy, Download, Share2, User, Phone, Car, Clock, Sparkles } from "lucide-react";
import { requireRole } from "@/lib/guards";
import { useCreateVisitor } from "@/hooks/useVisitors";
import { useAuth } from "@/contexts/AuthContext";
import { shareVisitorInvite, downloadBlob } from "@/lib/share";
import { renderVisitorPassImage } from "@/lib/visitor-pass-image";
import { parseEstateBranding } from "@/lib/estate-branding";

export const Route = createFileRoute("/app/visitors/new")({
  beforeLoad: () => requireRole("resident"),
  component: NewVisitor,
});

const DURATION_PRESETS = [
  { label: "2h", hours: 2 },
  { label: "6h", hours: 6 },
  { label: "12h", hours: 12 },
  { label: "24h", hours: 24 },
] as const;

function toLocalInput(d: Date) {
  return d.toISOString().slice(0, 16);
}

function NewVisitor() {
  const navigate = useNavigate();
  const { membership, estate } = useAuth();
  const branding = parseEstateBranding(estate?.branding);
  const createVisitor = useCreateVisitor();
  const [form, setForm] = useState({
    name: "",
    phone: "",
    vehicle: "",
    validFrom: toLocalInput(new Date()),
    validTo: toLocalInput(new Date(Date.now() + 1000 * 60 * 60 * 6)),
  });
  const [code, setCode] = useState<string | null>(null);
  const [passBlob, setPassBlob] = useState<Blob | null>(null);
  const [copied, setCopied] = useState(false);
  const [shareDone, setShareDone] = useState<string | null>(null);
  const [buildingPass, setBuildingPass] = useState(false);

  const applyDuration = (hours: number) => {
    const from = new Date();
    const to = new Date(from.getTime() + hours * 60 * 60 * 1000);
    setForm((f) => ({ ...f, validFrom: toLocalInput(from), validTo: toLocalInput(to) }));
  };

  const buildPass = async (visitorCode: string) => {
    setBuildingPass(true);
    try {
      const blob = await renderVisitorPassImage({
        guestName: form.name,
        code: visitorCode,
        estateName: estate?.name ?? "Estate",
        hostUnit: membership?.unit_label ?? "—",
        validFrom: form.validFrom,
        validTo: form.validTo,
        vehicle: form.vehicle || null,
        brandName: branding.display_name ?? "MyVila",
      });
      setPassBlob(blob);
    } finally {
      setBuildingPass(false);
    }
  };

  const generate = async () => {
    if (!form.name || !form.phone) return;
    const result = await createVisitor.mutateAsync({
      name: form.name,
      phone: form.phone,
      vehicle: form.vehicle || undefined,
      validFrom: form.validFrom,
      validTo: form.validTo,
    });
    const c = result.code;
    setCode(c);
    await buildPass(c);
  };

  const copy = () => {
    if (!code) return;
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const share = async () => {
    if (!code) return;
    try {
      const blob =
        passBlob ??
        (await renderVisitorPassImage({
          guestName: form.name,
          code,
          estateName: estate?.name ?? "Estate",
          hostUnit: membership?.unit_label ?? "—",
          validFrom: form.validFrom,
          validTo: form.validTo,
          vehicle: form.vehicle || null,
          brandName: branding.display_name ?? "MyVila",
        }));
      const result = await shareVisitorInvite(
        {
          guestName: form.name,
          code,
          estateName: estate?.name ?? "Estate",
          hostUnit: membership?.unit_label ?? "—",
          validFrom: new Date(form.validFrom).toLocaleString(),
          validTo: new Date(form.validTo).toLocaleString(),
          vehicle: form.vehicle || null,
        },
        blob,
      );
      setShareDone(
        result === "shared-image" ? "Shared" : result === "shared" ? "Shared" : "Copied",
      );
      setTimeout(() => setShareDone(null), 2000);
    } catch {
      /* cancelled */
    }
  };

  const downloadPass = async () => {
    if (!code) return;
    const blob =
      passBlob ??
      (await renderVisitorPassImage({
        guestName: form.name,
        code,
        estateName: estate?.name ?? "Estate",
        hostUnit: membership?.unit_label ?? "—",
        validFrom: form.validFrom,
        validTo: form.validTo,
        vehicle: form.vehicle || null,
        brandName: branding.display_name ?? "MyVila",
      }));
    await downloadBlob(blob, `visitor-pass-${code}.png`);
  };

  const canGenerate = Boolean(form.name.trim() && form.phone.trim());
  const isBusy = createVisitor.isPending || buildingPass;

  return (
    <AppShell
      title="Invite a guest"
      subtitle={code ? "Ready to share — send to your guest" : "Step 1: fill in details · Step 2: preview the pass below"}
    >
      <SectionTitle>Guest details</SectionTitle>
      <MobileCard className="space-y-4 !p-4">
        <div>
          <Label>Full name</Label>
          <div className="relative">
            <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              className="!pl-10"
              placeholder="e.g. Adaeze Johnson"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </div>
        </div>
        <div>
          <Label>Phone</Label>
          <div className="relative">
            <Phone className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              className="!pl-10"
              placeholder="+234 801 234 5678"
              inputMode="tel"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
            />
          </div>
        </div>
        <div>
          <Label hint="Optional">Vehicle plate</Label>
          <div className="relative">
            <Car className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              className="!pl-10 uppercase"
              placeholder="ABC-123-DE"
              value={form.vehicle}
              onChange={(e) => setForm({ ...form, vehicle: e.target.value.toUpperCase() })}
            />
          </div>
        </div>
      </MobileCard>

      <SectionTitle className="mt-6">Visit window</SectionTitle>
      <MobileCard className="space-y-4 !p-4">
        <div>
          <Label hint="Quick pick">Duration</Label>
          <div className="flex flex-wrap gap-2">
            {DURATION_PRESETS.map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => applyDuration(p.hours)}
                className="rounded-full hairline bg-background/60 px-3 py-1.5 text-xs font-medium text-foreground transition active:scale-95 hover:bg-primary/10"
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>
        <div>
          <Label>Valid from</Label>
          <div className="relative">
            <Clock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              className="!pl-10"
              type="datetime-local"
              value={form.validFrom}
              onChange={(e) => setForm({ ...form, validFrom: e.target.value })}
            />
          </div>
        </div>
        <div>
          <Label>Valid until</Label>
          <div className="relative">
            <Clock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              className="!pl-10"
              type="datetime-local"
              value={form.validTo}
              onChange={(e) => setForm({ ...form, validTo: e.target.value })}
            />
          </div>
        </div>
      </MobileCard>

      {createVisitor.isError && (
        <p className="mt-4 text-sm text-destructive">{(createVisitor.error as Error).message}</p>
      )}

      <div className="mt-6 space-y-3">
        <Button
          className="w-full !rounded-2xl !py-3.5"
          onClick={generate}
          disabled={!canGenerate || isBusy}
        >
          <Sparkles className="h-4 w-4" />
          {isBusy ? "Generating pass…" : code ? "Regenerate gate pass" : "Generate gate pass"}
        </Button>
        <button
          type="button"
          onClick={() => navigate({ to: "/app/visitors" })}
          className="w-full py-2 text-sm text-muted-foreground hover:text-foreground"
        >
          {code ? "Done — back to visitors" : "Cancel"}
        </button>
      </div>

      <SectionTitle
        className="mt-8"
        action={
          <Badge tone={code ? "success" : "muted"}>{code ? "Active" : "Preview"}</Badge>
        }
      >
        Gate pass
      </SectionTitle>
      <GatePassPreview
        guestName={form.name}
        code={code}
        estateName={estate?.name ?? "Estate"}
        hostUnit={membership?.unit_label ?? "—"}
        validFrom={form.validFrom}
        validTo={form.validTo}
        vehicle={form.vehicle || null}
        brandName={branding.display_name ?? "MyVila"}
        draft={!code}
      />

      {code && (
        <div className="mt-4 grid grid-cols-3 gap-2">
          <Button variant="outline" className="!rounded-xl !text-xs" onClick={copy}>
            {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
            {copied ? "Copied" : "Code"}
          </Button>
          <Button variant="outline" className="!rounded-xl !text-xs" onClick={downloadPass}>
            <Download className="h-4 w-4" />
            Save
          </Button>
          <Button variant="outline" className="!rounded-xl !text-xs" onClick={share}>
            <Share2 className="h-4 w-4" />
            {shareDone ?? "Share"}
          </Button>
        </div>
      )}

      <p className="mt-4 pb-6 text-center text-xs text-muted-foreground">
        {code
          ? "Share the pass image on WhatsApp or show it full-screen at the gate."
          : "The preview updates as you type. Generate to activate the code and QR."}
      </p>
    </AppShell>
  );
}
