import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "./database.types";
import { isSupabaseConfigured, supabaseAnonKey, supabaseUrl } from "./env";

export { isSupabaseConfigured };

if (!isSupabaseConfigured && import.meta.env.DEV) {
  console.warn(
    "[MyVila] Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY. Copy .env.example to .env and run supabase db push.",
  );
}

export const supabase: SupabaseClient<Database> = createBrowserClient<Database>(
  supabaseUrl ?? "https://placeholder.supabase.co",
  supabaseAnonKey ?? "placeholder-anon-key",
);
