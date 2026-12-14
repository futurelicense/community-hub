/**
 * Realtime channel names must be unique per subscription: supabase-js reuses a channel with
 * the same name, and adding listeners to an already-subscribed channel throws. Two components
 * on one screen watching the same table would otherwise crash the page.
 */
export function uniqueChannelName(base: string): string {
  return `${base}:${Math.random().toString(36).slice(2, 10)}`;
}
