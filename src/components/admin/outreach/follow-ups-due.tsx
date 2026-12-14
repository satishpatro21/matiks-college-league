"use client";

import { AlarmClockIcon, Loader2Icon } from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import { draftFollowUp } from "@/app/admin/(panel)/outreach/messages/actions";
import { Glass } from "@/components/glass";
import { Button } from "@/components/ui/button";
import { CHANNEL_LABELS, KIND_LABELS, friendlyInstitution, type Channel } from "@/lib/outreach/messages";

export type DueRow = { contactId: string; step: "follow_up_1" | "follow_up_2"; channel: Channel; name: string; institution: string; due: string };

/** Who's due for follow-up 1 (day 3) or 2 (day 7) today. A reply removes them from this list. */
export function FollowUpsDue({ rows, isWriter }: { rows: DueRow[]; isWriter: boolean }) {
  const [busy, setBusy] = useState<string | null>(null);
  const [, start] = useTransition();
  return (
    <Glass className="space-y-3 p-4 sm:p-5">
      <h2 className="flex items-center gap-2 font-sans text-base font-bold normal-case">
        <AlarmClockIcon className="size-4 text-primary" aria-hidden /> Follow-ups due ({rows.length})
      </h2>
      <ul className="space-y-1.5">
        {rows.map((r) => (
          <li key={`${r.contactId}-${r.step}`} className="glass-surface flex flex-wrap items-center gap-x-4 gap-y-1 rounded-2xl px-4 py-2.5 text-sm">
            <span className="min-w-0 flex-1 truncate">
              <span className="font-semibold">{r.name}</span> · {friendlyInstitution(r.institution)}
            </span>
            <span className="text-xs text-muted-foreground">
              {KIND_LABELS[r.step]} · {CHANNEL_LABELS[r.channel]} · due {new Date(`${r.due}T12:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
            </span>
            {isWriter && (
              <Button
                size="sm"
                variant="outline"
                disabled={busy === r.contactId}
                onClick={() => {
                  setBusy(r.contactId);
                  start(async () => {
                    const res = await draftFollowUp(r.contactId, r.step);
                    setBusy(null);
                    if (!res.ok) toast.error(res.error);
                    else toast.success("Follow-up drafted");
                  });
                }}
              >
                {busy === r.contactId && <Loader2Icon className="animate-spin" />} Draft follow-up
              </Button>
            )}
          </li>
        ))}
      </ul>
    </Glass>
  );
}
