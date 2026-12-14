"use server";

import { refresh } from "next/cache";
import { z } from "zod";

import { requireAdminWriter } from "@/lib/auth/admin";
import { Constants, type TablesInsert } from "@/lib/database.types";
import { CONTACT_TARGET, normalizeContactValue, normalizeCountry, normalizeName, SETTABLE_CONTACT_STATUSES, SUPPRESSION_REASONS, type ContactStatus } from "@/lib/outreach/constants";
import { makeMxChecker } from "@/lib/outreach/mx";
import { createClient } from "@/lib/supabase/server";
import { contactSchema, MAX_CONTACT_ROWS, type ContactCsvRow, type ContactInput, type ContactValues } from "@/lib/validation/outreach";

type Fail = { ok: false; error: string };
type Ok = { ok: true };
type Supabase = Awaited<ReturnType<typeof createClient>>;

const ids = z.array(z.uuid()).min(1).max(500);

const friendly = (message: string) =>
  /do-not-contact/.test(message)
    ? "That contact is on the do-not-contact list."
    : /at most 20/.test(message)
      ? `That institution already has ${CONTACT_TARGET} contacts.`
      : /never students/.test(message)
        ? "Schools: staff and faculty contacts only, never students."
        : /outreach_contacts_unique_value/.test(message)
          ? "That contact is already saved for this institution."
          : message;

const toRow = (v: ContactValues, mxOk: boolean | null): TablesInsert<"outreach_contacts"> => ({
  institution_id: v.institutionId,
  full_name: v.fullName,
  role_title: v.roleTitle,
  org_name: v.orgName,
  contact_type: v.contactType,
  contact_value: v.contactValue,
  source_url: v.sourceUrl,
  detail: v.detail,
  confidence: mxOk === false ? "low" : v.confidence,
  audience: v.audience,
  notes: v.notes,
  mx_ok: v.contactType === "email" ? mxOk : null,
});

async function suppressedSet(supabase: Supabase) {
  const set = new Set<string>();
  for (let from = 0; ; from += 1000) {
    const { data, error } = await supabase.from("suppression_list").select("normalized").order("id").range(from, from + 999);
    if (error) throw new Error(error.message);
    for (const r of data) if (r.normalized) set.add(r.normalized);
    if (data.length < 1000) break;
  }
  return set;
}

export async function saveContact(input: ContactInput): Promise<Ok | Fail> {
  await requireAdminWriter();
  const parsed = contactSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Check the details." };
  const v = parsed.data;
  const mx = v.contactType === "email" ? await makeMxChecker()(v.contactValue) : null;
  const supabase = await createClient();
  const row = toRow(v, mx);
  const { error } = v.id
    ? await supabase.from("outreach_contacts").update({ ...row, institution_id: undefined }).eq("id", v.id)
    : await supabase.from("outreach_contacts").insert(row);
  if (error) return { ok: false, error: friendly(error.message) };
  refresh();
  return { ok: true };
}

/** Approve (→ New, counts toward the 20) or reject (deleted) contacts waiting for review. */
export async function reviewContacts(contactIds: string[], decision: "approve" | "reject"): Promise<{ ok: true; count: number } | Fail> {
  await requireAdminWriter();
  const parsed = ids.safeParse(contactIds);
  if (!parsed.success || !["approve", "reject"].includes(decision)) return { ok: false, error: "Invalid request." };
  const supabase = await createClient();
  const query =
    decision === "approve"
      ? supabase.from("outreach_contacts").update({ status: "new" }).in("id", parsed.data).eq("status", "pending_review").select("id")
      : supabase.from("outreach_contacts").delete().in("id", parsed.data).eq("status", "pending_review").select("id");
  const { data, error } = await query;
  if (error) return { ok: false, error: friendly(error.message) };
  refresh();
  return { ok: true, count: data.length };
}

export async function setContactStatus(id: string, status: ContactStatus): Promise<Ok | Fail> {
  await requireAdminWriter();
  if (!z.uuid().safeParse(id).success || !SETTABLE_CONTACT_STATUSES.includes(status)) return { ok: false, error: "Invalid request." };
  const supabase = await createClient();
  const { error } = await supabase.from("outreach_contacts").update({ status }).eq("id", id).neq("status", "do_not_contact");
  if (error) return { ok: false, error: friendly(error.message) };
  refresh();
  return { ok: true };
}

/**
 * Do not contact: the value goes on the suppression list (the database then marks every contact with it), and
 * with `remove`, the contact is deleted too (someone asked to be removed). Either way it can never be re-added.
 */
export async function suppressContact(id: string, remove: boolean): Promise<Ok | Fail> {
  await requireAdminWriter();
  if (!z.uuid().safeParse(id).success) return { ok: false, error: "Invalid request." };
  const supabase = await createClient();
  const { data: contact, error: readError } = await supabase.from("outreach_contacts").select("contact_value").eq("id", id).single();
  if (readError) return { ok: false, error: readError.message };
  const { error } = await supabase
    .from("suppression_list")
    .insert({ value: contact.contact_value, reason: remove ? "removal_request" : "opted_out" });
  if (error && error.code !== "23505") return { ok: false, error: error.message };
  if (remove) {
    const { error: delError } = await supabase.from("outreach_contacts").delete().eq("id", id);
    if (delError) return { ok: false, error: delError.message };
  } else if (error) {
    // Already suppressed earlier: just make sure this row says so.
    await supabase.from("outreach_contacts").update({ status: "do_not_contact" }).eq("id", id);
  }
  refresh();
  return { ok: true };
}

export type ContactImportResult =
  | {
      ok: true;
      added: number;
      institutionsCreated: number;
      skipped: { duplicates: number; suppressed: number; full: number };
      noMailServer: number;
      errors: { row: number; message: string }[];
    }
  | Fail;

/**
 * CSV rows (mapped on the client) → contacts waiting for review. Institutions are matched by name (and state when
 * given); missing ones are created when `createMissing`. Suppressed values, duplicates and anything past 20 per
 * institution are skipped; emails get an MX check (no mail server → low confidence).
 */
export async function importContacts(rows: ContactCsvRow[], createMissing: boolean): Promise<ContactImportResult> {
  await requireAdminWriter();
  if (!Array.isArray(rows) || rows.length === 0) return { ok: false, error: "The file has no rows." };
  if (rows.length > MAX_CONTACT_ROWS) return { ok: false, error: `Import at most ${MAX_CONTACT_ROWS} rows at a time.` };
  const supabase = await createClient();

  // Institutions by normalized name (and name+state).
  const byName = new Map<string, string[]>();
  const byNameState = new Map<string, string>();
  for (let from = 0; ; from += 1000) {
    const { data, error } = await supabase.from("outreach_institutions").select("id, name, state").order("id").range(from, from + 999);
    if (error) return { ok: false, error: error.message };
    for (const r of data) {
      const n = normalizeName(r.name);
      byName.set(n, [...(byName.get(n) ?? []), r.id]);
      if (r.state) byNameState.set(`${n}|${r.state.toLowerCase()}`, r.id);
    }
    if (data.length < 1000) break;
  }

  const errors: { row: number; message: string }[] = [];
  let institutionsCreated = 0;
  async function institutionFor(r: ContactCsvRow, rowNo: number): Promise<string | null> {
    const name = (r.institution ?? "").trim();
    if (name.length < 2) {
      errors.push({ row: rowNo, message: "Institution name is missing" });
      return null;
    }
    const n = normalizeName(name);
    const state = (r.state ?? "").trim();
    if (state && byNameState.has(`${n}|${state.toLowerCase()}`)) return byNameState.get(`${n}|${state.toLowerCase()}`)!;
    const matches = byName.get(n) ?? [];
    if (matches.length === 1) return matches[0];
    if (matches.length > 1) {
      errors.push({ row: rowNo, message: `More than one "${name}" in the list: add a state column` });
      return null;
    }
    if (!createMissing) {
      errors.push({ row: rowNo, message: `"${name}" isn't in the institutions list` });
      return null;
    }
    const type = (Constants.public.Enums.outreach_institution_type as readonly string[]).includes((r.institutionType ?? "").toLowerCase())
      ? ((r.institutionType ?? "").toLowerCase() as TablesInsert<"outreach_institutions">["type"])
      : "university";
    const { data, error } = await supabase
      .from("outreach_institutions")
      .insert({ name, state: state || null, type, country: normalizeCountry(r.country) ?? "US", status: "researching" })
      .select("id")
      .single();
    if (error) {
      errors.push({ row: rowNo, message: `Couldn't add "${name}": ${error.message}` });
      return null;
    }
    institutionsCreated++;
    byName.set(n, [data.id]);
    if (state) byNameState.set(`${n}|${state.toLowerCase()}`, data.id);
    return data.id;
  }

  // Validate rows and resolve institutions (sequentially: a new institution is reused by the next rows).
  const valid: { row: number; v: ContactValues }[] = [];
  for (const [i, r] of rows.entries()) {
    const rowNo = i + 2;
    const institutionId = await institutionFor(r, rowNo);
    if (!institutionId) continue;
    const parsed = contactSchema.safeParse({ ...r, institutionId, id: undefined });
    if (!parsed.success) errors.push({ row: rowNo, message: parsed.error.issues[0]?.message ?? "Invalid row" });
    else valid.push({ row: rowNo, v: parsed.data });
  }

  // Existing contacts per institution (for duplicates and the cap) + the suppression list.
  const institutionIds = [...new Set(valid.map((x) => x.v.institutionId))];
  const existing = new Map<string, Set<string>>();
  const counts = new Map<string, number>();
  for (let i = 0; i < institutionIds.length; i += 200) {
    const { data, error } = await supabase
      .from("outreach_contacts")
      .select("institution_id, contact_type, normalized")
      .in("institution_id", institutionIds.slice(i, i + 200));
    if (error) return { ok: false, error: error.message };
    for (const c of data) {
      const set = existing.get(c.institution_id) ?? new Set<string>();
      set.add(`${c.contact_type}|${c.normalized}`);
      existing.set(c.institution_id, set);
      counts.set(c.institution_id, (counts.get(c.institution_id) ?? 0) + 1);
    }
  }
  const suppressed = await suppressedSet(supabase);

  const skipped = { duplicates: 0, suppressed: 0, full: 0 };
  const keep: ContactValues[] = [];
  for (const { v } of valid) {
    const norm = normalizeContactValue(v.contactValue);
    if (suppressed.has(norm)) {
      skipped.suppressed++;
      continue;
    }
    const set = existing.get(v.institutionId) ?? new Set<string>();
    if (set.has(`${v.contactType}|${norm}`)) {
      skipped.duplicates++;
      continue;
    }
    if ((counts.get(v.institutionId) ?? 0) >= CONTACT_TARGET) {
      skipped.full++;
      continue;
    }
    set.add(`${v.contactType}|${norm}`);
    existing.set(v.institutionId, set);
    counts.set(v.institutionId, (counts.get(v.institutionId) ?? 0) + 1);
    keep.push(v);
  }

  // MX checks, 8 at a time.
  const mx = makeMxChecker();
  const mxResults: (boolean | null)[] = new Array(keep.length).fill(null);
  for (let i = 0; i < keep.length; i += 8) {
    await Promise.all(
      keep.slice(i, i + 8).map(async (v, j) => {
        if (v.contactType === "email") mxResults[i + j] = await mx(v.contactValue);
      }),
    );
  }
  const inserts = keep.map((v, i) => toRow(v, mxResults[i]));

  let added = 0;
  for (let i = 0; i < inserts.length; i += 200) {
    const chunk = inserts.slice(i, i + 200);
    const { error } = await supabase.from("outreach_contacts").insert(chunk);
    if (!error) {
      added += chunk.length;
      continue;
    }
    // One bad row fails the batch: retry this chunk row by row to keep the good ones.
    for (const row of chunk) {
      const { error: rowError } = await supabase.from("outreach_contacts").insert(row);
      if (rowError) errors.push({ row: 0, message: `${row.contact_value}: ${friendly(rowError.message)}` });
      else added++;
    }
  }

  if (added || institutionsCreated) refresh();
  return {
    ok: true,
    added,
    institutionsCreated,
    skipped,
    noMailServer: mxResults.filter((m) => m === false).length,
    errors: errors.slice(0, 100),
  };
}

// ---------- Suppression list ----------

const suppressionSchema = z.object({
  value: z.string().trim().min(3, "Enter an email or handle").max(500),
  reason: z.enum(SUPPRESSION_REASONS).default("opted_out"),
  note: z
    .string()
    .trim()
    .max(500)
    .nullish()
    .transform((v) => v || null),
});

export async function addSuppression(input: z.input<typeof suppressionSchema>): Promise<Ok | Fail> {
  await requireAdminWriter();
  const parsed = suppressionSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Check the details." };
  const supabase = await createClient();
  const { error } = await supabase.from("suppression_list").insert(parsed.data);
  if (error) return { ok: false, error: error.code === "23505" ? "Already on the list." : error.message };
  refresh();
  return { ok: true };
}

export async function removeSuppression(id: string): Promise<Ok | Fail> {
  await requireAdminWriter();
  if (!z.uuid().safeParse(id).success) return { ok: false, error: "Invalid request." };
  const supabase = await createClient();
  const { error } = await supabase.from("suppression_list").delete().eq("id", id);
  if (error) return { ok: false, error: error.message };
  refresh();
  return { ok: true };
}
