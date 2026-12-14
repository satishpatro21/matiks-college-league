import "server-only";

import type { OutreachSettings } from "@/lib/outreach/messages";
import { createClient } from "@/lib/supabase/server";

type Supabase = Awaited<ReturnType<typeof createClient>>;

export async function getOutreachSettings(supabase: Supabase): Promise<OutreachSettings & { daily_cap: number }> {
  const { data, error } = await supabase
    .from("outreach_settings")
    .select("sender_name, company_name, contact_email, postal_address, league_name, league_start, daily_cap")
    .maybeSingle();
  if (error || !data) throw new Error(error?.message ?? "Outreach settings are missing. Run migration 0013.");
  return data;
}
