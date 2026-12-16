import { useCallback, useEffect, useRef, useState } from "react";
import {
  ScanLine,
  Keyboard,
  Camera,
  Usb,
  CameraOff,
  Check,
  X,
  ChevronRight,
  User,
  Home,
} from "lucide-react";
import { parseVisitorQrPayload } from "@/lib/visitor-qr";
import { HardwareScannerPanel } from "@/components/HardwareScannerPanel";
import { QrScanner } from "@/components/QrScanner";
import { Button, Input } from "@/components/AppShell";
import type { Estate } from "@/lib/supabase/database.types";

export type VerifyResult = {
  status: "ok" | "denied";
  message: string;
  visitor?: { name: string; host_unit?: string };
  code?: string;
};

type GateScannerPanelProps = {
  estate: Estate | null;
  pendingCodes?: { id: string; code: string; name: string; kind?: "entry" | "exit" }[];
  verifying?: boolean;
  result: VerifyResult | null;
  onScan: (code: string) => void;
  onScanRejected?: (raw: string) => void;
  onVerifyManual: (code: string) => void | Promise<void>;
  onClearResult?: () => void;
};

type InputMode = "scan" | "manual" | "hardware";

export function CodeDigits({
  value,
  onChange,
  onSubmit,
  disabled,
  focusSignal,
}: {
  value: string;
  onChange: (v: string) => void;
  onSubmit: () => void;
  disabled?: boolean;
  /** Changing this number moves focus back to the first box (ready for the next visitor). */
  focusSignal?: number;
}) {
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  useEffect(() => {
    if (focusSignal) refs.current[0]?.focus();
  }, [focusSignal]);
  const chars = value.padEnd(6, " ").slice(0, 6).split("");

  const setChar = (index: number, char: string) => {
    const clean = char
      .replace(/[^A-Za-z0-9]/g, "")
      .toUpperCase()
      .slice(-1);
    const next = value.padEnd(6, " ").slice(0, 6).split("");
    next[index] = clean || " ";
    onChange(next.join("").trimEnd());
    if (clean && index < 5) refs.current[index + 1]?.focus();
  };

  const onKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === "Backspace" && !chars[index]?.trim() && index > 0) {
      refs.current[index - 1]?.focus();
    }
    if (e.key === "Enter") onSubmit();
  };

  const onPaste = (e: React.ClipboardEvent) => {
    e.preventDefault();
    const pasted = parseVisitorQrPayload(e.clipboardData.getData("text"));
    if (!pasted) return;
    onChange(pasted);
    refs.current[Math.min(pasted.length, 5)]?.focus();
  };

  return (
    <div className="flex justify-center gap-2 sm:gap-2.5" onPaste={onPaste}>
      {chars.map((ch, i) => (
        <input
          key={i}
          ref={(el) => {
            refs.current[i] = el;
          }}
          type="text"
          inputMode="text"
          autoComplete="off"
          maxLength={1}
          aria-label={`Code character ${i + 1} of 6`}
          disabled={disabled}
          value={ch.trim()}
          onChange={(e) => setChar(i, e.target.value)}
          onKeyDown={(e) => onKeyDown(i, e)}
          className={
            "h-14 w-11 rounded-xl border-2 bg-background/80 text-center font-mono text-xl font-semibold uppercase tracking-widest transition sm:h-16 sm:w-12 " +
            (ch.trim()
              ? "border-gold/60 text-gold shadow-[0_0_20px_rgba(217,164,65,0.15)]"
              : "border-border text-foreground focus:border-gold focus:ring-2 focus:ring-gold/30")
          }
        />
      ))}
    </div>
  );
}

export function GateScannerPanel({
  estate,
  pendingCodes = [],
  verifying = false,
  result,
  onScan,
  onScanRejected,
  onVerifyManual,
  onClearResult,
}: GateScannerPanelProps) {
  const [mode, setMode] = useState<InputMode>(() => {
    try {
      const saved =
        typeof window !== "undefined" ? localStorage.getItem("myvila_gate_scanner_mode") : null;
      return saved === "hardware" || saved === "manual" ? saved : "scan";
    } catch {
      return "scan";
    }
  });
  const selectMode = (next: InputMode) => {
    setMode(next);
    try {
      localStorage.setItem("myvila_gate_scanner_mode", next);
    } catch {
      /* Storage is optional. */
    }
  };
  const [cameraOn, setCameraOn] = useState(true);
  const [scanCooldown, setScanCooldown] = useState(false);
  const [manualCode, setManualCode] = useState("");
  const [scanResetKey, setScanResetKey] = useState(0);
  const [focusSignal, setFocusSignal] = useState(0);
  const lastSubmitted = useRef<string | null>(null);

  useEffect(() => {
    if (!result) {
      setScanCooldown(false);
      return;
    }
    if (result) {
      // Feel the result without looking: one short buzz for granted, a double buzz for denied.
      if (typeof navigator !== "undefined" && "vibrate" in navigator) {
        navigator.vibrate?.(result.status === "ok" ? 80 : [200, 100, 200]);
      }
      // Clear the boxes so the guard can type the next visitor's code straight away.
      setManualCode("");
      lastSubmitted.current = null;
      setFocusSignal((n) => n + 1);
      setScanCooldown(true);
      const t = window.setTimeout(() => setScanCooldown(false), 2800);
      return () => clearTimeout(t);
    }
  }, [result]);

  // Check the code as soon as the sixth character is typed.
  useEffect(() => {
    const code = /^[A-Z0-9]{6}$/.test(manualCode) ? manualCode : "";
    if (mode !== "manual" || verifying || code.length !== 6 || lastSubmitted.current === code)
      return;
    lastSubmitted.current = code;
    onVerifyManual(code);
  }, [manualCode, mode, verifying, onVerifyManual]);

  const submitManual = useCallback(() => {
    const code = /^[A-Z0-9]{6}$/.test(manualCode) ? manualCode : "";
    if (code.length < 6 || lastSubmitted.current === code) return;
    lastSubmitted.current = code;
    onVerifyManual(code);
  }, [manualCode, onVerifyManual]);

  const fillCode = (code: string) => {
    const normalized = parseVisitorQrPayload(code);
    if (!normalized || verifying || lastSubmitted.current === normalized) return;
    lastSubmitted.current = normalized;
    setManualCode(normalized);
    onVerifyManual(normalized);
  };

  return (
    <div className="overflow-hidden rounded-3xl hairline bg-card shadow-card">
      {/* Header */}
      <div className="border-b border-border bg-gradient-to-r from-card via-background/40 to-card px-5 py-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <div className="grid h-9 w-9 place-items-center rounded-xl bg-gold-gradient text-primary-foreground shadow-glow">
                <ScanLine className="h-4 w-4" />
              </div>
              <div>
                <h2 className="font-display text-xl leading-tight sm:text-2xl">Gate scanner</h2>
                <p className="text-xs text-muted-foreground">Visitor access control</p>
              </div>
            </div>
          </div>
          {estate && (
            <div className="hidden rounded-xl bg-background/60 px-3 py-2 text-right hairline sm:block">
              <div className="text-xs uppercase tracking-wider text-muted-foreground">Estate</div>
              <div className="text-sm font-medium">{estate.name}</div>
              <div className="font-mono text-xs text-gold">{estate.slug}</div>
            </div>
          )}
        </div>

        {/* Mode tabs */}
        <div className="mt-4 flex rounded-xl bg-background/60 p-1 hairline">
          <button
            type="button"
            aria-pressed={mode === "scan"}
            disabled={verifying}
            onClick={() => selectMode("scan")}
            className={
              "flex flex-1 items-center justify-center gap-2 rounded-lg py-2.5 text-sm font-medium transition " +
              (mode === "scan"
                ? "bg-gold-gradient text-primary-foreground shadow-glow"
                : "text-muted-foreground hover:text-foreground")
            }
          >
            <Camera className="h-4 w-4" />
            Camera
          </button>
          <button
            type="button"
            aria-pressed={mode === "hardware"}
            disabled={verifying}
            onClick={() => selectMode("hardware")}
            className={
              "flex flex-1 items-center justify-center gap-2 rounded-lg py-2.5 text-sm font-medium transition " +
              (mode === "hardware"
                ? "bg-gold-gradient text-primary-foreground shadow-glow"
                : "text-muted-foreground hover:text-foreground")
            }
          >
            <Usb className="h-4 w-4" /> Hardware scanner
          </button>
          <button
            type="button"
            aria-pressed={mode === "manual"}
            disabled={verifying}
            onClick={() => selectMode("manual")}
            className={
              "flex flex-1 items-center justify-center gap-2 rounded-lg py-2.5 text-sm font-medium transition " +
              (mode === "manual"
                ? "bg-gold-gradient text-primary-foreground shadow-glow"
                : "text-muted-foreground hover:text-foreground")
            }
          >
            <Keyboard className="h-4 w-4" />
            Manual code
          </button>
        </div>
      </div>

      {/* Result banner — full width hero */}
      {result && (
        <div
          role="status"
          aria-live="polite"
          aria-atomic="true"
          className={
            "relative overflow-hidden px-5 py-6 " +
            (result.status === "ok"
              ? "bg-gradient-to-br from-success/25 via-success/10 to-card"
              : "bg-gradient-to-br from-destructive/25 via-destructive/10 to-card")
          }
        >
          <div className="flex items-start gap-4">
            <div
              className={
                "grid h-14 w-14 shrink-0 place-items-center rounded-2xl " +
                (result.status === "ok"
                  ? "bg-success text-success-foreground"
                  : "bg-destructive text-destructive-foreground")
              }
            >
              {result.status === "ok" ? (
                <Check className="h-7 w-7" strokeWidth={2.5} />
              ) : (
                <X className="h-7 w-7" strokeWidth={2.5} />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                {result.status === "ok" ? "Access granted" : "Access denied"}
              </p>
              <p className="mt-1 font-display text-xl leading-snug sm:text-2xl">{result.message}</p>
              {result.visitor && (
                <div className="mt-3 flex flex-wrap gap-3">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-background/60 px-3 py-1 text-sm hairline">
                    <User className="h-3.5 w-3.5 text-gold" />
                    {result.visitor.name}
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-background/60 px-3 py-1 text-sm hairline">
                    <Home className="h-3.5 w-3.5 text-gold" />
                    Unit {result.visitor.host_unit ?? "—"}
                  </span>
                </div>
              )}
              {result.code && (
                <p className="mt-2 font-mono text-sm tracking-[0.35em] text-gold/90">
                  {result.code}
                </p>
              )}
            </div>
            {onClearResult && (
              <button
                type="button"
                onClick={() => {
                  onClearResult?.();
                  setScanResetKey((key) => key + 1);
                }}
                className="shrink-0 rounded-lg p-2 text-muted-foreground hover:bg-background/60 hover:text-foreground"
                aria-label="Dismiss"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* Scanner / manual body */}
      <div className="p-4 sm:p-5">
        {mode === "scan" ? (
          <div className="space-y-3">
            <div className="relative aspect-[4/5] max-h-[min(70vh,520px)] w-full overflow-hidden rounded-2xl sm:aspect-[3/4]">
              {cameraOn ? (
                <QrScanner
                  resetKey={scanResetKey}
                  onCode={onScan}
                  onScanRejected={onScanRejected}
                  paused={scanCooldown || verifying}
                  processing={verifying}
                  className="h-full w-full rounded-2xl"
                />
              ) : (
                <div className="flex h-full flex-col items-center justify-center gap-3 bg-zinc-950 text-center">
                  <CameraOff className="h-12 w-12 text-muted-foreground" />
                  <p className="text-sm text-white/70">Camera paused</p>
                  <Button
                    variant="outline"
                    className="!text-white !border-white/30"
                    onClick={() => setCameraOn(true)}
                  >
                    Resume camera
                  </Button>
                </div>
              )}
            </div>
            <div className="flex justify-center">
              <button
                type="button"
                onClick={() => setCameraOn((v) => !v)}
                className="text-xs font-medium text-gold hover:underline"
              >
                {cameraOn ? "Pause camera" : "Turn camera on"}
              </button>
            </div>
          </div>
        ) : mode === "hardware" ? (
          <HardwareScannerPanel verifying={verifying} result={result} onVerify={onVerifyManual} />
        ) : (
          <div className="space-y-6 py-4">
            <div className="text-center">
              <p className="text-sm text-muted-foreground">
                Enter the 6-character gate code from the visitor invite
              </p>
            </div>
            <CodeDigits
              value={manualCode}
              onChange={setManualCode}
              onSubmit={submitManual}
              disabled={verifying}
              focusSignal={focusSignal}
            />
            <div className="flex justify-center">
              <Button
                onClick={submitManual}
                disabled={verifying || manualCode.replace(/\s/g, "").length < 6}
                className="min-w-[200px] !py-3 text-base"
              >
                {verifying ? "Verifying…" : "Verify access"}
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
            <div className="mx-auto max-w-xs">
              <p className="mb-1.5 text-center text-xs text-muted-foreground">Or paste full code</p>
              <Input
                placeholder="Paste code"
                value={manualCode}
                onChange={(e) =>
                  setManualCode(
                    e.target.value
                      .replace(/[^A-Za-z0-9]/g, "")
                      .toUpperCase()
                      .slice(0, 6),
                  )
                }
                className="text-center font-mono tracking-[0.4em]"
                onKeyDown={(e) => e.key === "Enter" && submitManual()}
              />
            </div>
          </div>
        )}

        {pendingCodes.length > 0 && (
          <div className="mt-6 border-t border-border pt-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Expected today
            </p>
            <div className="mt-3 flex gap-2 overflow-x-auto pb-1 scrollbar-thin">
              {pendingCodes.map((v) => (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => fillCode(v.code)}
                  className="shrink-0 rounded-xl bg-background/60 px-4 py-3 text-left transition hover:bg-background hairline"
                >
                  <div className="text-xs font-semibold uppercase text-muted-foreground">
                    {v.kind === "exit" ? "Exit" : "Entry"}
                  </div>
                  <div className="font-mono text-sm font-semibold tracking-[0.25em] text-gold">
                    {v.code}
                  </div>
                  <div className="mt-0.5 max-w-[120px] truncate text-xs text-muted-foreground">
                    {v.name}
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
