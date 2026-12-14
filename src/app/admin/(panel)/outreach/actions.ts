"use server";

import { refresh } from "next/cache";
import { z } from "zod";

import { requireAdminWriter } from "@/lib/auth/admin";
import type { TablesInsert } from "@/lib/database.types";
import { normalizeName } from "@/lib/outreach/constants";
import { SCORECARD_ROWS, type ScorecardRow } from "@/lib/outreach/scorecard-data";
import { createClient } from "@/lib/supabase/server";
import { institutionSchema, MAX_CSV_ROWS, scorecardFilterSchema, type InstitutionInput, type InstitutionValues, type ScorecardFilters } from "@/lib/validation/outreach";

type Fail = { ok: false; error: string };
type Supabase = Awaited<ReturnType<typeof createClient>>;

const toRow = (v: InstitutionValues): TablesInsert<"outreach_institutions"> => ({
  name: v.name,
  type: v.type,
  country: v.country,
  state: v.state,
  city: v.city,
  website: v.website,
  student_org_url: v.studentOrgUrl,
  calendar_url: v.calendarUrl,
  spring_term_start: v.springTermStart,
  priority: v.priority,
  status: v.status,
  notes: v.notes,
});

const dupKey = (name: string, country: string, state: string | null) => `${country}|${(state ?? "").toLowerCase()}|${normalizeName(name)}`;

/** Every existing institution's duplicate key and Scorecard id (paged: PostgREST returns 1,000 rows at a time). */
async function existingKeys(supabase: Supabase) {
  const keys = new Set<string>();
  const scorecardIds = new Set<number>();
  for (let from = 0; ; from += 1000) {
    const { data, error } = await supabase
      .from("outreach_institutions")
      .select("name, country, state, scorecard_id")
      .order("id")
      .range(from, from + 999);
    if (error) throw new Error(error.message);
    for (const r of data) {
      keys.add(dupKey(r.name, r.country, r.state));
      if (r.scorecard_id != null) scorecardIds.add(r.scorecard_id);
    }
    if (data.length < 1000) break;
  }
  return { keys, scorecardIds };
}

async function insertInChunks(supabase: Supabase, rows: TablesInsert<"outreach_institutions">[]): Promise<string | null> {
  for (let i = 0; i < rows.length; i += 500) {
    const { error } = await supabase.from("outreach_institutions").insert(rows.slice(i, i + 500));
    if (error) return error.message;
  }
  return null;
}

export async function saveInstitution(input: InstitutionInput): Promise<{ ok: true } | Fail> {
  await requireAdminWriter();
  const parsed = institutionSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Check the details." };
  const v = parsed.data;
  const supabase = await createClient();

  if (!v.id) {
    const { keys } = await existingKeys(supabase);
    if (keys.has(dupKey(v.name, v.country, v.state))) return { ok: false, error: `${v.name} is already in the list.` };
  }
  const { error } = v.id
    ? await supabase.from("outreach_institutions").update(toRow(v)).eq("id", v.id)
    : await supabase.from("outreach_institutions").insert(toRow(v));
  if (error) return { ok: false, error: error.message };
  refresh();
  return { ok: true };
}

export async function deleteInstitution(id: string): Promise<{ ok: true } | Fail> {
  await requireAdminWriter();
  if (!z.uuid().safeParse(id).success) return { ok: false, error: "Invalid request." };
  const supabase = await createClient();
  const { error } = await supabase.from("outreach_institutions").delete().eq("id", id);
  if (error) return { ok: false, error: error.message };
  refresh();
  return { ok: true };
}

export type CsvImportResult =
  | { ok: true; added: number; duplicates: number; errors: { row: number; message: string }[] }
  | Fail;

/** Rows already mapped from CSV columns on the client; validated again here. Row numbers count the header as row 1. */
export async function importInstitutions(rows: InstitutionInput[]): Promise<CsvImportResult> {
  await requireAdminWriter();
  if (!Array.isArray(rows) || rows.length === 0) return { ok: false, error: "The file has no rows." };
  if (rows.length > MAX_CSV_ROWS) return { ok: false, error: `Import at most ${MAX_CSV_ROWS} rows at a time.` };

  const supabase = await createClient();
  const { keys } = await existingKeys(supabase);
  const errors: { row: number; message: string }[] = [];
  const toInsert: TablesInsert<"outreach_institutions">[] = [];
  let duplicates = 0;

  rows.forEach((raw, i) => {
    const parsed = institutionSchema.safeParse({ ...raw, id: undefined });
    if (!parsed.success) {
      errors.push({ row: i + 2, message: parsed.error.issues[0]?.message ?? "Invalid row" });
      return;
    }
    const key = dupKey(parsed.data.name, parsed.data.country, parsed.data.state);
    if (keys.has(key)) {
      duplicates++;
      return;
    }
    keys.add(key);
    toInsert.push(toRow(parsed.data));
  });

  const failed = await insertInChunks(supabase, toInsert);
  if (failed) return { ok: false, error: failed };
  if (toInsert.length) refresh();
  return { ok: true, added: toInsert.length, duplicates, errors: errors.slice(0, 50) };
}

// ---------- US College Scorecard ----------

const CONTROL_BY_CODE = { 1: "public", 2: "private_nonprofit", 3: "for_profit" } as const;

function matchScorecard(filters: z.output<typeof scorecardFilterSchema>): ScorecardRow[] {
  const states = new Set(filters.states);
  return SCORECARD_ROWS.filter(([, , , , state, , control, , type, size, hbcu]) => {
    if (states.size && !states.has(state)) return false;
    if (!filters.types.includes(type)) return false;
    if (!filters.controls.includes(CONTROL_BY_CODE[control])) return false;
    if (filters.hbcuOnly && !hbcu) return false;
    if (filters.minSize > 0 && (size ?? 0) < filters.minSize) return false;
    if (filters.maxSize != null && (size ?? 0) > filters.maxSize) return false;
    return true;
  }).sort((a, b) => (b[9] ?? 0) - (a[9] ?? 0));
}

export type ScorecardPreview =
  | { ok: true; matching: number; alreadyAdded: number; sample: { name: string; city: string; state: string; size: number | null }[] }
  | Fail;

export async function previewScorecard(filters: ScorecardFilters): Promise<ScorecardPreview> {
  await requireAdminWriter();
  const parsed = scorecardFilterSchema.safeParse(filters);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Check the filters." };
  const matches = matchScorecard(parsed.data);
  const supabase = await createClient();
  const { keys, scorecardIds } = await existingKeys(supabase);
  const fresh = matches.filter((r) => !scorecardIds.has(r[0]) && !keys.has(dupKey(r[1], "US", r[4])));
  return {
    ok: true,
    matching: matches.length,
    alreadyAdded: matches.length - fresh.length,
    sample: fresh.slice(0, 8).map((r) => ({ name: r[1], city: r[3], state: r[4], size: r[9] })),
  };
}

export async function importScorecard(filters: ScorecardFilters, priority: number): Promise<{ ok: true; added: number } | Fail> {
  await requireAdminWriter();
  const parsed = scorecardFilterSchema.safeParse(filters);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Check the filters." };
  const p = z.coerce.number().int().min(1).max(3).safeParse(priority);
  if (!p.success) return { ok: false, error: "Priority is 1, 2 or 3." };

  const supabase = await createClient();
  const { keys, scorecardIds } = await existingKeys(supabase);
  const rows: TablesInsert<"outreach_institutions">[] = [];
  for (const [unitid, name, , city, state, website, control, , type, size] of matchScorecard(parsed.data)) {
    const key = dupKey(name, "US", state);
    if (scorecardIds.has(unitid) || keys.has(key)) continue;
    keys.add(key);
    rows.push({
      name,
      type,
      country: "US",
      state,
      city: city || null,
      website,
      priority: p.data,
      scorecard_id: unitid,
      undergrad_size: size,
      control: CONTROL_BY_CODE[control],
    });
  }
  const failed = await insertInChunks(supabase, rows);
  if (failed) return { ok: false, error: failed };
  if (rows.length) refresh();
  return { ok: true, added: rows.length };
}
