/** The Android app adds "MyVilaAndroid/<version>" to the WebView's user agent. */
export function isNativeApp(): boolean {
  return typeof navigator !== "undefined" && /\bMyVilaAndroid\//.test(navigator.userAgent);
}

type NativeBridge = {
  registerPush?: () => void;
  shareText: (title: string, text: string) => void;
  shareFile: (base64: string, filename: string, mime: string, title: string, text: string) => void;
};

function bridge(): NativeBridge | null {
  const b = (window as unknown as { MyVilaNative?: NativeBridge }).MyVilaNative;
  return b && typeof b.shareFile === "function" ? b : null;
}

async function blobToBase64(blob: Blob): Promise<string> {
  const buf = new Uint8Array(await blob.arrayBuffer());
  let bin = "";
  for (let i = 0; i < buf.length; i += 0x8000)
    bin += String.fromCharCode(...buf.subarray(i, i + 0x8000));
  return btoa(bin);
}

const MAX_FILE_BYTES = 20 * 1024 * 1024;

/** Hand a file to Android's share sheet (save to Files or Drive, send on WhatsApp, …). */
export async function shareFileNatively(blob: Blob, filename: string, title = "", text = "") {
  const b = bridge();
  if (!b) throw new Error("Sharing is not available");
  if (blob.size > MAX_FILE_BYTES) throw new Error("File is too large to share");
  b.shareFile(
    await blobToBase64(blob),
    filename,
    blob.type || "application/octet-stream",
    title,
    text,
  );
}

let installed = false;

/**
 * Inside the Android app the WebView has no Web Share API and ignores downloads. Route both
 * to the native share sheet so every existing share and download button works unchanged.
 */
export function installNativeBridges() {
  if (installed || !isNativeApp()) return;
  const b = bridge();
  if (!b) return;
  installed = true;

  const nav = navigator as Navigator & {
    share?: (data: ShareData) => Promise<void>;
    canShare?: (data: ShareData) => boolean;
  };
  nav.canShare = (data: ShareData) =>
    !data.files || data.files.every((f) => f.size <= MAX_FILE_BYTES);
  nav.share = async (data: ShareData) => {
    const file = data.files?.[0];
    if (file) await shareFileNatively(file, file.name, data.title ?? "", data.text ?? "");
    else b.shareText(data.title ?? "", [data.text, data.url].filter(Boolean).join("\n"));
  };

  // Pages revoke object URLs right after starting a download; keep them alive long enough
  // for the app to read the file.
  const revoke = URL.revokeObjectURL.bind(URL);
  URL.revokeObjectURL = (url: string) => void setTimeout(() => revoke(url), 60_000);

  const originalClick = HTMLAnchorElement.prototype.click;
  const handleDownload = (a: HTMLAnchorElement): boolean => {
    if (!a.hasAttribute("download") || !/^(blob|data):/.test(a.href)) return false;
    const name = a.getAttribute("download") || "download";
    void fetch(a.href)
      .then((r) => r.blob())
      .then((blob) => shareFileNatively(blob, name, name))
      .catch(() => undefined);
    return true;
  };
  HTMLAnchorElement.prototype.click = function (this: HTMLAnchorElement) {
    if (!handleDownload(this)) originalClick.call(this);
  };
  document.addEventListener(
    "click",
    (e) => {
      const a = (e.target as Element | null)?.closest?.("a[download]");
      if (a instanceof HTMLAnchorElement && handleDownload(a)) e.preventDefault();
    },
    true,
  );
}

const PUSH_TOKEN_KEY = "myvila-push-token";

/** Ask the app for this device's push token; `onToken` runs when Android hands it over. */
export function requestPushToken(onToken: (token: string) => void): () => void {
  const b = bridge();
  if (!b?.registerPush) return () => undefined;
  const handler = (e: Event) => {
    const token = (e as CustomEvent<{ token?: string }>).detail?.token;
    if (typeof token === "string" && token.length >= 20) {
      localStorage.setItem(PUSH_TOKEN_KEY, token);
      onToken(token);
    }
  };
  window.addEventListener("myvila-push-token", handler);
  b.registerPush();
  return () => window.removeEventListener("myvila-push-token", handler);
}

/** The token this device last registered, so sign-out can remove it. */
export function storedPushToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(PUSH_TOKEN_KEY);
}
