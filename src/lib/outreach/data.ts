import "server-only";

import { createClient } from "@/lib/supabase/server";

type Supabase = Awaited<ReturnType<typeof createClient>>;

/** How many contacts wait for review (for the Contacts tab badge). */
export async function countToReview(supabase: Supabase): Promise<number> {
  const { count } = await supabase.from("outreach_contacts").select("id", { count: "exact", head: true }).eq("status", "pending_review");
  return count ?? 0;
}

/** Per institution: approved contacts (every status but "to review") and contacts waiting for review. */
export async function contactCounts(supabase: Supabase, institutionIds: string[]) {
  const counts = new Map<string, { found: number; toReview: number }>();
  if (!institutionIds.length) return counts;
  const { data } = await supabase.from("outreach_contacts").select("institution_id, status").in("institution_id", institutionIds);
  for (const c of data ?? []) {
    const n = counts.get(c.institution_id) ?? { found: 0, toReview: 0 };
    if (c.status === "pending_review") n.toReview++;
    else n.found++;
    counts.set(c.institution_id, n);
  }
  return counts;
}
