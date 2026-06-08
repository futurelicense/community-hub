import { createSupabaseServerClient } from "./server.server";

export function getSupabase() {
  return createSupabaseServerClient();
}
