import { useMemo, useState } from "react";
import { toast } from "sonner";
import { CheckCircle2, Keyboard, QrCode, ScanLine, XCircle } from "lucide-react";
import { Button, Input, Label } from "@/components/AppShell";
import { Modal } from "@/components/Modal";
import { QrScanner } from "@/components/QrScanner";
import { RiderPhoto, RiderTag } from "@/components/RiderBits";
import { useEstateMembers } from "@/hooks/useEstateMembers";
import { parseVisitorQrPayload } from "@/lib/visitor-qr";
import {
  lookupRiderCode,
  useLogDelivery,
  useRiderPhotoUrls,
  type RiderCodeLookup,
} from "@/hooks/useRiders";

/**
 * Logs a delivery at the gate. The guard either scans a registered rider's MyVila QR
 * (details come from the estate's registry) or types the rider's name, phone and plate.
 */
export function DeliveryDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [mode, setMode] = useState<"details" | "qr">("details");
  const [form, setForm] = useState({ riderName: "", riderPhone: "", plate: "", company: "" });
  const [lookup, setLookup] = useState<(RiderCodeLookup & { code: string }) | null>(null);
  const [checking, setChecking] = useState(false);
  const [manualCode, setManualCode] = useState("");
  const [cameraOn, setCameraOn] = useState(false);
  const [unit, setUnit] = useState("");
  const [query, setQuery] = useState("");
  const log = useLogDelivery();
  const { data: members = [] } = useEstateMembers(false);
  // Units someone lives in, with who lives there, so guard and rider can confirm.
  const units = useMemo(() => {
    const byUnit = new Map<string, string[]>();
    for (const m of members) {
      if (m.role !== "resident" || !m.unit_label || m.unit_label === "—") continue;
      byUnit.set(m.unit_label, [...(byUnit.get(m.unit_label) ?? []), m.full_name ?? "Resident"]);
    }
    return [...byUnit.entries()]
      .map(([label, names]) => ({ label, names }))
      .sort((a, b) => a.label.localeCompare(b.label, undefined, { numeric: true }));
  }, [members]);
  const photo = useRiderPhotoUrls([lookup?.rider?.photo_path]).data?.[
    lookup?.rider?.photo_path ?? ""
  ];

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase().replace(/\s+/g, "");
    if (!q) return [];
    const key = (v: string) => v.toLowerCase().replace(/\s+/g, "");
    const byUnit = units.filter((u) => key(u.label).includes(q));
    const byName = units.filter(
      (u) => !byUnit.includes(u) && u.names.some((n) => key(n).includes(q)),
    );
    return [...byUnit, ...byName].slice(0, 6);
  }, [units, query]);
  const chosen = units.find((u) => u.label === unit);

  const reset = () => {
    setMode("details");
    setForm({ riderName: "", riderPhone: "", plate: "", company: "" });
    setLookup(null);
    setManualCode("");
    setCameraOn(false);
    setUnit("");
    setQuery("");
  };
  const close = () => {
    reset();
    onClose();
  };

  const check = async (raw: string) => {
    const code = parseVisitorQrPayload(raw);
    if (!code) {
      toast.error("That isn't a MyVila rider QR. Enter the rider's details instead.");
      return;
    }
    setChecking(true);
    setCameraOn(false);
    try {
      setLookup({ ...(await lookupRiderCode(code)), code });
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setChecking(false);
    }
  };

  const verified = mode === "qr" && lookup?.status === "ok";
  const detailsOk =
    form.riderName.trim().length >= 2 && form.riderPhone.replace(/\D/g, "").length >= 7;
  const canSubmit = Boolean(unit) && (mode === "qr" ? verified : detailsOk) && !log.isPending;

  const submit = async () => {
    try {
      const r = await log.mutateAsync({
        unitLabel: unit,
        riderName: form.riderName,
        riderPhone: form.riderPhone,
        plate: form.plate,
        company: form.company,
        riderCode: verified ? lookup!.code : null,
      });
      toast.success(r.message);
      close();
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  const set = (patch: Partial<typeof form>) => setForm((f) => ({ ...f, ...patch }));

  return (
    <Modal
      open={open}
      onOpenChange={(o) => !o && close()}
      title="Log delivery"
      description="Everyone in the unit is told a delivery is at the gate. Log the rider out when they leave."
      footer={
        <>
          <Button variant="ghost" onClick={close}>
            Cancel
          </Button>
          <Button onClick={submit} disabled={!canSubmit}>
            {log.isPending ? "Logging…" : "Let in and log"}
          </Button>
        </>
      }
    >
      <div className="grid grid-cols-2 gap-1 rounded-xl hairline p-1" role="tablist">
        {(
          [
            ["details", Keyboard, "Enter details"],
            ["qr", QrCode, "Rider has a QR"],
          ] as const
        ).map(([m, Icon, label]) => (
          <button
            key={m}
            type="button"
            role="tab"
            aria-selected={mode === m}
            onClick={() => {
              setMode(m);
              setLookup(null);
            }}
            className={
              "flex items-center justify-center gap-2 rounded-lg py-2 text-sm font-medium transition " +
              (mode === m
                ? "bg-gold-gradient text-primary-foreground"
                : "text-muted-foreground hover:text-foreground")
            }
          >
            <Icon className="h-4 w-4" /> {label}
          </button>
        ))}
      </div>

      {mode === "details" ? (
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <Label>Rider's name</Label>
            <Input
              value={form.riderName}
              onChange={(e) => set({ riderName: e.target.value })}
              autoComplete="off"
            />
          </div>
          <div>
            <Label>Rider's phone</Label>
            <Input
              type="tel"
              inputMode="tel"
              value={form.riderPhone}
              onChange={(e) => set({ riderPhone: e.target.value })}
            />
          </div>
          <div>
            <Label hint="Blank if on foot">Plate number</Label>
            <Input
              value={form.plate}
              onChange={(e) => set({ plate: e.target.value.toUpperCase() })}
              autoComplete="off"
            />
          </div>
          <div>
            <Label hint="Optional">Company</Label>
            <Input
              placeholder="Chowdeck, Glovo, Jumia…"
              value={form.company}
              onChange={(e) => set({ company: e.target.value })}
            />
          </div>
        </div>
      ) : (
        <div className="mt-4 space-y-3">
          {!lookup && (
            <>
              {cameraOn ? (
                <div className="relative aspect-square w-full overflow-hidden rounded-2xl">
                  <QrScanner
                    onCode={check}
                    processing={checking}
                    paused={checking}
                    className="h-full w-full rounded-2xl"
                  />
                </div>
              ) : (
                <Button variant="outline" className="w-full" onClick={() => setCameraOn(true)}>
                  <ScanLine className="h-4 w-4" /> Scan the rider's QR
                </Button>
              )}
              <div className="flex gap-2">
                <Input
                  placeholder="Or type the 6-character code"
                  value={manualCode}
                  maxLength={8}
                  onChange={(e) => setManualCode(e.target.value.toUpperCase())}
                  aria-label="Rider sticker code"
                />
                <Button
                  variant="outline"
                  disabled={manualCode.replace(/[\s-]/g, "").length !== 6 || checking}
                  onClick={() => check(manualCode)}
                >
                  Check
                </Button>
              </div>
            </>
          )}
          {lookup && (
            <div
              className={
                "rounded-2xl p-4 " +
                (lookup.status === "ok" ? "bg-success/10" : "bg-destructive/10")
              }
            >
              {lookup.rider && (
                <div className="mb-3 flex items-center gap-3">
                  <RiderPhoto rider={lookup.rider} url={photo} />
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <RiderTag tag={lookup.rider.tag_number} />
                      <span className="truncate font-medium">{lookup.rider.full_name}</span>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      {lookup.rider.bike_plate} · {lookup.rider.phone}
                    </p>
                  </div>
                </div>
              )}
              <p
                className={
                  "flex items-center gap-2 text-sm " +
                  (lookup.status === "ok" ? "text-success" : "text-destructive")
                }
              >
                {lookup.status === "ok" ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                ) : (
                  <XCircle className="h-4 w-4 shrink-0" />
                )}
                {lookup.message}
                {lookup.status === "ok" && " Check the face and plate match."}
              </p>
              <Button variant="ghost" className="mt-2" onClick={() => setLookup(null)}>
                Scan again
              </Button>
            </div>
          )}
          {verified && (
            <div>
              <Label hint="Optional">Company</Label>
              <Input
                placeholder="Chowdeck, Glovo, Jumia…"
                value={form.company}
                onChange={(e) => set({ company: e.target.value })}
              />
            </div>
          )}
        </div>
      )}

      <div className="mt-4">
        <Label hint="Ask the rider">Going to unit</Label>
        <Input
          placeholder="Type the unit, e.g. 4B"
          value={chosen ? chosen.label : query}
          onChange={(e) => {
            setUnit("");
            setQuery(e.target.value);
          }}
          autoComplete="off"
          aria-label="Unit the delivery is going to"
        />
        {chosen ? (
          <div className="mt-2 flex items-center justify-between gap-3 rounded-xl bg-success/10 px-3 py-2.5 text-sm">
            <span className="min-w-0">
              <span className="font-medium">{chosen.label}</span>
              <span className="text-muted-foreground"> · {chosen.names.join(", ")}</span>
            </span>
            <button
              type="button"
              className="shrink-0 text-xs text-muted-foreground underline"
              onClick={() => {
                setQuery(chosen.label);
                setUnit("");
              }}
            >
              Change
            </button>
          </div>
        ) : (
          query.trim() && (
            <ul className="mt-2 max-h-48 overflow-y-auto rounded-xl hairline">
              {matches.map((u) => (
                <li key={u.label}>
                  <button
                    type="button"
                    className="flex w-full items-baseline justify-between gap-3 px-3 py-2.5 text-left text-sm hover:bg-secondary/60"
                    onClick={() => setUnit(u.label)}
                  >
                    <span className="font-medium">{u.label}</span>
                    <span className="truncate text-muted-foreground">{u.names.join(", ")}</span>
                  </button>
                </li>
              ))}
              {matches.length === 0 && (
                <li className="px-3 py-2.5 text-sm text-muted-foreground">
                  No one lives in that unit. Check the address with the rider.
                </li>
              )}
            </ul>
          )
        )}
      </div>
    </Modal>
  );
}
