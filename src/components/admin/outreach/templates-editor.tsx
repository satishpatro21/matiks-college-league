"use client";

import { ChevronDownIcon, Loader2Icon } from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import { saveTemplate } from "@/app/admin/(panel)/outreach/settings/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { Tables } from "@/lib/database.types";
import {
  AUDIENCE_TEMPLATE_LABELS,
  KIND_LABELS,
  measure,
  PLACEHOLDERS,
  renderTemplate,
  TEMPLATE_CHANNEL_LABELS,
  type Channel,
  type OutreachSettings,
  type TemplateAudience,
  type TemplateChannel,
} from "@/lib/outreach/messages";
import { cn } from "@/lib/utils";

export type TemplateRow = Pick<Tables<"outreach_templates">, "id" | "kind" | "subject" | "body" | "updated_at"> & {
  channel: TemplateChannel;
  audience: TemplateAudience;
};

const SAMPLE = {
  full_name: null,
  role_title: "Club email",
  org_name: "Chess Club",
  detail: "Meets every Friday at 6pm in the student union and plays in the Collegiate Chess League.",
  institution: "University of California-Berkeley",
};
const sampleChannel = (c: TemplateChannel): Channel => (c === "email" ? "email" : c === "dm" ? "instagram" : "linkedin");

/** One card per template: edit subject/body with a live preview on a sample contact and the channel's length limit. */
export function TemplatesEditor({ templates, isWriter, settings }: { templates: TemplateRow[]; isWriter: boolean; settings: OutreachSettings }) {
  return (
    <div className="space-y-3">
      <details className="rounded-2xl bg-white/5 px-4 py-3 text-sm">
        <summary className="cursor-pointer font-semibold">Placeholders you can use</summary>
        <ul className="mt-2 grid gap-1 sm:grid-cols-2">
          {PLACEHOLDERS.map((p) => (
            <li key={p.key}>
              <code className="font-mono text-primary">{`{{${p.key}}}`}</code> <span className="text-muted-foreground">{p.help}</span>
            </li>
          ))}
        </ul>
      </details>
      {templates.map((t) => (
        <TemplateCard key={`${t.id}-${t.updated_at}`} template={t} isWriter={isWriter} settings={settings} />
      ))}
    </div>
  );
}

function TemplateCard({ template, isWriter, settings }: { template: TemplateRow; isWriter: boolean; settings: OutreachSettings }) {
  const [open, setOpen] = useState(false);
  const [subject, setSubject] = useState(template.subject ?? "");
  const [body, setBody] = useState(template.body);
  const [pending, start] = useTransition();
  const channel = sampleChannel(template.channel);
  const audience = template.audience === "formal" ? "staff" : "student_org";
  const preview = renderTemplate({ subject: subject || null, body }, { ...SAMPLE, audience }, settings, { originalSubject: "Founding Captain for UC Berkeley? (Matiks College League)" });
  const size = measure(channel, preview.body);
  const changed = body !== template.body || subject !== (template.subject ?? "");

  return (
    <div className="glass-surface rounded-2xl">
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left">
        <span>
          <span className="font-semibold">{KIND_LABELS[template.kind]}</span>
          <span className="text-muted-foreground">
            {" "}
            · {TEMPLATE_CHANNEL_LABELS[template.channel]} · {AUDIENCE_TEMPLATE_LABELS[template.audience]}
          </span>
        </span>
        <ChevronDownIcon className={cn("size-4 shrink-0 transition-transform", open && "rotate-180")} aria-hidden />
      </button>
      {open && (
        <div className="grid gap-4 border-t border-white/8 p-4 lg:grid-cols-2">
          <div className="space-y-3">
            {template.channel === "email" && (
              <Input value={subject} onChange={(e) => setSubject(e.target.value)} disabled={!isWriter} aria-label="Subject" placeholder="Subject" />
            )}
            <Textarea rows={12} value={body} onChange={(e) => setBody(e.target.value)} disabled={!isWriter} aria-label="Template" className="font-mono text-xs" />
            {isWriter && (
              <Button
                size="sm"
                disabled={pending || !changed}
                onClick={() =>
                  start(async () => {
                    const res = await saveTemplate({ id: template.id, subject: template.channel === "email" ? subject : null, body });
                    if (!res.ok) return void toast.error(res.error);
                    toast.success("Template saved");
                  })
                }
              >
                {pending && <Loader2Icon className="animate-spin" />} Save template
              </Button>
            )}
          </div>
          <div className="space-y-2 text-sm">
            <p className="flex items-baseline justify-between text-xs text-muted-foreground">
              <span>Preview (sample: Chess Club, UC Berkeley)</span>
              <span className={cn("font-mono", size.over && "font-semibold text-destructive")}>
                {size.used}/{size.max} {size.unit === "words" ? "words" : "characters"}
              </span>
            </p>
            <div className="rounded-xl bg-black/25 p-3">
              {preview.subject && <p className="mb-1.5 font-semibold">{preview.subject}</p>}
              <p className="whitespace-pre-wrap text-foreground/90">{preview.body}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
