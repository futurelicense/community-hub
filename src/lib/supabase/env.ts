export const supabaseUrl =
  import.meta.env.VITE_SUPABASE_URL ??
  (typeof process !== "undefined"
    ? (process.env.VITE_SUPABASE_URL ?? process.env.SUPABASE_URL)
    : undefined);
export const supabaseAnonKey =
  import.meta.env.VITE_SUPABASE_ANON_KEY ??
  (typeof process !== "undefined"
    ? (process.env.VITE_SUPABASE_ANON_KEY ?? process.env.SUPABASE_ANON_KEY)
    : undefined);
export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);
