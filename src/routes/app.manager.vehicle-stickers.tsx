import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { AppShell, Card, Button, Input, Label, Badge } from "@/components/AppShell";
import { requireRole } from "@/lib/guards";
import { useAuth } from "@/contexts/AuthContext";
import { useEstateMembers } from "@/hooks/useEstateMembers";
import {
  useIssueVehicleSticker,
  useRevokeVehicleSticker,
  useVehicleStickerSummary,
  useVehicleStickers,
} from "@/hooks/useVehicleStickers";
import { renderVehicleStickerImage } from "@/lib/vehicle-sticker-image";
import { downloadBlob } from "@/lib/share";
import { parseEstateBranding } from "@/lib/estate-branding";
import { ArrowLeft, Car, Download, Trash2 } from "lucide-react";

export const Route = createFileRoute("/app/manager/vehicle-stickers")({
  beforeLoad: () => requireRole("manager"),
  component: ManagerVehicleStickersPage,
});

function ManagerVehicleStickersPage() {
  const { estate } = useAuth();
  const branding = parseEstateBranding(estate?.branding);
  const { data: summary } = useVehicleStickerSummary();
  const { data: stickers = [] } = useVehicleStickers();
  const { data: members = [] } = useEstateMembers(false);
  const residents = members.filter((m) => m.role === "resident");
  const issue = useIssueVehicleSticker();
  const revoke = useRevokeVehicleSticker();

  const [memberId, setMemberId] = useState("");
  const [plate, setPlate] = useState("");
  const [msg, setMsg] = useState<string | null>(null);

  const issueSticker = async () => {
    if (!memberId || !plate.trim()) return;
    try {
      await issue.mutateAsync({ memberId, vehiclePlate: plate });
      setPlate("");
      setMsg("Sticker generated. Download below.");
      setTimeout(() => setMsg(null), 3000);
    } catch (e) {
      setMsg((e as Error).message);
    }
  };

  const downloadSticker = async (s: (typeof stickers)[0]) => {
    const blob = await renderVehicleStickerImage({
      estateName: estate?.name ?? "Estate",
      residentName: s.member?.full_name ?? "Resident",
      unitLabel: s.member?.unit_label ?? "—",
      vehiclePlate: s.vehicle_plate,
      stickerCode: s.sticker_code,
      brandName: branding.display_name ?? "MyVila",
    });
    await downloadBlob(blob, `vehicle-sticker-${s.sticker_code}.png`);
  };

  if (!summary?.enabled) {
    return (
      <AppShell
        title="Vehicle stickers"
        actions={
          <Link to="/app/manager">
            <Button variant="outline">
              <ArrowLeft className="h-4 w-4" /> Back
            </Button>
          </Link>
        }
      >
        <Card className="!p-8 text-center text-sm text-muted-foreground">
          Vehicle stickers are not enabled for this estate. Ask your platform admin to enable them
          and set a resident quota.
        </Card>
      </AppShell>
    );
  }

  return (
    <AppShell
      title="Vehicle stickers"
      subtitle={`${summary.residents_issued} / ${summary.resident_quota} residents issued · ${summary.remaining} remaining`}
      actions={
        <Link to="/app/manager">
          <Button variant="outline">
            <ArrowLeft className="h-4 w-4" /> Back
          </Button>
        </Link>
      }
    >
      {msg && <Card className="mb-4 !p-3 text-sm">{msg}</Card>}

      <Card className="mb-6 !p-5">
        <div className="flex items-center gap-2">
          <Car className="h-5 w-5 text-gold" />
          <h2 className="text-lg font-medium">Issue new sticker</h2>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <div>
            <Label>Resident</Label>
            <select
              value={memberId}
              onChange={(e) => setMemberId(e.target.value)}
              className="mt-1 w-full rounded-xl border border-border bg-background/60 px-3 py-2 text-sm"
            >
              <option value="">Select resident…</option>
              {residents.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.unit_label ?? "Unit"} · {r.full_name ?? r.role}
                </option>
              ))}
            </select>
          </div>
          <div>
            <Label>Vehicle plate</Label>
            <Input
              value={plate}
              onChange={(e) => setPlate(e.target.value.toUpperCase())}
              placeholder="ABC-123-DE"
              className="mt-1"
            />
          </div>
          <div className="flex items-end">
            <Button
              className="w-full"
              onClick={issueSticker}
              disabled={issue.isPending || !memberId || !plate.trim() || summary.remaining <= 0}
            >
              Generate sticker
            </Button>
          </div>
        </div>
        {summary.remaining <= 0 && (
          <p className="mt-3 text-xs text-destructive">
            Resident quota reached. Contact platform admin to increase.
          </p>
        )}
      </Card>

      <Card>
        <h2 className="text-lg font-medium">Active stickers</h2>
        <ul className="mt-4 space-y-3">
          {stickers.length === 0 ? (
            <li className="text-sm text-muted-foreground">No vehicle stickers issued yet.</li>
          ) : (
            stickers.map((s) => (
              <li
                key={s.id}
                className="flex flex-wrap items-center gap-3 rounded-xl bg-background/50 p-4 hairline"
              >
                <div className="min-w-0 flex-1">
                  <div className="font-medium">{s.member?.full_name ?? "Resident"}</div>
                  <div className="text-sm text-muted-foreground">
                    Unit {s.member?.unit_label ?? "—"} · {s.vehicle_plate}
                  </div>
                  <div className="mt-1 font-mono text-gold">{s.sticker_code}</div>
                </div>
                <Badge tone="success">Active</Badge>
                <Button variant="outline" className="!px-2" onClick={() => downloadSticker(s)}>
                  <Download className="h-4 w-4" />
                </Button>
                <Button
                  variant="ghost"
                  className="!px-2 text-destructive"
                  onClick={() => revoke.mutateAsync(s.id)}
                  disabled={revoke.isPending}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </li>
            ))
          )}
        </ul>
      </Card>
    </AppShell>
  );
}
