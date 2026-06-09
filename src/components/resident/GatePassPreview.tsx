import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { formatPassDate } from "@/lib/visitor-pass-image";
import { QrCode } from "lucide-react";

export type GatePassPreviewProps = {
  guestName: string;
  code: string | null;
  estateName: string;
  hostUnit: string;
  validFrom: string;
  validTo: string;
  vehicle?: string | null;
  brandName?: string;
  /** When true, shows a draft state before the pass is generated */
  draft?: boolean;
};

export function GatePassPreview({
  guestName,
  code,
  estateName,
  hostUnit,
  validFrom,
  validTo,
  vehicle,
  brandName = "MyVila",
  draft = false,
}: GatePassPreviewProps) {
  const [qrUrl, setQrUrl] = useState<string | null>(null);
  const displayCode = code ?? "------";
  const qrPayload = code ?? "PREVIEW";

  useEffect(() => {
    let cancelled = false;
    void QRCode.toDataURL(qrPayload, {
      width: 160,
      margin: 1,
      errorCorrectionLevel: "H",
      color: { dark: "#000000", light: "#ffffff" },
    }).then((url) => {
      if (!cancelled) setQrUrl(url);
    });
    return () => {
      cancelled = true;
    };
  }, [qrPayload]);

  const name = guestName.trim() || "Guest name";
  const tags = ["Access Control", "Gate QR", "Levies", "Governance"];

  return (
    <div
      className={
        "overflow-hidden rounded-3xl bg-white text-left shadow-card transition " +
        (draft ? "ring-2 ring-dashed ring-primary/30" : "ring-1 ring-black/5")
      }
    >
      {/* Code header */}
      <div className="bg-[#1a3d2e] px-6 py-6 text-center text-white">
        <p className="text-base font-medium opacity-95">Guest gate code</p>
        <p
          className={
            "mt-2 font-mono text-5xl font-bold tracking-[0.14em] " +
            (code ? "text-[#c8e650]" : "text-white/35")
          }
        >
          {displayCode}
        </p>
        {draft && !code && (
          <p className="mt-3 text-sm text-white/60">Fill in details above, then tap Generate</p>
        )}
      </div>

      <div className="px-5 py-6">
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

        <div className="mt-5 flex gap-3">
          <div className="grid h-[148px] w-[148px] shrink-0 place-items-center border-2 border-[#ddd] bg-white">
            {qrUrl ? (
              <img src={qrUrl} alt="Gate pass QR code" className="h-[132px] w-[132px]" />
            ) : (
              <QrCode className="h-12 w-12 text-[#ccc]" />
            )}
          </div>
          <div className="flex flex-1 items-center rounded-xl bg-[#e8f5c4] px-4 py-4">
            <p className="text-base font-semibold leading-snug text-[#1a3d2e]">
              Show this QR code at the gate for quick entry
            </p>
          </div>
        </div>

        <div className="mt-6 border-t border-[#eee] pt-5">
          <p className="text-2xl font-bold text-[#111]">{brandName}</p>
          <p className="mt-1 text-sm font-semibold text-[#111]">Empowering exceptional communities</p>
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
