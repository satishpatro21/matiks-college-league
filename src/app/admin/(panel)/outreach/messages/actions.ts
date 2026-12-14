"use server";

import { refresh } from "next/cache";
import { z } from "zod";

import { requireAdminWriter } from "@/lib/auth/admin";
import type { TablesInsert } from "@/lib/database.types";
import { channelForContact, measure, renderTemplate, templateAudience, templateChannel, type MessageKind } from "@/lib/outreach/messages";
import { getOutreachSettings } from "@/lib/outreach/settings";
import { createClient } from "@/lib/supabase/server";

type Fail = { ok: false; error: string };
type Ok = { ok: true };

const friendly = (m: string) =>
  /do-not-contact/.test(m)
    ? "That contact is on the do-not-contact list."
    : /Approve the contact/.test(m)
      ? "Approve the contact first."
      : /one_per_step/.test(m)
        ? "That contact already has this message."
        : m;

/**
 * First-message drafts for every approved contact that doesn't have one yet (office phones excluded), from the
 * Settings templates. Optionally only one institution. Drafts over the channel limit are still created and flagged.
 */
export async function generateDrafts(institutionId?: string | null): Promise<{ ok: true; created: number; overLimit: number; skipped: number } | Fail> {
  await requireAdminWriter();
  if (institutionId && !z.uuid().safeParse(institutionId).success) return { ok: false, error: "Invalid request." };
  const supabase = await createClient();
  const settings = await getOutreachSettings(supabase);

  const [{ data: templates, error: tErr }, { data: existing, error: eErr }] = await Promise.all([
    supabase.from("outreach_templates").select("kind, channel, audience, subject, body").eq("kind", "initial"),
    supabase.from("outreach_messages").select("contact_id").eq("kind", "initial"),
  ]);
  if (tErr || eErr) return { ok: false, error: (tErr ?? eErr)!.message };
  const has = new Set((existing ?? []).map((m) => m.contact_id));

  let query = supabase
    .from("outreach_contacts")
    .select("id, full_name, role_title, org_name, detail, audience, contact_type, outreach_institutions(name)")
    .eq("status", "new")
    .limit(1000);
  if (institutionId) query = query.eq("institution_id", institutionId);
  const { data: contacts, error: cErr } = await query;
  if (cErr) return { ok: false, error: cErr.message };

  const rows: TablesInsert<"outreach_messages">[] = [];
  let overLimit = 0;
  let skipped = 0;
  for (const c of contacts ?? []) {
    const channel = channelForContact(c.contact_type);
    if (!channel || has.has(c.id)) {
      skipped++;
      continue;
    }
    const t = templates?.find((x) => x.channel === templateChannel(channel) && x.audience === templateAudience(c.audience));
    if (!t) {
      skipped++;
      continue;
    }
    const r = renderTemplate(t, { ...c, institution: c.outreach_institutions?.name ?? "" }, settings);
    if (measure(channel, r.body).over) overLimit++;
    rows.push({
      contact_id: c.id,
      kind: "initial",
      channel,
      subject: channel === "email" || channel === "contact_form" ? r.subject : null,
      body: r.body,
      personalization: r.personalization,
    });
  }
  for (let i = 0; i < rows.length; i += 200) {
    const { error } = await supabase.from("outreach_messages").insert(rows.slice(i, i + 200));
    if (error) return { ok: false, error: friendly(error.message) };
  }
  if (rows.length) refresh();
  return { ok: true, created: rows.length, overLimit, skipped };
}

/** A follow-up draft (day 3 or day 7) in the same thread, from the follow-up templates. */
export async function draftFollowUp(contactId: string, kind: Exclude<MessageKind, "initial">): Promise<Ok | Fail> {
  await requireAdminWriter();
  if (!z.uuid().safeParse(contactId).success || !["follow_up_1", "follow_up_2"].includes(kind)) return { ok: false, error: "Invalid request." };
  const supabase = await createClient();
  const settings = await getOutreachSettings(supabase);
  const [{ data: first }, { data: c }] = await Promise.all([
    supabase.from("outreach_messages").select("channel, subject, status, replied_at").eq("contact_id", contactId).eq("kind", "initial").maybeSingle(),
    supabase.from("outreach_contacts").select("full_name, role_title, org_name, detail, audience, outreach_institutions(name)").eq("id", contactId).maybeSingle(),
  ]);
  if (!first || !c) return { ok: false, error: "Send the first message before a follow-up." };
  if (first.status !== "sent") return { ok: false, error: "Send the first message before a follow-up." };
  if (first.replied_at) return { ok: false, error: "They replied: no follow-ups needed." };
  const { data: t } = await supabase
    .from("outreach_templates")
    .select("subject, body")
    .eq("kind", kind)
    .eq("channel", templateChannel(first.channel))
    .eq("audience", "any")
    .maybeSingle();
  if (!t) return { ok: false, error: "Follow-up template is missing." };
  const r = renderTemplate(t, { ...c, institution: c.outreach_institutions?.name ?? "" }, settings, { originalSubject: first.subject });
  const { error } = await supabase.from("outreach_messages").insert({
    contact_id: contactId,
    kind,
    channel: first.channel,
    subject: first.channel === "email" || first.channel === "contact_form" ? r.subject : null,
    body: r.body,
    personalization: r.personalization,
  });
  if (error) return { ok: false, error: friendly(error.message) };
  refresh();
  return { ok: true };
}

const editSchema = z.object({
  id: z.uuid(),
  subject: z
    .string()
    .trim()
    .max(200)
    .nullish()
    .transform((v) => v || null),
  body: z.string().trim().min(10, "Write a message").max(5000),
});

export async function saveMessage(input: z.input<typeof editSchema>): Promise<Ok | Fail> {
  await requireAdminWriter();
  const parsed = editSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Check the message." };
  const supabase = await createClient();
  // Editing sends an approved message back to draft so it's approved again as written.
  const { error, count } = await supabase
    .from("outreach_messages")
    .update({ subject: parsed.data.subject, body: parsed.data.body, status: "draft" }, { count: "exact" })
    .eq("id", parsed.data.id)
    .neq("status", "sent");
  if (error) return { ok: false, error: friendly(error.message) };
  if (!count) return { ok: false, error: "Sent messages can't be edited." };
  refresh();
  return { ok: true };
}

/** Approve drafts (only ones within the channel limit, emails need a subject) or send approved ones back to draft. */
export async function setMessagesStatus(messageIds: string[], status: "approved" | "draft"): Promise<{ ok: true; count: number; blocked: number } | Fail> {
  await requireAdminWriter();
  const ids = z.array(z.uuid()).min(1).max(500).safeParse(messageIds);
  if (!ids.success || !["approved", "draft"].includes(status)) return { ok: false, error: "Invalid request." };
  const supabase = await createClient();
  const { data: msgs, error } = await supabase.from("outreach_messages").select("id, channel, subject, body, status").in("id", ids.data);
  if (error) return { ok: false, error: error.message };
  const from = status === "approved" ? "draft" : "approved";
  const ok = (msgs ?? []).filter(
    (m) => m.status === from && (status === "draft" || (!measure(m.channel, m.body).over && (m.channel !== "email" || !!m.subject))),
  );
  if (ok.length) {
    const { error: upErr } = await supabase.from("outreach_messages").update({ status }).in("id", ok.map((m) => m.id));
    if (upErr) return { ok: false, error: friendly(upErr.message) };
    refresh();
  }
  return { ok: true, count: ok.length, blocked: (msgs ?? []).filter((m) => m.status === from).length - ok.length };
}

/** Sent by hand (copied into Instagram / LinkedIn / Discord / a form, or your own mail app). */
export async function markSent(messageId: string): Promise<Ok | Fail> {
  await requireAdminWriter();
  if (!z.uuid().safeParse(messageId).success) return { ok: false, error: "Invalid request." };
  const supabase = await createClient();
  const { error, count } = await supabase
    .from("outreach_messages")
    .update({ status: "sent" }, { count: "exact" })
    .eq("id", messageId)
    .eq("status", "approved");
  if (error) return { ok: false, error: friendly(error.message) };
  if (!count) return { ok: false, error: "Approve the message first." };
  refresh();
  return { ok: true };
}

const replySchema = z.object({
  messageId: z.uuid(),
  notes: z
    .string()
    .trim()
    .max(2000)
    .nullish()
    .transform((v) => v || null),
  optOut: z.boolean().default(false),
});

/** A reply stops the follow-ups. "Stop" / not interested also puts them on the do-not-contact list at once. */
export async function recordReply(input: z.input<typeof replySchema>): Promise<Ok | Fail> {
  await requireAdminWriter();
  const parsed = replySchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Invalid request." };
  const supabase = await createClient();
  const { data: msg, error } = await supabase
    .from("outreach_messages")
    .update({ replied_at: new Date().toISOString(), reply_notes: parsed.data.notes })
    .eq("id", parsed.data.messageId)
    .select("contact_id, outreach_contacts(contact_value)")
    .single();
  if (error) return { ok: false, error: friendly(error.message) };
  // Drop follow-up drafts that were never sent.
  await supabase.from("outreach_messages").delete().eq("contact_id", msg.contact_id).neq("kind", "initial").neq("status", "sent");
  if (parsed.data.optOut && msg.outreach_contacts) {
    const { error: sErr } = await supabase
      .from("suppression_list")
      .insert({ value: msg.outreach_contacts.contact_value, reason: "opted_out", note: parsed.data.notes });
    if (sErr && sErr.code !== "23505") return { ok: false, error: sErr.message };
  }
  refresh();
  return { ok: true };
}

export async function deleteMessage(messageId: string): Promise<Ok | Fail> {
  await requireAdminWriter();
  if (!z.uuid().safeParse(messageId).success) return { ok: false, error: "Invalid request." };
  const supabase = await createClient();
  const { error, count } = await supabase.from("outreach_messages").delete({ count: "exact" }).eq("id", messageId).neq("status", "sent");
  if (error) return { ok: false, error: error.message };
  if (!count) return { ok: false, error: "Sent messages stay in the record." };
  refresh();
  return { ok: true };
}
