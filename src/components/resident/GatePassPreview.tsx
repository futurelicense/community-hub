import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { formatPassDate } from "@/lib/visitor-pass-image";
import { LogIn, LogOut, QrCode } from "lucide-react";

export type GatePassPreviewProps = {
  guestName: string;
  entryCode: string | null;
  exitCode: string | null;
  estateName: string;
  hostUnit: string;
  validFrom: string;
  validTo: string;
  vehicle?: string | null;
  brandName?: string;
  draft?: boolean;
};

function PassQr({ payload, label }: { payload: string | null; label: string }) {
  const [qrUrl, setQrUrl] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    // No real code yet: show a placeholder rather than a scannable fake QR.
    if (!payload) {
      setQrUrl(null);
      return;
    }
    void QRCode.toDataURL(payload, {
      width: 140,
      margin: 1,
      errorCorrectionLevel: "H",
      color: { dark: "#000000", light: "#ffffff" },
    }).then((url) => {
      if (!cancelled) setQrUrl(url);
    });
    return () => {
      cancelled = true;
    };
  }, [payload]);

  return (
    <div className="flex flex-col items-center">
      <div className="grid h-[132px] w-[132px] place-items-center border-2 border-[#ddd] bg-white">
        {qrUrl ? (
          <img src={qrUrl} alt={label} className="h-[116px] w-[116px]" />
        ) : (
          <div className="flex flex-col items-center gap-1 px-2 text-center">
            <QrCode className="h-10 w-10 text-[#ccc]" />
            {!payload && (
              <span className="text-xs leading-tight text-[#999]">After you generate</span>
            )}
          </div>
        )}
      </div>
      <p className="mt-2 text-center text-xs font-medium text-[#666]">{label}</p>
    </div>
  );
}

export function GatePassPreview({
  guestName,
  entryCode,
  exitCode,
  estateName,
  hostUnit,
  validFrom,
  validTo,
  vehicle,
  brandName = "MyVila",
  draft = false,
}: GatePassPreviewProps) {
  const displayEntry = entryCode ?? "------";
  const displayExit = exitCode ?? "------";
  const entryQr = entryCode;
  const exitQr = exitCode;

  const name = guestName.trim() || "Guest name";
  const tags = ["Access Control", "Gate QR", "Levies", "Governance"];

  return (
    <div
      className={
        "overflow-hidden rounded-3xl bg-white text-left shadow-card transition " +
        (draft ? "ring-2 ring-dashed ring-primary/30" : "ring-1 ring-black/5")
      }
    >
      <div className="grid gap-0 sm:grid-cols-2">
        {/* Entry */}
        <div className="border-b border-[#eee] sm:border-b-0 sm:border-r">
          <div className="bg-[#1a3d2e] px-4 py-5 text-center text-white">
            <div className="flex items-center justify-center gap-2 text-sm font-semibold uppercase tracking-wide opacity-95">
              <LogIn className="h-4 w-4" />
              Entry
            </div>
            <p
              className={
                "mt-2 font-mono text-4xl font-bold tracking-[0.12em] " +
                (entryCode ? "text-[#c8e650]" : "text-white/35")
              }
            >
              {displayEntry}
            </p>
            <p className="mt-2 text-xs text-white/70">Single use · scan to enter</p>
          </div>
          <div className="flex justify-center px-4 py-5">
            <PassQr payload={entryQr} label="Entry QR" />
          </div>
        </div>

        {/* Exit */}
        <div>
          <div className="bg-[#2a2a2a] px-4 py-5 text-center text-white">
            <div className="flex items-center justify-center gap-2 text-sm font-semibold uppercase tracking-wide opacity-95">
              <LogOut className="h-4 w-4" />
              Exit
            </div>
            <p
              className={
                "mt-2 font-mono text-4xl font-bold tracking-[0.12em] " +
                (exitCode ? "text-[#f5d76e]" : "text-white/35")
              }
            >
              {displayExit}
            </p>
            <p className="mt-2 text-xs text-white/70">Single use · scan when leaving</p>
          </div>
          <div className="flex justify-center px-4 py-5">
            <PassQr payload={exitQr} label="Exit QR" />
          </div>
        </div>
      </div>

      <div className="border-t border-[#eee] px-5 py-6">
        {draft && !entryCode && (
          <p className="mb-4 text-center text-sm text-muted-foreground">
            Fill in details above, then tap Generate
          </p>
        )}

        <h3 className="text-xl font-bold text-[#111]">{name}</h3>

        <dl className="mt-4 space-y-4 text-base">
          <div>
            <dt className="text-[#666]">Valid from:</dt>
            <dd className="font-semibold text-[#111]">{formatPassDate(validFrom)}</dd>
          </div>
          <div>
            <dt className="text-[#666]">Until:</dt>
            <dd className="font-semibold text-[#111]">{formatPassDate(validTo)}</dd>
          </div>
          <div>
            <dt className="text-[#666]">House details:</dt>
            <dd className="font-semibold text-[#111]">
              {estateName}, Unit {hostUnit}
            </dd>
          </div>
          {vehicle?.trim() && (
            <div>
              <dt className="text-[#666]">Vehicle:</dt>
              <dd className="font-semibold text-[#111]">{vehicle.trim().toUpperCase()}</dd>
            </div>
          )}
        </dl>

        <p className="mt-5 rounded-xl bg-[#e8f5c4] px-4 py-3 text-sm font-semibold leading-snug text-[#1a3d2e]">
          Use the <strong>entry</strong> code when arriving and the <strong>exit</strong> code when
          leaving. Each code works once — after exit, the pass is invalid.
        </p>

        <div className="mt-6 border-t border-[#eee] pt-5">
          <p className="text-2xl font-bold text-[#111]">{brandName}</p>
          <p className="mt-1 text-sm font-semibold text-[#111]">
            Empowering exceptional communities
          </p>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {tags.map((tag) => (
              <span
                key={tag}
                className="rounded-md bg-[#e8f5c4] px-2 py-1 text-[10px] font-medium text-[#1a3d2e]"
              >
                {tag}
              </span>
            ))}
          </div>
          <p className="mt-4 text-center text-[10px] text-[#888]">Powered by {brandName}</p>
        </div>
      </div>
    </div>
  );
}
