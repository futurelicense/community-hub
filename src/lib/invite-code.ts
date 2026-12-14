// Unambiguous characters (no 0/O, 1/I/L) so codes can be read out at the gate.
const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

/** Random invite code such as `RES-7KQ4-M9TX`; 8 random characters ≈ 39 bits. */
export function generateInviteCode(prefix: "RES" | "GRD"): string {
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);
  const chars = Array.from(bytes, (b) => ALPHABET[b % ALPHABET.length]).join("");
  return `${prefix}-${chars.slice(0, 4)}-${chars.slice(4)}`;
}

/** Guard codes are short-lived and few-use; resident codes cover a whole estate. */
export const INVITE_DEFAULTS = {
  resident: { maxUses: 200, expiresDays: 90 },
  guard: { maxUses: 5, expiresDays: 7 },
} as const;
