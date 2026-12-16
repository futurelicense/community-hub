import { parseVisitorQrPayload } from "@/lib/visitor-qr";

/** Keep the complete frame until the scanner sends Enter; never verify a prefix. */
export const MAX_SCANNER_FRAME_LENGTH = 2048;

export function parseHardwareScan(raw: string): string | null {
  if (raw.length > MAX_SCANNER_FRAME_LENGTH) return null;
  return parseVisitorQrPayload(raw);
}
