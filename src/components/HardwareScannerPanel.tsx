import { useCallback, useEffect, useId, useRef, useState } from "react";
import { Usb, ScanLine } from "lucide-react";
import { MAX_SCANNER_FRAME_LENGTH, parseHardwareScan } from "@/lib/hardware-scanner";

type HardwareScannerPanelProps = {
  verifying?: boolean;
  result: { status: "ok" | "denied"; code?: string } | null;
  onVerify: (code: string) => void | Promise<void>;
};

/** USB scanners in keyboard mode work without device permissions or a driver API. */
export function HardwareScannerPanel({
  verifying = false,
  result,
  onVerify,
}: HardwareScannerPanelProps) {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const lastCode = useRef<string | null>(result?.status === "ok" ? (result.code ?? null) : null);
  const [canRetry, setCanRetry] = useState(Boolean(lastCode.current));
  const inFlight = useRef(false);
  const overflow = useRef(false);
  const discarded = useRef(false);
  const [value, setValue] = useState("");
  const [pending, setPending] = useState(false);
  const [paused, setPaused] = useState(false);
  const [focused, setFocused] = useState(false);
  const [active, setActive] = useState(true);
  const [online, setOnline] = useState(() => typeof navigator === "undefined" || navigator.onLine);
  const [notice, setNotice] = useState("");
  const busy = verifying || pending;

  const clearFrame = useCallback(() => {
    overflow.current = false;
    discarded.current = false;
    setValue("");
    if (inputRef.current) inputRef.current.value = "";
  }, []);

  const focusSafely = useCallback(() => {
    if (paused || busy || !online || document.visibilityState === "hidden" || !document.hasFocus())
      return;
    if (document.querySelector('[role="dialog"], [role="alertdialog"], dialog[open]')) return;
    const target = document.activeElement;
    if (
      target !== inputRef.current &&
      target instanceof HTMLElement &&
      (target.matches("input, textarea, select") || target.isContentEditable)
    )
      return;
    inputRef.current?.focus({ preventScroll: true });
  }, [paused, busy, online]);

  useEffect(() => {
    if (result?.code) {
      lastCode.current = result.code;
      setCanRetry(true);
    }
    focusSafely();
  }, [focusSafely, result]);

  useEffect(() => {
    const resume = () => {
      setActive(document.visibilityState !== "hidden" && document.hasFocus());
      focusSafely();
    };
    const leave = () => {
      setActive(false);
      clearFrame();
    };
    const visibility = () => (document.visibilityState === "hidden" ? leave() : resume());
    const connection = () => {
      setOnline(navigator.onLine);
      clearFrame();
    };
    window.addEventListener("focus", resume);
    window.addEventListener("blur", leave);
    document.addEventListener("visibilitychange", visibility);
    window.addEventListener("online", connection);
    window.addEventListener("offline", connection);
    resume();
    return () => {
      window.removeEventListener("focus", resume);
      window.removeEventListener("blur", leave);
      document.removeEventListener("visibilitychange", visibility);
      window.removeEventListener("online", connection);
      window.removeEventListener("offline", connection);
    };
  }, [clearFrame, focusSafely]);

  const submit = async (raw: string) => {
    const tooLong = overflow.current;
    const skipped = discarded.current;
    clearFrame();
    if (!raw.trim() && !tooLong && !skipped) return;
    if (busy || inFlight.current || skipped) {
      setNotice("Still verifying the previous pass. Scan again when ready.");
      return;
    }
    if (paused || !active || !online) {
      setNotice(
        !online
          ? "Reconnect to the internet before scanning."
          : "Resume the scanner before scanning.",
      );
      return;
    }
    const code = tooLong ? null : parseHardwareScan(raw);
    if (!code) {
      setNotice("This is not a valid gate code. Scan the visitor’s entry or exit QR again.");
      return;
    }
    if (lastCode.current === code) {
      setNotice(
        "This pass was already checked. Scan the next pass, or choose Scan again to recheck it.",
      );
      return;
    }
    inFlight.current = true;
    lastCode.current = code;
    setCanRetry(true);
    setPending(true);
    setNotice("");
    try {
      await onVerify(code);
    } catch {
      setNotice("Could not verify this pass. Choose Scan again to retry.");
    } finally {
      inFlight.current = false;
      setPending(false);
    }
  };

  const ready = !busy && !paused && online && active && focused;
  const status = !online
    ? "Offline — reconnect before scanning"
    : busy
      ? "Verifying pass…"
      : paused
        ? "Scanner paused"
        : ready
          ? "Scanner input ready"
          : "Select Ready to scan and keep this tab active";

  return (
    <div className="space-y-5 py-3">
      <div className="flex items-start gap-3 rounded-2xl bg-background/60 p-4 hairline">
        <Usb className="mt-1 h-6 w-6 shrink-0 text-gold" />
        <div>
          <h3 className="font-semibold">USB hardware scanner</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            Connect your scanner, then scan the entry QR on arrival or the exit QR when leaving.
            Keep this tab active. The scanner submits with Enter.
          </p>
        </div>
      </div>
      <p
        role="status"
        aria-live="polite"
        className={ready ? "font-semibold text-success" : "font-semibold text-muted-foreground"}
      >
        {status}
      </p>
      <div>
        <label htmlFor={inputId} className="mb-2 block text-sm font-medium">
          Scanner input
        </label>
        <input
          ref={inputRef}
          id={inputId}
          type="text"
          inputMode="none"
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          readOnly={busy || paused || !online}
          aria-describedby={`${inputId}-help`}
          aria-busy={busy}
          value={value}
          onFocus={() => setFocused(true)}
          onBlur={() => {
            setFocused(false);
            clearFrame();
          }}
          onChange={(event) => {
            const raw = event.currentTarget.value;
            if (raw.length > MAX_SCANNER_FRAME_LENGTH) overflow.current = true;
            setValue(raw.slice(0, MAX_SCANNER_FRAME_LENGTH));
            setNotice("");
          }}
          onKeyDown={(event) => {
            if (event.nativeEvent.isComposing || event.repeat) return;
            if (
              (busy || paused || !online) &&
              event.key.length === 1 &&
              !event.ctrlKey &&
              !event.metaKey
            ) {
              if (busy) discarded.current = true;
              event.preventDefault();
              return;
            }
            if (event.key === "Enter" || (event.key === "Tab" && event.currentTarget.value)) {
              event.preventDefault();
              void submit(event.currentTarget.value);
            } else if (event.key === "Escape") {
              clearFrame();
              setNotice("");
            }
          }}
          placeholder="Scan a visitor pass"
          className="h-14 w-full rounded-xl border-2 border-border bg-background/80 px-4 font-mono text-lg uppercase tracking-wider focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/30"
        />
        <p id={`${inputId}-help`} className="mt-2 text-sm text-muted-foreground">
          The scanner’s beep confirms a read. MyVila’s access result confirms whether the pass is
          valid.
        </p>
      </div>
      {notice && (
        <p role="alert" className="text-sm text-gold">
          {notice}
        </p>
      )}
      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          disabled={busy || !online}
          onClick={() => {
            setPaused(false);
            setNotice("");
            clearFrame();
            inputRef.current?.focus({ preventScroll: true });
          }}
          className="inline-flex items-center gap-2 rounded-xl bg-gold-gradient px-4 py-3 font-semibold text-primary-foreground disabled:opacity-50"
        >
          <ScanLine className="h-4 w-4" /> {paused ? "Resume scanner" : "Ready to scan"}
        </button>
        {canRetry && (
          <button
            type="button"
            disabled={busy || !online || paused}
            onClick={() => {
              lastCode.current = null;
              setCanRetry(false);
              clearFrame();
              setNotice("");
              inputRef.current?.focus({ preventScroll: true });
            }}
            className="rounded-xl px-4 py-3 text-gold hairline disabled:opacity-50"
          >
            Scan again
          </button>
        )}
        {!paused && (
          <button
            type="button"
            disabled={busy}
            onClick={() => {
              setPaused(true);
              clearFrame();
            }}
            className="rounded-xl px-4 py-3 text-muted-foreground hairline disabled:opacity-50"
          >
            Pause scanner
          </button>
        )}
      </div>
    </div>
  );
}
