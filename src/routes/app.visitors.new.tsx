import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import QRCode from "qrcode";
import { AppShell, Card, Button, Input, Label, Badge } from "@/components/AppShell";
import { Check, Copy, Download, Share2 } from "lucide-react";
import { requireRole } from "@/lib/guards";
import { useCreateVisitor } from "@/hooks/useVisitors";
import { useAuth } from "@/contexts/AuthContext";
import { shareVisitorInvite } from "@/lib/share";

export const Route = createFileRoute("/app/visitors/new")({
  beforeLoad: () => requireRole("resident"),
  component: NewVisitor,
});

function NewVisitor() {
  const navigate = useNavigate();
  const { membership, estate } = useAuth();
  const createVisitor = useCreateVisitor();
  const [form, setForm] = useState({
    name: "",
    phone: "",
    vehicle: "",
    validFrom: new Date().toISOString().slice(0, 16),
    validTo: new Date(Date.now() + 1000 * 60 * 60 * 6).toISOString().slice(0, 16),
  });
  const [code, setCode] = useState<string | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [shareDone, setShareDone] = useState<string | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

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
    const unit = membership?.unit_label ?? "14B";
    // Plain code scans fastest; JSON kept for backward compatibility with parseVisitorQrPayload
    const payload = c;
    const url = await QRCode.toDataURL(payload, {
      width: 512,
      margin: 2,
      color: { dark: "#000000", light: "#FFFFFF" },
      errorCorrectionLevel: "H",
    });
    setQrDataUrl(url);
  };

  useEffect(() => {
    if (qrDataUrl && canvasRef.current) {
      const ctx = canvasRef.current.getContext("2d");
      if (!ctx) return;
      const img = new Image();
      img.onload = () => {
        canvasRef.current!.width = img.width;
        canvasRef.current!.height = img.height;
        ctx.drawImage(img, 0, 0);
      };
      img.src = qrDataUrl;
    }
  }, [qrDataUrl]);

  const copy = () => {
    if (!code) return;
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const share = async () => {
    if (!code) return;
    try {
      const result = await shareVisitorInvite({
        guestName: form.name,
        code,
        estateName: estate?.name ?? "Estate",
        hostUnit: membership?.unit_label ?? "—",
        validFrom: new Date(form.validFrom).toLocaleString(),
        validTo: new Date(form.validTo).toLocaleString(),
      });
      setShareDone(result === "shared" ? "Shared" : "Copied invite");
      setTimeout(() => setShareDone(null), 2000);
    } catch {
      /* user cancelled share sheet */
    }
  };

  return (
    <AppShell title="New visitor invite" subtitle="Generate a single-use QR code for your guest.">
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
            <Button onClick={generate} disabled={!form.name || !form.phone || createVisitor.isPending}>
              {createVisitor.isPending ? "Saving…" : code ? "Regenerate QR" : "Generate QR"}
            </Button>
          </div>
          {createVisitor.isError && (
            <p className="mt-3 text-sm text-destructive">{(createVisitor.error as Error).message}</p>
          )}
        </Card>

        <Card className="flex flex-col items-center text-center">
          <Badge tone={code ? "success" : "muted"}>{code ? "Active invite" : "Awaiting details"}</Badge>
          <div className="mt-6 grid h-80 w-80 max-w-full place-items-center overflow-hidden rounded-2xl border border-border bg-white p-4">
            {qrDataUrl ? (
              <canvas ref={canvasRef} className="h-full w-full" />
            ) : (
              <div className="text-sm text-muted-foreground">Your QR appears here</div>
            )}
          </div>
          {code && (
            <>
              <div className="mt-5">
                <div className="text-xs uppercase tracking-wider text-muted-foreground">Access code</div>
                <div className="mt-1 font-mono text-3xl tracking-[0.4em] text-gold">{code}</div>
              </div>
              <div className="mt-5 flex flex-wrap justify-center gap-2">
                <Button variant="outline" onClick={copy}>
                  {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />} {copied ? "Copied" : "Copy code"}
                </Button>
                {qrDataUrl && (
                  <a href={qrDataUrl} download={`thumbit-visitor-${code}.png`}>
                    <Button variant="outline">
                      <Download className="h-4 w-4" /> Download
                    </Button>
                  </a>
                )}
                <Button variant="outline" onClick={share}>
                  <Share2 className="h-4 w-4" /> {shareDone ?? "Share"}
                </Button>
              </div>
              <p className="mt-5 max-w-xs text-xs text-muted-foreground">
                Show this QR full-screen at the gate, or share the 6-character code. High-contrast QR scans best from
                another phone.
              </p>
            </>
          )}
        </Card>
      </div>
    </AppShell>
  );
}
