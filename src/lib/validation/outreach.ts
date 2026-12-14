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
