import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { AppShell, Card, Button, Input, Label, Badge } from "@/components/AppShell";
import { Check, Copy, Download, Share2 } from "lucide-react";
import { requireRole } from "@/lib/guards";
import { useCreateVisitor } from "@/hooks/useVisitors";
import { useAuth } from "@/contexts/AuthContext";
import { shareVisitorInvite, downloadBlob } from "@/lib/share";
import { blobToDataUrl, renderVisitorPassImage } from "@/lib/visitor-pass-image";
import { parseEstateBranding } from "@/lib/estate-branding";

export const Route = createFileRoute("/app/visitors/new")({
  beforeLoad: () => requireRole("resident"),
  component: NewVisitor,
});

function NewVisitor() {
  const navigate = useNavigate();
  const { membership, estate } = useAuth();
  const branding = parseEstateBranding(estate?.branding);
  const createVisitor = useCreateVisitor();
  const [form, setForm] = useState({
    name: "",
    phone: "",
    vehicle: "",
    validFrom: new Date().toISOString().slice(0, 16),
    validTo: new Date(Date.now() + 1000 * 60 * 60 * 6).toISOString().slice(0, 16),
  });
  const [code, setCode] = useState<string | null>(null);
  const [passImageUrl, setPassImageUrl] = useState<string | null>(null);
  const [passBlob, setPassBlob] = useState<Blob | null>(null);
  const [copied, setCopied] = useState(false);
  const [shareDone, setShareDone] = useState<string | null>(null);
  const [buildingPass, setBuildingPass] = useState(false);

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
      setPassImageUrl(await blobToDataUrl(blob));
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

  useEffect(() => {
    return () => {
      if (passImageUrl?.startsWith("blob:")) URL.revokeObjectURL(passImageUrl);
    };
  }, [passImageUrl]);

  const copy = () => {
    if (!code) return;
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const share = async () => {
    if (!code) return;
    try {
      const blob = passBlob ?? (await renderVisitorPassImage({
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
        result === "shared-image" ? "Shared image" : result === "shared" ? "Shared" : "Copied invite",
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

  return (
    <AppShell title="New visitor invite" subtitle="Generate a gate pass image with QR for your guest.">
      <div className="grid gap-6 lg:grid-cols-[1fr_440px]">
        <Card>
          <h2 className="font-display text-2xl">Visitor details</h2>
          <div className="mt-5 grid gap-4">
            <div>
              <Label>Full name</Label>
              <Input placeholder="e.g. Adaeze Johnson" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label>Phone</Label>
                <Input placeholder="+234..." value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
              </div>
              <div>
                <Label hint="Optional">Vehicle plate</Label>
                <Input placeholder="ABC-123-DE" value={form.vehicle} onChange={(e) => setForm({ ...form, vehicle: e.target.value.toUpperCase() })} />
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label>Valid from</Label>
                <Input type="datetime-local" value={form.validFrom} onChange={(e) => setForm({ ...form, validFrom: e.target.value })} />
              </div>
              <div>
                <Label>Valid until</Label>
                <Input type="datetime-local" value={form.validTo} onChange={(e) => setForm({ ...form, validTo: e.target.value })} />
              </div>
            </div>
          </div>
          <div className="mt-6 flex items-center justify-between border-t border-border pt-5">
            <button onClick={() => navigate({ to: "/app/visitors" })} className="text-sm text-muted-foreground hover:text-foreground">
              Cancel
            </button>
            <Button onClick={generate} disabled={!form.name || !form.phone || createVisitor.isPending || buildingPass}>
              {createVisitor.isPending || buildingPass ? "Generating…" : code ? "Regenerate pass" : "Generate gate pass"}
            </Button>
          </div>
          {createVisitor.isError && (
            <p className="mt-3 text-sm text-destructive">{(createVisitor.error as Error).message}</p>
          )}
        </Card>

        <Card className="flex flex-col items-center text-center">
          <Badge tone={code ? "success" : "muted"}>{code ? "Active invite" : "Awaiting details"}</Badge>
          <div className="mt-6 w-full max-w-[320px] overflow-hidden rounded-2xl border border-border bg-white shadow-sm">
            {passImageUrl ? (
              <img src={passImageUrl} alt="Visitor gate pass" className="w-full" />
            ) : (
              <div className="grid h-[480px] place-items-center text-sm text-muted-foreground">Gate pass preview</div>
            )}
          </div>
          {code && (
            <>
              <div className="mt-5 flex flex-wrap justify-center gap-2">
                <Button variant="outline" onClick={copy}>
                  {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />} {copied ? "Copied" : "Copy code"}
                </Button>
                <Button variant="outline" onClick={downloadPass}>
                  <Download className="h-4 w-4" /> Download image
                </Button>
                <Button variant="outline" onClick={share}>
                  <Share2 className="h-4 w-4" /> {shareDone ?? "Share image"}
                </Button>
              </div>
              <p className="mt-5 max-w-xs text-xs text-muted-foreground">
                Share the gate pass image on WhatsApp or show it full-screen at the gate. The guard scans the QR or
                enters the 6-character code.
              </p>
            </>
          )}
        </Card>
      </div>
    </AppShell>
  );
}
