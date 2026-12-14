import { ChevronLeftIcon, ChevronRightIcon, ContactIcon, XIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { ContactsList, type ContactRow } from "@/components/admin/outreach/contacts-list";
import { ContactsToolbar } from "@/components/admin/outreach/contacts-toolbar";
import { OutreachFilters } from "@/components/admin/outreach/outreach-filters";
import { OutreachTabs } from "@/components/admin/outreach/outreach-tabs";
import { UrlSearch } from "@/components/admin/url-search";
import { Glass } from "@/components/glass";
import { EmptyState } from "@/components/league/empty-state";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { requireAdmin } from "@/lib/auth/admin";
import {
  AUDIENCE_LABELS,
  AUDIENCES,
  CONFIDENCE_LABELS,
  CONFIDENCES,
  CONTACT_STATUS_LABELS,
  CONTACT_STATUSES,
  CONTACT_TARGET,
  CONTACT_TYPE_LABELS,
  CONTACT_TYPES,
  type Audience,
  type Confidence,
  type ContactStatus,
  type ContactType,
} from "@/lib/outreach/constants";
import { countToReview } from "@/lib/outreach/data";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Outreach contacts" };

const PAGE_SIZE = 50;
const one = (v: string | string[] | undefined) => (typeof v === "string" ? v.trim() : "");
const pick = <T extends string>(v: string, list: readonly T[]) => ((list as readonly string[]).includes(v) ? (v as T) : null);

export default function ContactsPage({ searchParams }: PageProps<"/admin/outreach/contacts">) {
  return (
    <div className="fade-in space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">Outreach · Founding Captains</p>
          <h1 className="text-5xl sm:text-6xl">Contacts</h1>
        </div>
      </div>
      <Suspense fallback={<Skeleton className="h-[28rem] w-full rounded-3xl" />}>
        <Contacts searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Contacts({ searchParams }: Pick<PageProps<"/admin/outreach/contacts">, "searchParams">) {
  const [{ isWriter }, params] = await Promise.all([requireAdmin(), searchParams]);
  const supabase = await createClient();

  const q = one(params.q).replace(/[,()%*\\]/g, " ").trim().slice(0, 100);
  const status = pick<ContactStatus>(one(params.status), CONTACT_STATUSES);
  const type = pick<ContactType>(one(params.type), CONTACT_TYPES);
  const audience = pick<Audience>(one(params.audience), AUDIENCES);
  const confidence = pick<Confidence>(one(params.confidence), CONFIDENCES);
  const institutionId = /^[0-9a-f-]{36}$/i.test(one(params.institution)) ? one(params.institution) : null;
  const page = Math.max(1, Math.floor(Number(one(params.page)) || 1));

  let query = supabase
    .from("outreach_contacts")
    .select(
      "id, institution_id, full_name, role_title, org_name, contact_type, contact_value, source_url, detail, found_on, confidence, audience, status, mx_ok, notes, outreach_institutions(name, state, type)",
      { count: "exact" },
    );
  if (q) query = query.or(`full_name.ilike.%${q}%,org_name.ilike.%${q}%,role_title.ilike.%${q}%,contact_value.ilike.%${q}%`);
  if (status) query = query.eq("status", status);
  if (type) query = query.eq("contact_type", type);
  if (audience) query = query.eq("audience", audience);
  if (confidence) query = query.eq("confidence", confidence);
  if (institutionId) query = query.eq("institution_id", institutionId);

  const from = (page - 1) * PAGE_SIZE;
  const [{ data, count, error }, toReview, institution] = await Promise.all([
    query.order("institution_id").order("confidence").order("created_at").range(from, from + PAGE_SIZE - 1),
    countToReview(supabase),
    institutionId
      ? supabase.from("outreach_institutions").select("id, name, type").eq("id", institutionId).maybeSingle().then((r) => r.data)
      : Promise.resolve(null),
  ]);
  if (error) throw new Error(error.message);

  const total = count ?? 0;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const filtered = !!(q || status || type || audience || confidence || institutionId);
  const rows: ContactRow[] = (data ?? []).map(({ outreach_institutions: inst, ...c }) => ({
    ...c,
    institution: inst ? { name: inst.name, state: inst.state, type: inst.type } : null,
  }));
  const pageHref = (n: number) => {
    const next = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) if (typeof v === "string" && v && k !== "page") next.set(k, v);
    if (n > 1) next.set("page", String(n));
    return `/admin/outreach/contacts${next.size ? `?${next}` : ""}`;
  };
  const withoutInstitution = () => {
    const next = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) if (typeof v === "string" && v && k !== "page" && k !== "institution") next.set(k, v);
    return `/admin/outreach/contacts${next.size ? `?${next}` : ""}`;
  };

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <OutreachTabs active="contacts" toReview={toReview} />
        {isWriter && <ContactsToolbar institution={institution ? { id: institution.id, name: institution.name, type: institution.type } : null} />}
      </div>
      <Glass className="space-y-3 p-2 sm:p-3">
        <div className="flex flex-col gap-3 p-1 lg:flex-row lg:items-center lg:justify-between">
          <OutreachFilters
            extraKeys={["institution"]}
            menus={[
              {
                key: "status",
                label: "Status",
                all: "All statuses",
                options: CONTACT_STATUSES.map((s) => ({ value: s, label: CONTACT_STATUS_LABELS[s] })),
              },
              { key: "type", label: "Channel", all: "All channels", options: CONTACT_TYPES.map((t) => ({ value: t, label: CONTACT_TYPE_LABELS[t] })) },
              { key: "audience", label: "Audience", all: "All audiences", options: AUDIENCES.map((a) => ({ value: a, label: AUDIENCE_LABELS[a] })) },
              {
                key: "confidence",
                label: "Confidence",
                all: "Any confidence",
                options: CONFIDENCES.map((c) => ({ value: c, label: CONFIDENCE_LABELS[c] })),
              },
            ]}
          />
          <UrlSearch placeholder="Search name, club, email…" className="lg:w-72" />
        </div>
        <div className="flex flex-wrap items-center gap-2 px-2 text-sm text-muted-foreground">
          {institution && (
            <Link
              href={withoutInstitution()}
              className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 font-semibold text-foreground hover:bg-white/15"
            >
              {institution.name} <XIcon className="size-3.5" aria-label="Show all institutions" />
            </Link>
          )}
          <span>
            <span className="font-mono text-foreground">{total.toLocaleString("en-US")}</span> {total === 1 ? "contact" : "contacts"}
            {institution ? ` of ${CONTACT_TARGET}` : filtered ? " match" : ""}
          </span>
        </div>
        {rows.length === 0 ? (
          <EmptyState
            icon={ContactIcon}
            title={filtered ? "Nothing here" : "No contacts yet"}
            description={
              filtered
                ? "Try another filter or clear the search."
                : isWriter
                  ? "Import the contacts CSV Claude researched for you, or add one by hand from an institution's contacts."
                  : "An admin can import contacts."
            }
          />
        ) : (
          <ContactsList rows={rows} isWriter={isWriter} reviewing={status === "pending_review"} />
        )}
        {pages > 1 && (
          <nav aria-label="Pages" className="flex items-center justify-between gap-3 px-2 pt-1 pb-1">
            <Button asChild variant="ghost" size="sm" className={page <= 1 ? "pointer-events-none opacity-40" : undefined}>
              <Link href={pageHref(page - 1)} aria-disabled={page <= 1}>
                <ChevronLeftIcon /> Previous
              </Link>
            </Button>
            <span className="font-mono text-sm text-muted-foreground">
              {page} / {pages}
            </span>
            <Button asChild variant="ghost" size="sm" className={page >= pages ? "pointer-events-none opacity-40" : undefined}>
              <Link href={pageHref(page + 1)} aria-disabled={page >= pages}>
                Next <ChevronRightIcon />
              </Link>
            </Button>
          </nav>
        )}
      </Glass>
    </>
  );
}
