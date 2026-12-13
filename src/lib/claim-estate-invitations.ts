import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";

/** Only verified invitations matching the signed-in email can be claimed. */
export async function claimEstateInvitations(client: SupabaseClient<Database>) {
  const { data, error } = await client.rpc("claim_estate_invitations");
  if (error) throw error;
  return data;
}
