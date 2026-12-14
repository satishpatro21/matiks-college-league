// Outreach messages: channels, limits and template rendering. Shared by server (draft generation) and client
// (editor counters, previews). Templates only ever insert facts already saved on the contact: never invented ones.

import type { Enums } from "@/lib/database.types";

import type { Audience, ContactType } from "./constants";

export type Channel = Enums<"outreach_channel">;
export type MessageKind = Enums<"outreach_message_kind">;
export type MessageStatus = Enums<"outreach_message_status">;
export type TemplateChannel = "email" | "dm" | "linkedin";
export type TemplateAudience = "student" | "formal" | "any";

export const KIND_LABELS: Record<MessageKind, string> = { initial: "First message", follow_up_1: "Follow-up 1 (day 3)", follow_up_2: "Follow-up 2 (day 7)" };
export const MESSAGE_STATUS_LABELS: Record<MessageStatus, string> = { draft: "Draft", approved: "Approved", sent: "Sent" };
export const CHANNEL_LABELS: Record<Channel, string> = {
  email: "Email",
  instagram: "Instagram DM",
  linkedin: "LinkedIn note",
  discord: "Discord",
  contact_form: "Contact form",
};
export const TEMPLATE_CHANNEL_LABELS: Record<TemplateChannel, string> = { email: "Email", dm: "Instagram / Discord DM", linkedin: "LinkedIn" };
export const AUDIENCE_TEMPLATE_LABELS: Record<TemplateAudience, string> = { student: "Students & clubs", formal: "Faculty, staff & organizations", any: "Everyone" };

/** Contacts reachable by a message (office phones are called, not messaged). */
export const channelForContact = (type: ContactType): Channel | null => (type === "office_phone" ? null : type);
export const templateChannel = (c: Channel): TemplateChannel => (c === "email" || c === "contact_form" ? "email" : c === "linkedin" ? "linkedin" : "dm");
export const templateAudience = (a: Audience): Exclude<TemplateAudience, "any"> => (a === "student_org" ? "student" : "formal");

/** Hard limits per channel: characters for notes and DMs, words for emails (footer not counted). */
export function limitFor(channel: Channel): { unit: "chars" | "words"; max: number } {
  if (channel === "linkedin") return { unit: "chars", max: 200 };
  if (channel === "instagram" || channel === "discord") return { unit: "chars", max: 450 };
  return { unit: "words", max: 150 };
}

export const countWords = (text: string) => (text.trim().match(/\S+/g) ?? []).length;

export function measure(channel: Channel, body: string) {
  const { unit, max } = limitFor(channel);
  const used = unit === "chars" ? body.length : countWords(body);
  return { unit, max, used, over: used > max };
}

export type OutreachSettings = {
  sender_name: string;
  company_name: string;
  contact_email: string;
  postal_address: string | null;
  league_name: string;
  league_start: string;
};

/** The CAN-SPAM footer added to every email (address + opt-out line). Not stored in the body. */
export function emailFooter(s: OutreachSettings) {
  return `--\n${s.company_name}${s.postal_address ? ` · ${s.postal_address}` : " · [postal address missing: add it in Settings]"} · ${s.contact_email}\nNot interested? Reply "stop" and I won't email again.`;
}

// ---------- Rendering ----------

/** Scorecard names → how people say them: "University of California-Berkeley" → "UC Berkeley". */
export function friendlyInstitution(name: string) {
  let n = name.replace(/\bA & M\b/g, "A&M").trim();
  const uc = n.match(/^University of California-(.+)$/);
  if (uc) return `UC ${uc[1]}`;
  const ut = n.match(/^(?:The )?University of Texas at (.+)$/);
  if (ut) return `UT ${ut[1]}`;
  n = n.replace(/\s+Campus Immersion$/i, "");
  n = n.replace(/-(Main Campus|Seattle Campus|College Station|Ann Arbor|New Brunswick|College Park)$/i, "");
  return n;
}

/** Club names without the campus tail for casual DMs: "Chess Club at UC San Diego" → "Chess Club". */
const shortOrg = (org: string) => org.replace(/\s+(at|@)\s+.+$/i, "").replace(/\s*\(.+\)\s*$/, "").trim() || org;

/** "Meets every Monday…" → ": meets every Monday…"; keeps acronyms / names capitalized; nothing → ".". */
function detailClause(detail: string | null) {
  const d = (detail ?? "").trim();
  if (!d) return ".";
  const lower = /^[A-Z][a-z]/.test(d) && !/^(I|UT|UC|UW|GT|MIT)\b/.test(d) ? d[0].toLowerCase() + d.slice(1) : d;
  return `: ${lower.endsWith(".") ? lower : `${lower}.`}`;
}

export type RenderContact = {
  full_name: string | null;
  role_title: string | null;
  org_name: string | null;
  detail: string | null;
  audience: Audience;
  institution: string;
};

export function renderTemplate(
  template: { subject: string | null; body: string },
  c: RenderContact,
  s: OutreachSettings,
  extra: { originalSubject?: string | null } = {},
) {
  const institution = friendlyInstitution(c.institution);
  const org = c.org_name?.trim() || institution;
  const first = c.full_name?.trim().split(/\s+/)[0] ?? "";
  const formal = c.audience !== "student_org";
  const greeting = first ? `${formal ? "Hello" : "Hi"} ${first}` : formal ? "Hello" : `Hi ${shortOrg(org)} team`;
  const start = new Date(`${s.league_start}T12:00:00Z`);
  const values: Record<string, string> = {
    greeting,
    first_name: first || "there",
    org,
    org_short: shortOrg(org),
    // "Chess Club at UT Austin" already says where; otherwise "Math Club at UC Berkeley".
    org_at_institution: /\s(at|@)\s/i.test(org) || org === institution ? org : `${org} at ${institution}`,
    role: c.role_title ?? "",
    institution,
    detail_clause: detailClause(c.detail),
    sender: s.sender_name,
    company: s.company_name,
    league_name: s.league_name,
    league_start: start.toLocaleDateString("en-US", { month: "long", day: "numeric", timeZone: "UTC" }),
    league_month: start.toLocaleDateString("en-US", { month: "long", timeZone: "UTC" }),
    original_subject: extra.originalSubject ?? "",
  };
  const fill = (text: string) => text.replace(/\{\{\s*(\w+)\s*\}\}/g, (_, key: string) => values[key] ?? "");
  return {
    subject: template.subject ? fill(template.subject).replace(/^Re:\s*$/, "").trim() || null : null,
    body: fill(template.body).replace(/\n{3,}/g, "\n\n").trim(),
    personalization: { institution, org, role: c.role_title, detail: c.detail, first_name: first || null },
  };
}

export const PLACEHOLDERS: { key: string; help: string }[] = [
  { key: "greeting", help: "Hi Sam / Hi Math Club team / Hello" },
  { key: "first_name", help: "Contact's first name, or \"there\"" },
  { key: "org", help: "Club or department name" },
  { key: "org_short", help: "Club name without the campus" },
  { key: "org_at_institution", help: "\"Math Club at UC Berkeley\" (no repeat if the club name has it)" },
  { key: "institution", help: "College name (UC Berkeley, Texas A&M University…)" },
  { key: "detail_clause", help: "\": <the detail from their page>.\" or just \".\"" },
  { key: "sender", help: "Sender name (Settings)" },
  { key: "company", help: "Company name (Settings)" },
  { key: "league_name", help: "League name (Settings)" },
  { key: "league_start", help: "League start, e.g. February 1" },
  { key: "league_month", help: "League month, e.g. February" },
  { key: "original_subject", help: "Follow-ups: subject of the first email" },
];
