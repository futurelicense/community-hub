/** Charset used when generating visitor codes (matches genCode in format.ts). */
const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const CODE_PATTERN = new RegExp(`^[${CODE_ALPHABET}]{6}$`, "i");
const CODE_SEARCH = new RegExp(`[${CODE_ALPHABET}]{6}`, "i");

/** Extract 6-char gate code from scanned QR text (plain code, JSON, or noisy camera reads). */
export function parseVisitorQrPayload(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  if (CODE_PATTERN.test(trimmed)) {
    return normalizeCode(trimmed);
  }

  try {
    const parsed = JSON.parse(trimmed) as { code?: string };
    if (parsed?.code) {
      const fromJson = parseVisitorQrPayload(String(parsed.code));
      if (fromJson) return fromJson;
    }
  } catch {
    // not JSON
  }

  // Plain text with prefix e.g. "MYVILA:ABC123" or URL query params
  const match = trimmed.match(CODE_SEARCH);
  if (match) return normalizeCode(match[0]);

  // Camera sometimes inserts spaces/dashes between characters
  const compact = trimmed.replace(/[^A-Za-z0-9]/g, "");
  const compactMatch = compact.match(CODE_SEARCH);
  if (compactMatch) return normalizeCode(compactMatch[0]);

  return null;
}

function normalizeCode(code: string): string | null {
  const upper = code.toUpperCase();
  return CODE_PATTERN.test(upper) ? upper : null;
}
