import { cached } from "@/lib/session-cache";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";

/** Only verified invitations matching the signed-in email can be claimed. */
export async function claimEstateInvitations(client: SupabaseClient<Database>) {
  // Sign-in, route checks and the app all ask; claiming once a minute is enough.
  return cached("claim", 60_000, async () => {
    const { data, error } = await client.rpc("claim_estate_invitations");
    if (error) throw error;
    return data;
  });
}
