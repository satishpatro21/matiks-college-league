"use client";

import {
  CheckIcon,
  CopyIcon,
  ExternalLinkIcon,
  Loader2Icon,
  MessageSquareReplyIcon,
  MoreHorizontalIcon,
  PencilIcon,
  SendIcon,
  Trash2Icon,
  Undo2Icon,
} from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import { deleteMessage, markSent, setMessagesStatus } from "@/app/admin/(panel)/outreach/messages/actions";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import type { Tables } from "@/lib/database.types";
import { contactHref, type ContactStatus, type ContactType } from "@/lib/outreach/constants";
import {
  CHANNEL_LABELS,
  emailFooter,
  friendlyInstitution,
  KIND_LABELS,
  measure,
  MESSAGE_STATUS_LABELS,
  type MessageStatus,
  type OutreachSettings,
} from "@/lib/outreach/messages";
import { cn } from "@/lib/utils";

import { MessageDialog } from "./message-dialog";
import { ReplyDialog } from "./reply-dialog";

export type MessageRow = Pick<
  Tables<"outreach_messages">,
  "id" | "contact_id" | "kind" | "channel" | "subject" | "body" | "status" | "sent_at" | "follow_up_1_due" | "follow_up_2_due" | "replied_at" | "reply_notes"
> & {
  contact: { name: string; org: string | null; role: string | null; type: ContactType; value: string; status: ContactStatus; institution: string };
};

const pill = "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium whitespace-nowrap";
const STATUS_STYLES: Record<MessageStatus, string> = {
  draft: "bg-white/8 text-foreground/85",
  approved: "bg-status-registration text-status-registration-fg",
  sent: "bg-status-live text-status-live-fg",
};

const isEmail = (c: MessageRow["channel"]) => c === "email" || c === "contact_form";

/** The exact text to paste: subject line + body (+ the address / opt-out footer for emails). */
function fullText(m: MessageRow, settings: OutreachSettings) {
  if (!isEmail(m.channel)) return m.body;
  return `${m.subject ? `Subject: ${m.subject}\n\n` : ""}${m.body}${m.channel === "email" ? `\n\n${emailFooter(settings)}` : ""}`;
}

const day = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric" });

/**
 * Drafts → Approved → Sent. Instagram, LinkedIn, Discord and contact forms are never sent automatically: copy the
 * text, open their profile, then Mark as sent. Bulk-approve whatever is within the channel limits.
 */
export function MessagesList({ rows, isWriter, settings }: { rows: MessageRow[]; isWriter: boolean; settings: OutreachSettings }) {
  const [pending, start] = useTransition();
  const [busy, setBusy] = useState<string | null>(null);
  const [editing, setEditing] = useState<MessageRow | null>(null);
  const [replying, setReplying] = useState<MessageRow | null>(null);
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const drafts = rows.filter((r) => r.status === "draft");

  function run(key: string, fn: () => Promise<{ ok: boolean; error?: string } & Record<string, unknown>>, done?: (res: Record<string, unknown>) => void) {
    setBusy(key);
    start(async () => {
      const res = await fn();
      setBusy(null);
      if (!res.ok) return void toast.error(res.error ?? "Something went wrong");
      done?.(res);
    });
  }

  async function copy(m: MessageRow) {
    try {
      await navigator.clipboard.writeText(fullText(m, settings));
      toast.success("Message copied");
    } catch {
      toast.error("Couldn't copy. Select the text instead.");
    }
  }

  return (
    <>
      {isWriter && drafts.length > 1 && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-white/5 px-4 py-2.5 text-sm">
          <span>Read each draft before approving. Drafts over the length limit stay as drafts.</span>
          <Button
            size="sm"
            disabled={pending}
            onClick={() =>
              run("all", () => setMessagesStatus(drafts.map((d) => d.id), "approved"), (res) =>
                toast.success(`Approved ${res.count}${res.blocked ? ` · ${res.blocked} need a fix first` : ""}`),
              )
            }
          >
            {busy === "all" ? <Loader2Icon className="animate-spin" /> : <CheckIcon />} Approve all {drafts.length} drafts shown
          </Button>
        </div>
      )}
      <ul className="space-y-2">
        {rows.map((m) => {
          const size = measure(m.channel, m.body);
          const href = contactHref(m.contact.type, m.contact.value);
          const expanded = open[m.id] ?? m.status !== "sent";
          const missingSubject = m.channel === "email" && !m.subject;
          return (
            <li key={m.id} className={cn("glass-surface space-y-3 rounded-2xl px-4 py-3", m.contact.status === "do_not_contact" && "opacity-55")}>
              <div className="flex flex-wrap items-start gap-x-4 gap-y-2">
                <div className="min-w-0 flex-1 basis-60">
                  <p className="truncate font-semibold">{m.contact.name}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {[m.contact.role, m.contact.name !== m.contact.org ? m.contact.org : null, friendlyInstitution(m.contact.institution)].filter(Boolean).join(" · ")}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-1">
                  <span className={cn(pill, "bg-white/8")}>{CHANNEL_LABELS[m.channel]}</span>
                  <span className={cn(pill, "bg-white/5 text-muted-foreground")}>{KIND_LABELS[m.kind]}</span>
                  <span className={cn(pill, STATUS_STYLES[m.status])}>{MESSAGE_STATUS_LABELS[m.status]}</span>
                  {m.replied_at && <span className={cn(pill, "bg-primary/15 text-primary")}>Replied</span>}
                </div>
              </div>

              <button
                type="button"
                className="block w-full rounded-xl bg-black/25 p-3 text-left text-sm"
                onClick={() => setOpen((o) => ({ ...o, [m.id]: !expanded }))}
                aria-expanded={expanded}
              >
                {m.subject && <p className="mb-1.5 font-semibold">{m.subject}</p>}
                <p className={cn("whitespace-pre-wrap text-foreground/90", !expanded && "line-clamp-2")}>{m.body}</p>
                {expanded && m.channel === "email" && <p className="mt-3 whitespace-pre-wrap text-xs text-muted-foreground">{emailFooter(settings)}</p>}
              </button>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                <div className="flex min-w-0 flex-1 basis-60 flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                  <span className={cn("font-mono", size.over && "font-semibold text-destructive")}>
                    {size.used}/{size.max} {size.unit === "words" ? "words" : "characters"}
                  </span>
                  {missingSubject && <span className="text-destructive">Needs a subject line</span>}
                  <span className="truncate font-mono">To: {m.contact.value}</span>
                  {m.sent_at && <span>Sent {new Date(m.sent_at).toLocaleDateString("en-US", { month: "short", day: "numeric" })}</span>}
                  {m.kind === "initial" && m.follow_up_1_due && !m.replied_at && (
                    <span>
                      Follow-ups {day(m.follow_up_1_due)} · {day(m.follow_up_2_due!)}
                    </span>
                  )}
                  {m.reply_notes && <span className="text-foreground/80">“{m.reply_notes}”</span>}
                </div>

                <div className="ml-auto flex items-center gap-1.5">
                  <Button size="sm" variant="ghost" onClick={() => void copy(m)}>
                    <CopyIcon /> Copy
                  </Button>
                  {href && (
                    <Button size="sm" variant="ghost" asChild>
                      <a href={href} target="_blank" rel="noreferrer">
                        <ExternalLinkIcon /> {m.channel === "email" ? "Open mail" : "Open profile"}
                      </a>
                    </Button>
                  )}
                  {isWriter && m.status === "draft" && (
                    <Button
                      size="sm"
                      disabled={pending || size.over || missingSubject}
                      title={size.over ? "Shorten it first" : missingSubject ? "Add a subject first" : undefined}
                      onClick={() => run(m.id, () => setMessagesStatus([m.id], "approved"), () => toast.success("Approved"))}
                    >
                      {busy === m.id ? <Loader2Icon className="animate-spin" /> : <CheckIcon />} Approve
                    </Button>
                  )}
                  {isWriter && m.status === "approved" && (
                    <Button size="sm" disabled={pending} onClick={() => run(m.id, () => markSent(m.id), () => toast.success("Marked as sent"))}>
                      {busy === m.id ? <Loader2Icon className="animate-spin" /> : <SendIcon />} Mark as sent
                    </Button>
                  )}
                  {isWriter && m.status === "sent" && m.kind === "initial" && !m.replied_at && (
                    <Button size="sm" variant="outline" onClick={() => setReplying(m)}>
                      <MessageSquareReplyIcon /> They replied
                    </Button>
                  )}
                  {isWriter && m.status !== "sent" && (
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="size-8" aria-label="More">
                          <MoreHorizontalIcon />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onSelect={() => setEditing(m)}>
                          <PencilIcon /> Edit
                        </DropdownMenuItem>
                        {m.status === "approved" && (
                          <DropdownMenuItem onSelect={() => run(m.id, () => setMessagesStatus([m.id], "draft"))}>
                            <Undo2Icon /> Back to draft
                          </DropdownMenuItem>
                        )}
                        <DropdownMenuSeparator />
                        <DropdownMenuItem variant="destructive" onSelect={() => run(m.id, () => deleteMessage(m.id), () => toast.success("Draft deleted"))}>
                          <Trash2Icon /> Delete draft
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  )}
                </div>
              </div>
            </li>
          );
        })}
      </ul>
      {editing && <MessageDialog key={editing.id} message={editing} onClose={() => setEditing(null)} />}
      {replying && <ReplyDialog key={replying.id} message={replying} onClose={() => setReplying(null)} />}
    </>
  );
}
