import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "./database.types";

export async function getSupabase(): Promise<SupabaseClient<Database>> {
  if (typeof window === "undefined") {
    const { createSupabaseServerClient } = await import("./server");
    return createSupabaseServerClient();
  }
  const { supabase } = await import("./client");
  return supabase;
}
