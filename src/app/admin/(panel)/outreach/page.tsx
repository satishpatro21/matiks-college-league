import { ChevronLeftIcon, ChevronRightIcon, GraduationCapIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { InstitutionsList, type InstitutionRow } from "@/components/admin/outreach/institutions-list";
import { OutreachFilters } from "@/components/admin/outreach/outreach-filters";
import { OutreachTabs } from "@/components/admin/outreach/outreach-tabs";
import { OutreachToolbar } from "@/components/admin/outreach/outreach-toolbar";
import { UrlSearch } from "@/components/admin/url-search";
import { Glass } from "@/components/glass";
import { EmptyState } from "@/components/league/empty-state";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { requireAdmin } from "@/lib/auth/admin";
import { Constants } from "@/lib/database.types";
import {
  countryName,
  INSTITUTION_STATUSES,
  INSTITUTION_TYPES,
  PRIORITY_LABELS,
  STATUS_LABELS,
  TYPE_LABELS,
  type InstitutionStatus,
  type InstitutionType,
} from "@/lib/outreach/constants";
import { contactCounts, countToReview } from "@/lib/outreach/data";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Outreach" };

const PAGE_SIZE = 50;
const one = (v: string | string[] | undefined) => (typeof v === "string" ? v.trim() : "");

export default function OutreachPage({ searchParams }: PageProps<"/admin/outreach">) {
  return (
    <div className="fade-in space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">Outreach · Founding Captains</p>
          <h1 className="text-5xl sm:text-6xl">Institutions</h1>
        </div>
        <Suspense>
          <Toolbar />
        </Suspense>
      </div>
      <Suspense fallback={<div className="h-9" />}>
        <Tabs />
      </Suspense>
      <Suspense fallback={<Skeleton className="h-[28rem] w-full rounded-3xl" />}>
        <Institutions searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Tabs() {
  await requireAdmin();
  return <OutreachTabs active="institutions" toReview={await countToReview(await createClient())} />;
}

async function Toolbar() {
  const { isWriter } = await requireAdmin();
  return isWriter ? <OutreachToolbar /> : null;
}

async function Institutions({ searchParams }: Pick<PageProps<"/admin/outreach">, "searchParams">) {
  const [{ isWriter }, params] = await Promise.all([requireAdmin(), searchParams]);
  const supabase = await createClient();

  // Strip characters PostgREST's or() syntax treats specially.
  const q = one(params.q).replace(/[,()%*\\]/g, " ").trim().slice(0, 100);
  const country = one(params.country).toUpperCase();
  const state = one(params.state);
  const type = (Constants.public.Enums.outreach_institution_type as readonly string[]).includes(one(params.type)) ? (one(params.type) as InstitutionType) : null;
  const status = (Constants.public.Enums.outreach_institution_status as readonly string[]).includes(one(params.status))
    ? (one(params.status) as InstitutionStatus)
    : null;
  const priority = ["1", "2", "3"].includes(one(params.priority)) ? Number(one(params.priority)) : null;
  const page = Math.max(1, Math.floor(Number(one(params.page)) || 1));

  let query = supabase
    .from("outreach_institutions")
    .select(
      "id, name, type, country, state, city, website, student_org_url, calendar_url, spring_term_start, priority, status, notes, undergrad_size, control, scorecard_id",
      { count: "exact" },
    );
  if (q) query = query.or(`name.ilike.%${q}%,city.ilike.%${q}%`);
  if (/^[A-Z]{2}$/.test(country)) query = query.eq("country", country);
  if (state) query = query.eq("state", state);
  if (type) query = query.eq("type", type);
  if (status) query = query.eq("status", status);
  if (priority) query = query.eq("priority", priority);

  const from = (page - 1) * PAGE_SIZE;
  const [{ data, count, error }, places] = await Promise.all([
    query
      .order("priority")
      .order("undergrad_size", { ascending: false, nullsFirst: false })
      .order("name")
      .range(from, from + PAGE_SIZE - 1),
    getPlaces(supabase),
  ]);
  if (error) throw new Error(error.message);

  const total = count ?? 0;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const filtered = !!(q || country || state || type || status || priority);
  const counts = await contactCounts(supabase, (data ?? []).map((r) => r.id));
  const rows: InstitutionRow[] = (data ?? []).map((r) => ({
    ...r,
    contactsFound: counts.get(r.id)?.found ?? 0,
    contactsToReview: counts.get(r.id)?.toReview ?? 0,
  }));
  const pageHref = (n: number) => {
    const next = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) if (typeof v === "string" && v && k !== "page") next.set(k, v);
    if (n > 1) next.set("page", String(n));
    return `/admin/outreach${next.size ? `?${next}` : ""}`;
  };

  return (
    <Glass className="space-y-3 p-2 sm:p-3">
      <div className="flex flex-col gap-3 p-1 lg:flex-row lg:items-center lg:justify-between">
        <OutreachFilters
          menus={[
            { key: "country", label: "Country", all: "All countries", clears: ["state"], options: places.countries.map((c) => ({ value: c, label: countryName(c) })) },
            {
              key: "state",
              label: "State",
              all: "All states",
              options: [...new Set((country ? places.states.filter((s) => s.country === country) : places.states).map((s) => s.state))].map((s) => ({ value: s, label: s })),
            },
            { key: "type", label: "Type", all: "All types", options: INSTITUTION_TYPES.map((t) => ({ value: t, label: TYPE_LABELS[t] })) },
            { key: "priority", label: "Priority", all: "All priorities", options: ([1, 2, 3] as const).map((p) => ({ value: String(p), label: PRIORITY_LABELS[p] })) },
            { key: "status", label: "Status", all: "All statuses", options: INSTITUTION_STATUSES.map((s) => ({ value: s, label: STATUS_LABELS[s] })) },
          ]}
        />
        <UrlSearch placeholder="Search name or city…" className="lg:w-72" />
      </div>
      <p className="px-2 text-sm text-muted-foreground">
        <span className="font-mono text-foreground">{total.toLocaleString("en-US")}</span> {total === 1 ? "institution" : "institutions"}
        {filtered ? " match" : ""}
      </p>
      {rows.length === 0 ? (
        <EmptyState
          icon={GraduationCapIcon}
          title={filtered ? "Nothing matches" : "No institutions yet"}
          description={
            filtered
              ? "Try another filter or clear the search."
              : isWriter
                ? "Import US colleges from the College Scorecard, upload a CSV, or add one by hand."
                : "An admin can import or add institutions."
          }
        />
      ) : (
        <InstitutionsList rows={rows} isWriter={isWriter} />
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
  );
}

/** Countries and states present in the list, for the filter menus (paged: 1,000 rows per request). */
async function getPlaces(supabase: Awaited<ReturnType<typeof createClient>>) {
  const countries = new Set<string>();
  const states = new Map<string, { country: string; state: string }>();
  for (let from = 0; ; from += 1000) {
    const { data } = await supabase.from("outreach_institutions").select("country, state").order("id").range(from, from + 999);
    for (const r of data ?? []) {
      countries.add(r.country);
      if (r.state) states.set(`${r.country}|${r.state}`, { country: r.country, state: r.state });
    }
    if (!data || data.length < 1000) break;
  }
  return {
    countries: [...countries].sort((a, b) => countryName(a).localeCompare(countryName(b))),
    states: [...states.values()].sort((a, b) => a.state.localeCompare(b.state)),
  };
}
