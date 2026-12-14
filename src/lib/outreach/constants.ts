// Outreach (admin only): labels and limits shared by server and client.

import type { Enums } from "@/lib/database.types";

export type InstitutionType = Enums<"outreach_institution_type">;
export type InstitutionStatus = Enums<"outreach_institution_status">;
export type InstitutionControl = Enums<"outreach_control">;

/** Contacts we aim to find per institution (Phase 2 fills these in). */
export const CONTACT_TARGET = 20;

export const INSTITUTION_TYPES: readonly InstitutionType[] = ["university", "college", "school", "organization"];
export const TYPE_LABELS: Record<InstitutionType, string> = {
  university: "University",
  college: "College",
  school: "School",
  organization: "Organization",
};

export const INSTITUTION_STATUSES: readonly InstitutionStatus[] = ["not_started", "researching", "contacting", "captain_signed", "closed"];
export const STATUS_LABELS: Record<InstitutionStatus, string> = {
  not_started: "Not started",
  researching: "Researching",
  contacting: "Contacting",
  captain_signed: "Captain signed",
  closed: "Closed",
};

export const CONTROL_LABELS: Record<InstitutionControl, string> = {
  public: "Public",
  private_nonprofit: "Private nonprofit",
  for_profit: "For-profit",
};

export const PRIORITY_LABELS: Record<1 | 2 | 3, string> = { 1: "P1 · High", 2: "P2 · Medium", 3: "P3 · Low" };

/** US states + DC + territories in the Scorecard file (postal codes). */
export const US_STATES: Record<string, string> = {
  AL: "Alabama", AK: "Alaska", AZ: "Arizona", AR: "Arkansas", CA: "California", CO: "Colorado", CT: "Connecticut",
  DE: "Delaware", DC: "District of Columbia", FL: "Florida", GA: "Georgia", HI: "Hawaii", ID: "Idaho", IL: "Illinois",
  IN: "Indiana", IA: "Iowa", KS: "Kansas", KY: "Kentucky", LA: "Louisiana", ME: "Maine", MD: "Maryland",
  MA: "Massachusetts", MI: "Michigan", MN: "Minnesota", MS: "Mississippi", MO: "Missouri", MT: "Montana",
  NE: "Nebraska", NV: "Nevada", NH: "New Hampshire", NJ: "New Jersey", NM: "New Mexico", NY: "New York",
  NC: "North Carolina", ND: "North Dakota", OH: "Ohio", OK: "Oklahoma", OR: "Oregon", PA: "Pennsylvania",
  RI: "Rhode Island", SC: "South Carolina", SD: "South Dakota", TN: "Tennessee", TX: "Texas", UT: "Utah",
  VT: "Vermont", VA: "Virginia", WA: "Washington", WV: "West Virginia", WI: "Wisconsin", WY: "Wyoming",
  PR: "Puerto Rico", GU: "Guam", VI: "U.S. Virgin Islands", AS: "American Samoa", MP: "Northern Mariana Islands",
  FM: "Micronesia", MH: "Marshall Islands", PW: "Palau",
};

/** Country names people type in a CSV → ISO 3166-1 alpha-2. Anything else must already be two letters. */
const COUNTRY_ALIASES: Record<string, string> = {
  us: "US", usa: "US", "united states": "US", "united states of america": "US", america: "US",
  in: "IN", india: "IN", uk: "GB", "united kingdom": "GB", gb: "GB", england: "GB", canada: "CA", ca: "CA",
  australia: "AU", au: "AU", singapore: "SG", sg: "SG", uae: "AE", "united arab emirates": "AE", ae: "AE",
  germany: "DE", de: "DE", nepal: "NP", bangladesh: "BD", "sri lanka": "LK", pakistan: "PK",
};

export function normalizeCountry(raw: string | null | undefined): string | null {
  const v = (raw ?? "").trim().toLowerCase().replace(/\./g, "");
  if (!v) return "US";
  if (COUNTRY_ALIASES[v]) return COUNTRY_ALIASES[v];
  return /^[a-z]{2}$/.test(v) ? v.toUpperCase() : null;
}

export const COUNTRY_NAMES: Record<string, string> = {
  US: "United States", IN: "India", GB: "United Kingdom", CA: "Canada", AU: "Australia", SG: "Singapore",
  AE: "UAE", DE: "Germany", NP: "Nepal", BD: "Bangladesh", LK: "Sri Lanka", PK: "Pakistan",
};
export const countryName = (code: string) => COUNTRY_NAMES[code] ?? code;

/** Same rule as the database's generated normalized_name, for duplicate checks before insert. */
export const normalizeName = (name: string) => name.toLowerCase().replace(/[^a-z0-9]/g, "");

/** "www.ucla.edu/" → "https://www.ucla.edu"; "" → null. */
export function normalizeUrl(raw: string | null | undefined): string | null {
  const v = (raw ?? "").trim();
  if (!v) return null;
  const withScheme = /^https?:\/\//i.test(v) ? v : `https://${v}`;
  try {
    const url = new URL(withScheme);
    if (!url.hostname.includes(".")) return null;
    return url.toString().replace(/\/$/, "");
  } catch {
    return null;
  }
}

// ---------- Contacts ----------

export type ContactType = Enums<"outreach_contact_type">;
export type ContactStatus = Enums<"outreach_contact_status">;
export type Confidence = Enums<"outreach_confidence">;
export type Audience = Enums<"outreach_audience">;

export const CONTACT_TYPES: readonly ContactType[] = ["email", "instagram", "linkedin", "discord", "contact_form", "office_phone"];
export const CONTACT_TYPE_LABELS: Record<ContactType, string> = {
  email: "Email",
  instagram: "Instagram",
  linkedin: "LinkedIn",
  discord: "Discord",
  contact_form: "Contact form",
  office_phone: "Office phone",
};

export const CONTACT_STATUSES: readonly ContactStatus[] = [
  "pending_review",
  "new",
  "drafted",
  "approved",
  "sent",
  "replied",
  "captain",
  "closed",
  "do_not_contact",
];
export const CONTACT_STATUS_LABELS: Record<ContactStatus, string> = {
  pending_review: "To review",
  new: "New",
  drafted: "Drafted",
  approved: "Approved",
  sent: "Sent",
  replied: "Replied",
  captain: "Captain",
  closed: "Closed",
  do_not_contact: "Do not contact",
};
/** Statuses an admin picks by hand (to review / do not contact have their own buttons). */
export const SETTABLE_CONTACT_STATUSES: readonly ContactStatus[] = ["new", "drafted", "approved", "sent", "replied", "captain", "closed"];

export const CONFIDENCES: readonly Confidence[] = ["high", "medium", "low"];
export const CONFIDENCE_LABELS: Record<Confidence, string> = { high: "High", medium: "Medium", low: "Low" };

export const AUDIENCES: readonly Audience[] = ["student_org", "faculty", "staff", "organization"];
export const AUDIENCE_LABELS: Record<Audience, string> = {
  student_org: "Student org",
  faculty: "Faculty",
  staff: "Staff",
  organization: "Organization",
};

export const SUPPRESSION_REASONS = ["opted_out", "removal_request", "bounced", "other"] as const;
export type SuppressionReason = (typeof SUPPRESSION_REASONS)[number];
export const SUPPRESSION_REASON_LABELS: Record<SuppressionReason, string> = {
  opted_out: "Opted out",
  removal_request: "Asked to be removed",
  bounced: "Email bounced",
  other: "Other",
};

/** Same rule as the database's outreach_normalize_value(): lower-case, no leading @, no trailing slash. */
export const normalizeContactValue = (v: string) => v.trim().toLowerCase().replace(/^@/, "").replace(/\/+$/, "");

/** CSV / free-text contact type ("Instagram handle", "LinkedIn profile URL", "public Discord"…) → enum. */
export function parseContactType(raw: string | null | undefined): ContactType | null {
  const v = (raw ?? "").toLowerCase();
  if (!v.trim()) return null;
  if (v.includes("mail")) return "email";
  if (v.includes("insta") || v === "ig") return "instagram";
  if (v.includes("linkedin")) return "linkedin";
  if (v.includes("discord")) return "discord";
  if (v.includes("form")) return "contact_form";
  if (v.includes("phone") || v.includes("tel")) return "office_phone";
  return (CONTACT_TYPES as readonly string[]).includes(v.trim()) ? (v.trim() as ContactType) : null;
}

/** Where a contact's value opens: mailto, the profile, the form, a tel: link. */
export function contactHref(type: ContactType, value: string): string | null {
  switch (type) {
    case "email":
      return `mailto:${value}`;
    case "instagram":
      return /^https?:\/\//i.test(value) ? value : `https://www.instagram.com/${value.replace(/^@/, "")}/`;
    case "office_phone":
      return `tel:${value.replace(/[^\d+]/g, "")}`;
    default:
      return /^https?:\/\//i.test(value) ? value : null;
  }
}
