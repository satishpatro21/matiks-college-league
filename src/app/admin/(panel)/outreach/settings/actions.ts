"use server";

import { refresh } from "next/cache";
import { z } from "zod";

import { requireAdminWriter } from "@/lib/auth/admin";
import { createClient } from "@/lib/supabase/server";

type Result = { ok: true } | { ok: false; error: string };

const settingsSchema = z.object({
  senderName: z.string().trim().min(1, "Sender name is required").max(80),
  companyName: z.string().trim().min(1, "Company name is required").max(80),
  contactEmail: z.email("Enter a valid contact email").trim().toLowerCase(),
  postalAddress: z
    .string()
    .trim()
    .max(300)
    .refine((v) => v === "" || v.length >= 10, "Postal address: street or PO box, city, postcode, country")
    .transform((v) => v || null),
  dailyCap: z.coerce.number().int().min(1, "Daily cap: 1 to 200").max(200, "Daily cap: 1 to 200"),
  leagueName: z.string().trim().min(1).max(80),
  leagueStart: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "League start: pick a date"),
});

export async function saveOutreachSettings(input: z.input<typeof settingsSchema>): Promise<Result> {
  await requireAdminWriter();
  const parsed = settingsSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Check the settings." };
  const v = parsed.data;
  const supabase = await createClient();
  const { error } = await supabase
    .from("outreach_settings")
    .update({
      sender_name: v.senderName,
      company_name: v.companyName,
      contact_email: v.contactEmail,
      postal_address: v.postalAddress,
      daily_cap: v.dailyCap,
      league_name: v.leagueName,
      league_start: v.leagueStart,
    })
    .eq("id", true);
  if (error) return { ok: false, error: error.message };
  refresh();
  return { ok: true };
}

const templateSchema = z.object({
  id: z.uuid(),
  subject: z
    .string()
    .trim()
    .max(200)
    .nullish()
    .transform((v) => v || null),
  body: z.string().trim().min(10, "Write the template").max(3000),
});

export async function saveTemplate(input: z.input<typeof templateSchema>): Promise<Result> {
  await requireAdminWriter();
  const parsed = templateSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Check the template." };
  const supabase = await createClient();
  const { error } = await supabase
    .from("outreach_templates")
    .update({ subject: parsed.data.subject, body: parsed.data.body })
    .eq("id", parsed.data.id);
  if (error) return { ok: false, error: error.message };
  refresh();
  return { ok: true };
}
