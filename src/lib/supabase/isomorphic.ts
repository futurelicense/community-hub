import { createIsomorphicFn } from "@tanstack/react-start";
import type { SupabaseClient } from "@supabase/supabase-js";
import { supabase } from "./client";
import type { Database } from "./database.types";

export const getSupabase = createIsomorphicFn()
  .server(async (): Promise<SupabaseClient<Database>> => {
    const { createSupabaseServerClient } = await import("./server.server");
    return createSupabaseServerClient();
  })
  .client((): SupabaseClient<Database> => supabase);
