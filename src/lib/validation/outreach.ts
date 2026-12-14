import { z } from "zod";

import { Constants } from "@/lib/database.types";
import { normalizeCountry, normalizeUrl } from "@/lib/outreach/constants";

// Outreach institutions: one schema for the add/edit dialog, CSV rows and the server actions.

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Max ${max} characters`)
    .nullish()
    .transform((v) => v || null);

const optionalUrl = (label: string) =>
  z
    .string()
    .trim()
    .max(2000)
    .nullish()
    .transform((v, ctx) => {
      if (!v) return null;
      const url = normalizeUrl(v);
      if (!url) ctx.addIssue({ code: "custom", message: `${label} isn't a valid link` });
      return url;
    });

export const institutionSchema = z.object({
  id: z.uuid().optional(),
  name: z.string().trim().min(2, "Name is required").max(200),
  type: z.enum(Constants.public.Enums.outreach_institution_type).default("university"),
  country: z
    .string()
    .nullish()
    .transform((v, ctx) => {
      const code = normalizeCountry(v);
      if (!code) ctx.addIssue({ code: "custom", message: "Country: use a 2-letter code like US or IN" });
      return code ?? "US";
    }),
  state: optionalText(80),
  city: optionalText(120),
  website: optionalUrl("Website"),
  studentOrgUrl: optionalUrl("Student-org directory"),
  calendarUrl: optionalUrl("Academic calendar"),
  springTermStart: z
    .string()
    .trim()
    .nullish()
    .transform((v) => v || null)
    .refine((v) => v === null || (/^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v))), "Spring term start: use YYYY-MM-DD"),
  priority: z.coerce.number().int().min(1, "Priority is 1, 2 or 3").max(3, "Priority is 1, 2 or 3").default(2),
  status: z.enum(Constants.public.Enums.outreach_institution_status).default("not_started"),
  notes: optionalText(2000),
});

export type InstitutionInput = z.input<typeof institutionSchema>;
export type InstitutionValues = z.output<typeof institutionSchema>;

/** Filters for the College Scorecard import. */
export const scorecardFilterSchema = z.object({
  states: z.array(z.string().regex(/^[A-Z]{2}$/)).max(60),
  types: z.array(z.enum(["university", "college"])).min(1, "Pick at least one type"),
  controls: z.array(z.enum(Constants.public.Enums.outreach_control)).min(1, "Pick at least one kind of school"),
  minSize: z.coerce.number().int().min(0).max(200000).default(0),
  maxSize: z.coerce.number().int().min(0).max(200000).nullable().default(null),
  hbcuOnly: z.boolean().default(false),
});

export type ScorecardFilters = z.input<typeof scorecardFilterSchema>;

export const MAX_CSV_ROWS = 3000;

// ---------- Contacts ----------

const INSTAGRAM_URL = /^https?:\/\/(www\.)?instagram\.com\/([A-Za-z0-9._]{1,30})\/?(\?.*)?$/i;

/** One contact: type-specific value checks, and the "office phones only" rule (never a student's personal number). */
export const contactSchema = z
  .object({
    id: z.uuid().optional(),
    institutionId: z.uuid("Pick an institution"),
    fullName: optionalText(160),
    roleTitle: optionalText(200),
    orgName: optionalText(200),
    contactType: z.enum(Constants.public.Enums.outreach_contact_type, "Contact type: email, instagram, linkedin, discord, contact_form or office_phone"),
    contactValue: z.string().trim().min(3, "Contact value is required").max(500),
    sourceUrl: z
      .string()
      .trim()
      .min(1, "Source URL is required")
      .max(2000)
      .transform((v, ctx) => {
        const url = normalizeUrl(v);
        if (!url) ctx.addIssue({ code: "custom", message: "Source URL isn't a valid link" });
        return url ?? "";
      }),
    detail: optionalText(600),
    confidence: z.enum(Constants.public.Enums.outreach_confidence).default("medium"),
    audience: z.enum(Constants.public.Enums.outreach_audience).default("student_org"),
    notes: optionalText(2000),
  })
  .transform((c, ctx) => {
    let value = c.contactValue;
    switch (c.contactType) {
      case "email":
        value = value.replace(/^mailto:/i, "").toLowerCase();
        if (!/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(value)) ctx.addIssue({ code: "custom", message: `"${c.contactValue}" isn't a valid email` });
        break;
      case "instagram": {
        const m = value.match(INSTAGRAM_URL);
        value = `@${(m ? m[2] : value).replace(/^@/, "")}`;
        if (!/^@[A-Za-z0-9._]{1,30}$/.test(value)) ctx.addIssue({ code: "custom", message: `"${c.contactValue}" isn't an Instagram handle` });
        break;
      }
      case "linkedin":
        value = normalizeUrl(value) ?? "";
        if (!/^https:\/\/([a-z]+\.)?linkedin\.com\/(in|company|school)\//i.test(value))
          ctx.addIssue({ code: "custom", message: "LinkedIn: use the profile URL (linkedin.com/in/…)" });
        break;
      case "discord":
        value = normalizeUrl(value) ?? "";
        if (!/^https:\/\/(www\.)?(discord\.gg|discord(app)?\.com\/invite)\//i.test(value))
          ctx.addIssue({ code: "custom", message: "Discord: use a public invite link (discord.gg/…)" });
        break;
      case "contact_form":
        value = normalizeUrl(value) ?? "";
        if (!value) ctx.addIssue({ code: "custom", message: "Contact form: use the form's URL" });
        break;
      case "office_phone":
        if (c.audience === "student_org") ctx.addIssue({ code: "custom", message: "Phone numbers: office phones of faculty, staff or organizations only" });
        if (!/^\+?[\d\s().-]{7,25}$/.test(value)) ctx.addIssue({ code: "custom", message: `"${c.contactValue}" isn't a phone number` });
        break;
    }
    return { ...c, contactValue: value };
  });

export type ContactInput = z.input<typeof contactSchema>;
export type ContactValues = z.output<typeof contactSchema>;

/** A CSV row: the institution is named (and created if missing), not picked. */
export type ContactCsvRow = Omit<ContactInput, "institutionId" | "id"> & {
  institution: string;
  state?: string | null;
  institutionType?: string | null;
  country?: string | null;
};

export const MAX_CONTACT_ROWS = 1000;
