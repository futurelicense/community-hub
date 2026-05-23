/** Extract 6-char gate code from scanned QR text (plain code or ThumbIt JSON payload). */
export function parseVisitorQrPayload(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  if (/^[A-Z0-9]{6}$/i.test(trimmed)) {
    return trimmed.toUpperCase();
  }

  try {
    const parsed = JSON.parse(trimmed) as { code?: string };
    if (parsed?.code && /^[A-Z0-9]{6}$/i.test(parsed.code)) {
      return parsed.code.toUpperCase();
    }
  } catch {
    // not JSON
  }

  const match = trimmed.match(/\b([A-HJ-NP-Z2-9]{6})\b/i);
  return match ? match[1].toUpperCase() : null;
}
