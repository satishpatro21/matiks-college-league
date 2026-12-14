import type { Metadata } from "next";
import { Suspense } from "react";

import { OutreachSettingsForm } from "@/components/admin/outreach/outreach-settings-form";
import { OutreachTabs } from "@/components/admin/outreach/outreach-tabs";
import { TemplatesEditor, type TemplateRow } from "@/components/admin/outreach/templates-editor";
import { Glass } from "@/components/glass";
import { Skeleton } from "@/components/ui/skeleton";
import { requireAdmin } from "@/lib/auth/admin";
import { countToReview } from "@/lib/outreach/data";
import { getOutreachSettings } from "@/lib/outreach/settings";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Outreach settings" };

const KIND_ORDER = { initial: 0, follow_up_1: 1, follow_up_2: 2 } as const;
const CHANNEL_ORDER: Record<string, number> = { email: 0, dm: 1, linkedin: 2 };

export default function OutreachSettingsPage() {
  return (
    <div className="fade-in space-y-5">
      <div>
        <p className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">Outreach · Founding Captains</p>
        <h1 className="text-5xl sm:text-6xl">Settings</h1>
      </div>
      <Suspense fallback={<Skeleton className="h-[28rem] w-full rounded-3xl" />}>
        <Settings />
      </Suspense>
    </div>
  );
}

async function Settings() {
  const { isWriter } = await requireAdmin();
  const supabase = await createClient();
  const [settings, { data: templates, error }, toReview] = await Promise.all([
    getOutreachSettings(supabase),
    supabase.from("outreach_templates").select("id, kind, channel, audience, subject, body, updated_at"),
    countToReview(supabase),
  ]);
  if (error) throw new Error(error.message);
  const sorted = [...(templates ?? [])].sort(
    (a, b) => KIND_ORDER[a.kind] - KIND_ORDER[b.kind] || (CHANNEL_ORDER[a.channel] ?? 9) - (CHANNEL_ORDER[b.channel] ?? 9) || a.audience.localeCompare(b.audience),
  ) as TemplateRow[];
  return (
    <>
      <OutreachTabs active="settings" toReview={toReview} />
      <Glass className="p-4 sm:p-6">
        <OutreachSettingsForm settings={settings} isWriter={isWriter} />
      </Glass>
      <Glass className="space-y-4 p-4 sm:p-6">
        <div>
          <h2 className="font-sans text-base font-bold normal-case">Message templates</h2>
          <p className="text-sm text-muted-foreground">
            Change the tone or offer here; new drafts use the latest wording. Existing drafts don&apos;t change.
          </p>
        </div>
        <TemplatesEditor templates={sorted} isWriter={isWriter} settings={settings} />
      </Glass>
    </>
  );
}
