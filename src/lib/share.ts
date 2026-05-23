export type VisitorSharePayload = {
  guestName: string;
  code: string;
  estateName: string;
  hostUnit: string;
  validFrom?: string;
  validTo?: string;
};

export function buildVisitorShareText(p: VisitorSharePayload) {
  const lines = [
    `ThumbIt visitor invite · ${p.estateName}`,
    ``,
    `Guest: ${p.guestName}`,
    `Access code: ${p.code}`,
    `Host unit: ${p.hostUnit}`,
  ];
  if (p.validFrom && p.validTo) {
    lines.push(`Valid: ${p.validFrom} → ${p.validTo}`);
  }
  lines.push(``, `Show this code at the gate for entry.`);
  return lines.join("\n");
}

export async function shareVisitorInvite(p: VisitorSharePayload): Promise<"shared" | "copied"> {
  const text = buildVisitorShareText(p);
  const title = `Visitor invite · ${p.guestName}`;

  if (typeof navigator !== "undefined" && navigator.share) {
    try {
      await navigator.share({ title, text });
      return "shared";
    } catch (err) {
      if ((err as Error).name === "AbortError") throw err;
    }
  }

  await navigator.clipboard.writeText(text);
  return "copied";
}
