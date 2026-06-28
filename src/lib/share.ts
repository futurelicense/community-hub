export type VisitorSharePayload = {
  guestName: string;
  entryCode: string;
  exitCode: string;
  estateName: string;
  hostUnit: string;
  validFrom?: string;
  validTo?: string;
  vehicle?: string | null;
};

export function buildVisitorShareText(p: VisitorSharePayload) {
  const lines = [
    `MyVila visitor invite · ${p.estateName}`,
    ``,
    `Guest: ${p.guestName}`,
    `Entry code: ${p.entryCode}`,
    `Exit code: ${p.exitCode}`,
    `Host unit: ${p.hostUnit}`,
  ];
  if (p.vehicle?.trim()) lines.push(`Vehicle: ${p.vehicle.trim().toUpperCase()}`);
  if (p.validFrom && p.validTo) {
    lines.push(`Valid: ${p.validFrom} → ${p.validTo}`);
  }
  lines.push(
    ``,
    `Use the entry code/QR when arriving and the exit code/QR when leaving.`,
    `Each code works once. After exit, the pass is invalid.`,
  );
  return lines.join("\n");
}

export async function shareVisitorInvite(
  p: VisitorSharePayload,
  imageBlob?: Blob | null,
): Promise<"shared" | "copied" | "shared-image"> {
  const text = buildVisitorShareText(p);
  const title = `Visitor invite · ${p.guestName}`;

  if (typeof navigator !== "undefined" && navigator.share) {
    try {
      if (imageBlob) {
        const file = new File([imageBlob], `visitor-${p.entryCode}.png`, { type: "image/png" });
        if (navigator.canShare?.({ files: [file] })) {
          await navigator.share({ title, text, files: [file] });
          return "shared-image";
        }
      }
      await navigator.share({ title, text });
      return "shared";
    } catch (err) {
      if ((err as Error).name === "AbortError") throw err;
    }
  }

  if (imageBlob && navigator.clipboard && "ClipboardItem" in window) {
    await navigator.clipboard.write([new ClipboardItem({ "image/png": imageBlob })]);
    return "shared-image";
  }

  await navigator.clipboard.writeText(text);
  return "copied";
}

export async function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
