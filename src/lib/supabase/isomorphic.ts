import { createIsomorphicFn } from "@tanstack/react-start";
import type { SupabaseClient } from "@supabase/supabase-js";
import { supabase } from "./client";
import type { Database } from "./database.types";

export const getSupabase = createIsomorphicFn()
  .server((): SupabaseClient<Database> => {
    const { getSupabase: getServerSupabase } = require("./getSupabase.server") as typeof import("./getSupabase.server");
    return getServerSupabase();
  })
  .client((): SupabaseClient<Database> => supabase);
