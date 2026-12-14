"use client";

import { Loader2Icon, SparklesIcon } from "lucide-react";
import { useTransition } from "react";
import { toast } from "sonner";

import { generateDrafts } from "@/app/admin/(panel)/outreach/messages/actions";
import { Button } from "@/components/ui/button";

/** First-message drafts for every approved contact without one, from the Settings templates. */
export function GenerateDraftsButton({ ready }: { ready: number }) {
  const [pending, start] = useTransition();
  return (
    <Button
      disabled={pending || ready === 0}
      onClick={() =>
        start(async () => {
          const res = await generateDrafts();
          if (!res.ok) return void toast.error(res.error);
          toast.success(
            `${res.created} ${res.created === 1 ? "draft" : "drafts"} written${res.overLimit ? ` · ${res.overLimit} over the length limit, shorten before approving` : ""}`,
          );
        })
      }
    >
      {pending ? <Loader2Icon className="animate-spin" /> : <SparklesIcon />}
      Generate drafts{ready ? ` (${ready})` : ""}
    </Button>
  );
}
