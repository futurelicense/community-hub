/** Accept current and legacy six-character gate codes without guessing substrings. */
export function parseVisitorQrPayload(raw: string): string | null {
  if (raw.length > 2048) return null;
  const text = raw.trim();
  const plain = (value: string) => {
    const code = value.trim().replace(/[\s-]/g, "").toUpperCase();
    return /^[A-Z0-9]{6}$/.test(code) ? code : null;
  };
  const direct = plain(text);
  if (direct) return direct;
  try {
    const value: unknown = JSON.parse(text);
    if (value && typeof value === "object" && "code" in value && typeof value.code === "string") {
      return plain(value.code);
    }
  } catch {
    /* Not a JSON code. */
  }
  try {
    const url = new URL(text);
    if (url.protocol === "https:" || url.protocol === "http:") {
      const codes = url.searchParams.getAll("code");
      return codes.length === 1 ? plain(codes[0]) : null;
    }
  } catch {
    /* Not a URL. */
  }
  const labelled = text.match(/^(?:MYVILA|(?:entry|exit)(?: code)?):\s*([A-Z0-9\s-]+)$/i);
  return labelled ? plain(labelled[1]) : null;
}
