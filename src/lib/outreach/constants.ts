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
