"use client";

import {
  AtSignIcon,
  BanIcon,
  BriefcaseBusinessIcon,
  CheckIcon,
  ExternalLinkIcon,
  FileTextIcon,
  Loader2Icon,
  MailIcon,
  MailWarningIcon,
  MessagesSquareIcon,
  MoreHorizontalIcon,
  PencilIcon,
  PhoneIcon,
  Trash2Icon,
  XIcon,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import { reviewContacts, setContactStatus, suppressContact } from "@/app/admin/(panel)/outreach/contacts/actions";
import { CopyButton } from "@/components/league/copy-button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { Tables } from "@/lib/database.types";
import {
  AUDIENCE_LABELS,
  CONFIDENCE_LABELS,
  CONTACT_STATUS_LABELS,
  CONTACT_TYPE_LABELS,
  contactHref,
  SETTABLE_CONTACT_STATUSES,
  type Confidence,
  type ContactStatus,
  type ContactType,
  type InstitutionType,
} from "@/lib/outreach/constants";
import { cn } from "@/lib/utils";

import { ContactDialog, contactToForm } from "./contact-dialog";

export type ContactRow = Pick<
  Tables<"outreach_contacts">,
  | "id"
  | "institution_id"
  | "full_name"
  | "role_title"
  | "org_name"
  | "contact_type"
  | "contact_value"
  | "source_url"
  | "detail"
  | "found_on"
  | "confidence"
  | "audience"
  | "status"
  | "mx_ok"
  | "notes"
> & { institution: { name: string; state: string | null; type: InstitutionType } | null };

const ICONS: Record<ContactType, LucideIcon> = {
  email: MailIcon,
  instagram: AtSignIcon,
  linkedin: BriefcaseBusinessIcon,
  discord: MessagesSquareIcon,
  contact_form: FileTextIcon,
  office_phone: PhoneIcon,
};

const pill = "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium whitespace-nowrap";
const CONFIDENCE_STYLES: Record<Confidence, string> = {
  high: "bg-status-live text-status-live-fg",
  medium: "bg-status-registration text-status-registration-fg",
  low: "bg-status-pending text-status-pending-fg",
};

const host = (url: string) => {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
};

/**
 * Contacts with channel, source link and confidence. Waiting for review: Approve / Reject (bulk when filtered to
 * "To review"). Otherwise a status menu plus Edit, Do not contact, and Delete (also blocks re-adding).
 */
export function ContactsList({ rows, isWriter, reviewing }: { rows: ContactRow[]; isWriter: boolean; reviewing: boolean }) {
  const [pending, startTransition] = useTransition();
  const [busy, setBusy] = useState<string | null>(null);
  const [editing, setEditing] = useState<ContactRow | null>(null);
  const [confirm, setConfirm] = useState<{ row: ContactRow; remove: boolean } | null>(null);
  const pendingIds = rows.filter((r) => r.status === "pending_review").map((r) => r.id);

  function review(idsToReview: string[], decision: "approve" | "reject", key: string) {
    setBusy(key);
    startTransition(async () => {
      const res = await reviewContacts(idsToReview, decision);
      setBusy(null);
      if (!res.ok) return void toast.error(res.error);
      toast.success(`${decision === "approve" ? "Approved" : "Rejected"} ${res.count} ${res.count === 1 ? "contact" : "contacts"}`);
    });
  }

  function status(row: ContactRow, value: ContactStatus) {
    setBusy(row.id);
    startTransition(async () => {
      const res = await setContactStatus(row.id, value);
      setBusy(null);
      if (!res.ok) toast.error(res.error);
    });
  }

  return (
    <>
      {isWriter && reviewing && pendingIds.length > 1 && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-status-pending/40 px-4 py-2.5 text-sm">
          <span>Check each source link before approving. Rejected contacts are deleted.</span>
          <Button size="sm" disabled={pending} onClick={() => review(pendingIds, "approve", "all")}>
            {busy === "all" ? <Loader2Icon className="animate-spin" /> : <CheckIcon />} Approve all {pendingIds.length} shown
          </Button>
        </div>
      )}
      <ul className="space-y-1.5">
        {rows.map((r) => {
          const Icon = ICONS[r.contact_type];
          const href = contactHref(r.contact_type, r.contact_value);
          const title = r.full_name || r.org_name || r.role_title || r.contact_value;
          // Title is the person, else the club; the line under it adds what the title doesn't already say.
          const sub = [r.role_title, title !== r.org_name ? r.org_name : null].filter(Boolean).join(" · ");
          const dnc = r.status === "do_not_contact";
          return (
            <li key={r.id} className={cn("glass-surface space-y-2 rounded-2xl px-4 py-3", dnc && "opacity-55")}>
              <div className="flex flex-wrap items-start gap-x-4 gap-y-2">
                <div className="min-w-0 flex-1 basis-60">
                  <p className="truncate font-semibold">{title}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {sub && <>{sub} · </>}
                    {r.institution && (
                      <Link href={`/admin/outreach/contacts?institution=${r.institution_id}`} className="underline-offset-2 hover:underline">
                        {r.institution.name}
                        {r.institution.state ? `, ${r.institution.state}` : ""}
                      </Link>
                    )}
                  </p>
                </div>
                <div className="flex min-w-0 basis-72 items-center gap-1.5">
                  <Icon className="size-4 shrink-0 text-muted-foreground" aria-label={CONTACT_TYPE_LABELS[r.contact_type]} />
                  {href ? (
                    <a href={href} target="_blank" rel="noreferrer" className="min-w-0 truncate font-mono text-sm hover:underline">
                      {r.contact_value.replace(/^https?:\/\/(www\.)?/, "")}
                    </a>
                  ) : (
                    <span className="min-w-0 truncate font-mono text-sm">{r.contact_value}</span>
                  )}
                  <CopyButton value={r.contact_value} label={CONTACT_TYPE_LABELS[r.contact_type]} className="shrink-0" />
                </div>
                <div className="flex flex-wrap items-center gap-1">
                  <span className={cn(pill, CONFIDENCE_STYLES[r.confidence])}>{CONFIDENCE_LABELS[r.confidence]}</span>
                  <span className={cn(pill, "bg-white/8 text-foreground/80")}>{AUDIENCE_LABELS[r.audience]}</span>
                  {r.mx_ok === false && (
                    <span className={cn(pill, "bg-destructive/15 text-destructive")} title="The email's domain has no mail server">
                      <MailWarningIcon className="size-3" aria-hidden /> No mail server
                    </span>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                <div className="min-w-0 flex-1 basis-60 space-y-0.5 text-xs text-muted-foreground">
                  {r.detail && <p className="line-clamp-2 text-foreground/75 italic">“{r.detail}”</p>}
                  <a href={r.source_url} target="_blank" rel="noreferrer" className="inline-flex max-w-full items-center gap-1 hover:text-foreground">
                    <ExternalLinkIcon className="size-3 shrink-0" aria-hidden />
                    <span className="truncate">Source: {host(r.source_url)}</span>
                  </a>
                </div>

                {isWriter && r.status === "pending_review" ? (
                  <div className="ml-auto flex gap-1.5">
                    <Button size="sm" variant="outline" disabled={pending} onClick={() => review([r.id], "reject", `r-${r.id}`)}>
                      {busy === `r-${r.id}` ? <Loader2Icon className="animate-spin" /> : <XIcon />} Reject
                    </Button>
                    <Button size="sm" disabled={pending} onClick={() => review([r.id], "approve", `a-${r.id}`)}>
                      {busy === `a-${r.id}` ? <Loader2Icon className="animate-spin" /> : <CheckIcon />} Approve
                    </Button>
                  </div>
                ) : (
                  <div className="ml-auto flex items-center gap-1">
                    {isWriter && !dnc ? (
                      <Select value={r.status} onValueChange={(v) => status(r, v as ContactStatus)} disabled={busy === r.id}>
                        <SelectTrigger aria-label="Status" className="h-8 min-w-32 rounded-full text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {SETTABLE_CONTACT_STATUSES.map((s) => (
                            <SelectItem key={s} value={s}>
                              {CONTACT_STATUS_LABELS[s]}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    ) : (
                      <span className={cn(pill, dnc ? "bg-destructive/15 text-destructive" : "bg-white/8")}>{CONTACT_STATUS_LABELS[r.status]}</span>
                    )}
                    {isWriter && (
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="size-8" aria-label={`More for ${title}`}>
                            <MoreHorizontalIcon />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onSelect={() => setEditing(r)}>
                            <PencilIcon /> Edit
                          </DropdownMenuItem>
                          {!dnc && (
                            <DropdownMenuItem onSelect={() => setConfirm({ row: r, remove: false })}>
                              <BanIcon /> Do not contact
                            </DropdownMenuItem>
                          )}
                          <DropdownMenuSeparator />
                          <DropdownMenuItem variant="destructive" onSelect={() => setConfirm({ row: r, remove: true })}>
                            <Trash2Icon /> Delete (asked to be removed)
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    )}
                  </div>
                )}
              </div>
            </li>
          );
        })}
      </ul>

      {editing && (
        <ContactDialog
          key={editing.id}
          institution={{ id: editing.institution_id, name: editing.institution?.name ?? "", type: editing.institution?.type ?? "university" }}
          initial={contactToForm(editing)}
          onClose={() => setEditing(null)}
        />
      )}

      <AlertDialog open={!!confirm} onOpenChange={(o) => !o && setConfirm(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{confirm?.remove ? "Delete this contact?" : "Never contact them?"}</AlertDialogTitle>
            <AlertDialogDescription>
              {confirm?.remove
                ? `${confirm.row.contact_value} is deleted (with any messages later) and added to the do-not-contact list, so it can't be found or added again.`
                : `${confirm?.row.contact_value} goes on the do-not-contact list. Nothing will ever be sent to it, at any institution.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() => {
                const c = confirm!;
                setConfirm(null);
                startTransition(async () => {
                  const res = await suppressContact(c.row.id, c.remove);
                  if (!res.ok) return void toast.error(res.error);
                  toast.success(c.remove ? "Deleted and blocked" : "Added to do not contact");
                });
              }}
            >
              {confirm?.remove ? "Delete" : "Do not contact"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
