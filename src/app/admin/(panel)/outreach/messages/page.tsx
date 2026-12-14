import { ChevronLeftIcon, ChevronRightIcon, MailIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { FollowUpsDue, type DueRow } from "@/components/admin/outreach/follow-ups-due";
import { GenerateDraftsButton } from "@/components/admin/outreach/generate-drafts-button";
import { MessagesList, type MessageRow } from "@/components/admin/outreach/messages-list";
import { OutreachFilters } from "@/components/admin/outreach/outreach-filters";
import { OutreachTabs } from "@/components/admin/outreach/outreach-tabs";
import { UrlSearch } from "@/components/admin/url-search";
import { Glass } from "@/components/glass";
import { EmptyState } from "@/components/league/empty-state";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { requireAdmin } from "@/lib/auth/admin";
import { Constants } from "@/lib/database.types";
import { countToReview } from "@/lib/outreach/data";
import { CHANNEL_LABELS, KIND_LABELS, MESSAGE_STATUS_LABELS, type Channel, type MessageKind, type MessageStatus } from "@/lib/outreach/messages";
import { getOutreachSettings } from "@/lib/outreach/settings";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Outreach messages" };

const PAGE_SIZE = 50;
const one = (v: string | string[] | undefined) => (typeof v === "string" ? v.trim() : "");
const pick = <T extends string>(v: string, list: readonly T[]) => ((list as readonly string[]).includes(v) ? (v as T) : null);
const todayET = () => new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York" }).format(new Date());

export default function MessagesPage({ searchParams }: PageProps<"/admin/outreach/messages">) {
  return (
    <div className="fade-in space-y-5">
      <div>
        <p className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">Outreach · Founding Captains</p>
        <h1 className="text-5xl sm:text-6xl">Messages</h1>
      </div>
      <Suspense fallback={<Skeleton className="h-[28rem] w-full rounded-3xl" />}>
        <Messages searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Messages({ searchParams }: Pick<PageProps<"/admin/outreach/messages">, "searchParams">) {
  const [{ isWriter }, params] = await Promise.all([requireAdmin(), searchParams]);
  const supabase = await createClient();

  const status = pick<MessageStatus>(one(params.status), Constants.public.Enums.outreach_message_status);
  const channel = pick<Channel>(one(params.channel), Constants.public.Enums.outreach_channel);
  const kind = pick<MessageKind>(one(params.kind), Constants.public.Enums.outreach_message_kind);
  const q = one(params.q).replace(/[,()%*\\]/g, " ").trim().slice(0, 100);
  const page = Math.max(1, Math.floor(Number(one(params.page)) || 1));

  let query = supabase
    .from("outreach_messages")
    .select(
      "id, contact_id, kind, channel, subject, body, status, sent_at, follow_up_1_due, follow_up_2_due, replied_at, reply_notes, outreach_contacts!inner(full_name, role_title, org_name, contact_type, contact_value, status, outreach_institutions(name))",
      { count: "exact" },
    );
  if (status) query = query.eq("status", status);
  if (channel) query = query.eq("channel", channel);
  if (kind) query = query.eq("kind", kind);
  if (q) query = query.or(`subject.ilike.%${q}%,body.ilike.%${q}%`);

  const from = (page - 1) * PAGE_SIZE;
  const today = todayET();
  const [{ data, count, error }, toReview, settings, { count: ready }, due] = await Promise.all([
    query.order("status").order("created_at", { ascending: false }).range(from, from + PAGE_SIZE - 1),
    countToReview(supabase),
    getOutreachSettings(supabase),
    supabase.from("outreach_contacts").select("id", { count: "exact", head: true }).eq("status", "new").neq("contact_type", "office_phone"),
    getDue(supabase, today),
  ]);
  if (error) throw new Error(error.message);

  const rows: MessageRow[] = (data ?? []).map(({ outreach_contacts: c, ...m }) => ({
    ...m,
    contact: {
      name: c.full_name || c.org_name || c.contact_value,
      org: c.org_name,
      role: c.role_title,
      type: c.contact_type,
      value: c.contact_value,
      status: c.status,
      institution: c.outreach_institutions?.name ?? "",
    },
  }));
  const total = count ?? 0;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const filtered = !!(status || channel || kind || q);
  const pageHref = (n: number) => {
    const next = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) if (typeof v === "string" && v && k !== "page") next.set(k, v);
    if (n > 1) next.set("page", String(n));
    return `/admin/outreach/messages${next.size ? `?${next}` : ""}`;
  };

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <OutreachTabs active="messages" toReview={toReview} />
        {isWriter && <GenerateDraftsButton ready={ready ?? 0} />}
      </div>
      {!settings.postal_address && (
        <p className="rounded-2xl bg-status-pending/40 px-4 py-3 text-sm">
          Add the company&apos;s postal address in{" "}
          <Link href="/admin/outreach/settings" className="font-semibold underline underline-offset-2">
            Settings
          </Link>{" "}
          before sending emails. US law requires it in every outreach email.
        </p>
      )}
      {due.length > 0 && <FollowUpsDue rows={due} isWriter={isWriter} />}
      <Glass className="space-y-3 p-2 sm:p-3">
        <div className="flex flex-col gap-3 p-1 lg:flex-row lg:items-center lg:justify-between">
          <OutreachFilters
            menus={[
              {
                key: "status",
                label: "Status",
                all: "All statuses",
                options: Constants.public.Enums.outreach_message_status.map((s) => ({ value: s, label: MESSAGE_STATUS_LABELS[s] })),
              },
              {
                key: "channel",
                label: "Channel",
                all: "All channels",
                options: Constants.public.Enums.outreach_channel.map((c) => ({ value: c, label: CHANNEL_LABELS[c] })),
              },
              { key: "kind", label: "Step", all: "All steps", options: Constants.public.Enums.outreach_message_kind.map((k) => ({ value: k, label: KIND_LABELS[k] })) },
            ]}
          />
          <UrlSearch placeholder="Search subject or text…" className="lg:w-72" />
        </div>
        <p className="px-2 text-sm text-muted-foreground">
          <span className="font-mono text-foreground">{total}</span> {total === 1 ? "message" : "messages"}
          {filtered ? " match" : ""}
        </p>
        {rows.length === 0 ? (
          <EmptyState
            icon={MailIcon}
            title={filtered ? "Nothing here" : "No messages yet"}
            description={
              filtered
                ? "Try another filter or clear the search."
                : (ready ?? 0) > 0
                  ? `${ready} approved contacts are ready. Use Generate drafts to write their first messages from your templates.`
                  : "Approve contacts first, then generate their drafts here."
            }
          />
        ) : (
          <MessagesList rows={rows} isWriter={isWriter} settings={settings} />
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

/** First messages sent, no reply, follow-up date reached and that follow-up not drafted yet. */
async function getDue(supabase: Awaited<ReturnType<typeof createClient>>, today: string): Promise<DueRow[]> {
  const { data } = await supabase
    .from("outreach_messages")
    .select("contact_id, channel, sent_at, follow_up_1_due, follow_up_2_due, outreach_contacts!inner(full_name, org_name, contact_value, status, outreach_institutions(name))")
    .eq("kind", "initial")
    .eq("status", "sent")
    .is("replied_at", null)
    .lte("follow_up_1_due", today)
    .limit(500);
  if (!data?.length) return [];
  const { data: follow } = await supabase
    .from("outreach_messages")
    .select("contact_id, kind")
    .in("contact_id", data.map((d) => d.contact_id))
    .neq("kind", "initial");
  const done = new Set((follow ?? []).map((f) => `${f.contact_id}|${f.kind}`));
  const rows: DueRow[] = [];
  for (const d of data) {
    if (d.outreach_contacts.status === "do_not_contact") continue;
    const step = !done.has(`${d.contact_id}|follow_up_1`)
      ? "follow_up_1"
      : d.follow_up_2_due && d.follow_up_2_due <= today && !done.has(`${d.contact_id}|follow_up_2`)
        ? "follow_up_2"
        : null;
    if (!step) continue;
    rows.push({
      contactId: d.contact_id,
      step,
      channel: d.channel,
      name: d.outreach_contacts.full_name || d.outreach_contacts.org_name || d.outreach_contacts.contact_value,
      institution: d.outreach_contacts.outreach_institutions?.name ?? "",
      due: step === "follow_up_1" ? d.follow_up_1_due! : d.follow_up_2_due!,
    });
  }
  return rows;
}
