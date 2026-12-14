import { ShieldBanIcon } from "lucide-react";
import type { Metadata } from "next";
import { Suspense } from "react";

import { OutreachTabs } from "@/components/admin/outreach/outreach-tabs";
import { SuppressionList } from "@/components/admin/outreach/suppression-list";
import { Glass } from "@/components/glass";
import { EmptyState } from "@/components/league/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { requireAdmin } from "@/lib/auth/admin";
import { countToReview } from "@/lib/outreach/data";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Do not contact" };

export default function SuppressionPage() {
  return (
    <div className="fade-in space-y-5">
      <div>
        <p className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">Outreach · Founding Captains</p>
        <h1 className="text-5xl sm:text-6xl">Do not contact</h1>
      </div>
      <Suspense fallback={<Skeleton className="h-80 w-full rounded-3xl" />}>
        <Suppression />
      </Suspense>
    </div>
  );
}

async function Suppression() {
  const { isWriter } = await requireAdmin();
  const supabase = await createClient();
  const [{ data, error }, toReview] = await Promise.all([
    supabase.from("suppression_list").select("id, value, reason, note, created_at").order("created_at", { ascending: false }).limit(1000),
    countToReview(supabase),
  ]);
  if (error) throw new Error(error.message);
  return (
    <>
      <OutreachTabs active="suppression" toReview={toReview} />
      <Glass className="space-y-4 p-3 sm:p-4">
        <p className="px-1 text-sm text-muted-foreground">
          Anyone who opts out, replies &ldquo;stop&rdquo; or asks to be removed. These emails and handles can never be added as contacts or messaged again.
        </p>
        {!data.length && !isWriter ? (
          <EmptyState icon={ShieldBanIcon} title="Nobody yet" description="People who opt out show up here." />
        ) : (
          <SuppressionList rows={data} isWriter={isWriter} />
        )}
      </Glass>
    </>
  );
}
