import { useEffect, useRef, useState } from "react";
import { Camera, CameraOff } from "lucide-react";
import { parseVisitorQrPayload } from "@/lib/visitor-qr";

const SCANNER_ID = "thumbit-qr-scanner";

type QrScannerProps = {
  onCode: (code: string) => void;
  paused?: boolean;
  className?: string;
};

export function QrScanner({ onCode, paused = false, className = "" }: QrScannerProps) {
  const onCodeRef = useRef(onCode);
  const scannerRef = useRef<import("html5-qrcode").Html5Qrcode | null>(null);
  const lastScanRef = useRef("");
  const [status, setStatus] = useState<"idle" | "starting" | "active" | "error">("idle");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  onCodeRef.current = onCode;

  useEffect(() => {
    if (typeof window === "undefined" || paused) return;

    let cancelled = false;

    async function start() {
      setStatus("starting");
      setErrorMsg(null);

      try {
        const { Html5Qrcode } = await import("html5-qrcode");
        if (cancelled) return;

        const scanner = new Html5Qrcode(SCANNER_ID, { verbose: false });
        scannerRef.current = scanner;

        await scanner.start(
          { facingMode: "environment" },
          {
            fps: 10,
            qrbox: (viewfinderWidth, viewfinderHeight) => {
              const size = Math.min(viewfinderWidth, viewfinderHeight) * 0.75;
              return { width: Math.floor(size), height: Math.floor(size) };
            },
            aspectRatio: 1,
          },
          (decodedText) => {
            const code = parseVisitorQrPayload(decodedText);
            if (!code || code === lastScanRef.current) return;
            lastScanRef.current = code;
            onCodeRef.current(code);
          },
          () => {},
        );

        if (!cancelled) setStatus("active");
      } catch (err) {
        if (cancelled) return;
        const message = err instanceof Error ? err.message : "Could not access camera";
        setErrorMsg(
          message.includes("NotAllowed") || message.includes("Permission")
            ? "Camera permission denied. Allow camera access in your browser settings, or enter the code manually below."
            : message.includes("NotFound") || message.includes("DevicesNotFound")
              ? "No camera found on this device."
              : message,
        );
        setStatus("error");
      }
    }

    void start();

    return () => {
      cancelled = true;
      const scanner = scannerRef.current;
      scannerRef.current = null;
      if (scanner) {
        void scanner
          .stop()
          .then(() => scanner.clear())
          .catch(() => {});
      }
    };
  }, [paused]);

  return (
    <div className={"relative overflow-hidden rounded-2xl border border-border bg-black " + className}>
      <div id={SCANNER_ID} className="min-h-[280px] w-full [&_video]:!object-cover" />

      {status === "starting" && (
        <div className="absolute inset-0 grid place-items-center bg-background/80 backdrop-blur-sm">
          <div className="text-center text-sm text-muted-foreground">
            <Camera className="mx-auto mb-2 h-8 w-8 animate-pulse text-gold" />
            Starting camera…
          </div>
        </div>
      )}

      {status === "error" && (
        <div className="absolute inset-0 grid place-items-center bg-background/95 p-6">
          <div className="text-center">
            <CameraOff className="mx-auto mb-3 h-10 w-10 text-destructive" />
            <p className="text-sm text-muted-foreground">{errorMsg}</p>
            <p className="mt-2 text-xs text-muted-foreground">
              Tip: use HTTPS or localhost, and grant camera permission when prompted.
            </p>
          </div>
        </div>
      )}

      {status === "active" && (
        <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent px-4 py-3">
          <p className="text-center text-xs text-white/90">Point at visitor QR code</p>
        </div>
      )}
    </div>
  );
}
