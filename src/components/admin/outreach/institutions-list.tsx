"use client";

import { CalendarDaysIcon, ExternalLinkIcon, PencilIcon, UsersRoundIcon } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import type { Tables } from "@/lib/database.types";
import { CONTACT_TARGET, CONTROL_LABELS, STATUS_LABELS, TYPE_LABELS, countryName, type InstitutionStatus } from "@/lib/outreach/constants";
import { cn } from "@/lib/utils";

import { InstitutionDialog, toFormValues } from "./institution-dialog";

export type InstitutionRow = Pick<
  Tables<"outreach_institutions">,
  | "id"
  | "name"
  | "type"
  | "country"
  | "state"
  | "city"
  | "website"
  | "student_org_url"
  | "calendar_url"
  | "spring_term_start"
  | "priority"
  | "status"
  | "notes"
  | "undergrad_size"
  | "control"
  | "scorecard_id"
> & { contactsFound: number; contactsToReview: number };

const pill = "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap";

const STATUS_STYLES: Record<InstitutionStatus, string> = {
  not_started: "bg-white/8 text-foreground/80",
  researching: "bg-status-registration text-status-registration-fg",
  contacting: "bg-status-pending text-status-pending-fg",
  captain_signed: "bg-status-live text-status-live-fg",
  closed: "bg-status-done text-status-done-fg",
};

const PRIORITY_STYLES: Record<number, string> = {
  1: "bg-primary/15 text-primary",
  2: "bg-white/8 text-foreground/85",
  3: "bg-white/5 text-muted-foreground",
};

const size = new Intl.NumberFormat("en-US");

/** Institutions with priority, status, contact progress and links; writers can open the editor. */
export function InstitutionsList({ rows, isWriter }: { rows: InstitutionRow[]; isWriter: boolean }) {
  const [editing, setEditing] = useState<InstitutionRow | null>(null);

  return (
    <>
      <ul className="space-y-1.5">
        {rows.map((r) => {
          const place = [r.city, r.state, r.country !== "US" ? countryName(r.country) : null].filter(Boolean).join(", ");
          const facts = [
            TYPE_LABELS[r.type],
            r.control ? CONTROL_LABELS[r.control] : null,
            r.undergrad_size ? `${size.format(r.undergrad_size)} undergrads` : null,
          ].filter(Boolean);
          const pct = Math.min(100, Math.round((r.contactsFound / CONTACT_TARGET) * 100));
          return (
            <li key={r.id} className="glass-surface flex flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl px-4 py-3">
              <div className="min-w-0 flex-1 basis-64">
                <p className="truncate font-semibold">{r.name}</p>
                <p className="truncate text-xs text-muted-foreground">
                  {[place, ...facts].filter(Boolean).join(" · ")}
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                <span className={cn(pill, "font-mono", PRIORITY_STYLES[r.priority])} title="Priority">
                  P{r.priority}
                </span>
                <span className={cn(pill, STATUS_STYLES[r.status])}>{STATUS_LABELS[r.status]}</span>
              </div>
              <Link
                href={`/admin/outreach/contacts?institution=${r.id}`}
                className="block w-40 rounded-lg p-1 hover:bg-white/5"
                title={`${r.contactsFound} of ${CONTACT_TARGET} contacts found`}
              >
                <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <UsersRoundIcon className="size-3.5" aria-hidden />
                  <span>
                    <span className="font-mono text-foreground">{r.contactsFound}</span> of {CONTACT_TARGET} contacts
                  </span>
                </p>
                <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-white/8" aria-hidden>
                  <div className="h-full rounded-full bg-primary" style={{ width: `${pct}%` }} />
                </div>
                {r.contactsToReview > 0 && <p className="mt-1 text-[11px] font-semibold text-status-pending-fg">+{r.contactsToReview} to review</p>}
              </Link>
              <div className="ml-auto flex items-center gap-0.5">
                {r.spring_term_start && (
                  <span className="mr-1 hidden items-center gap-1 text-xs text-muted-foreground sm:inline-flex" title="Spring term starts">
                    <CalendarDaysIcon className="size-3.5" aria-hidden />
                    {new Date(`${r.spring_term_start}T00:00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                  </span>
                )}
                {r.website && (
                  <Button asChild variant="ghost" size="icon" className="size-8">
                    <a href={r.website} target="_blank" rel="noreferrer" aria-label={`${r.name} website`}>
                      <ExternalLinkIcon />
                    </a>
                  </Button>
                )}
                {isWriter && (
                  <Button variant="ghost" size="icon" className="size-8" aria-label={`Edit ${r.name}`} onClick={() => setEditing(r)}>
                    <PencilIcon />
                  </Button>
                )}
              </div>
            </li>
          );
        })}
      </ul>
      {editing && <InstitutionDialog key={editing.id} initial={toFormValues(editing)} onClose={() => setEditing(null)} />}
    </>
  );
}
