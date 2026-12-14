"use client";

import { Loader2Icon } from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import { saveOutreachSettings } from "@/app/admin/(panel)/outreach/settings/actions";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { OutreachSettings } from "@/lib/outreach/messages";

/** Who signs, where replies go, the postal address every email must carry, the daily cap and the league date. */
export function OutreachSettingsForm({ settings, isWriter }: { settings: OutreachSettings & { daily_cap: number }; isWriter: boolean }) {
  const [v, setV] = useState({
    senderName: settings.sender_name,
    companyName: settings.company_name,
    contactEmail: settings.contact_email,
    postalAddress: settings.postal_address ?? "",
    dailyCap: String(settings.daily_cap),
    leagueName: settings.league_name,
    leagueStart: settings.league_start,
  });
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const set = (k: keyof typeof v, value: string) => setV((s) => ({ ...s, [k]: value }));

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        setError(null);
        start(async () => {
          const res = await saveOutreachSettings(v);
          if (!res.ok) return setError(res.error);
          toast.success("Settings saved");
        });
      }}
    >
      <fieldset disabled={!isWriter}>
        <FieldGroup>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field>
              <FieldLabel htmlFor="s-sender">Signed by</FieldLabel>
              <Input id="s-sender" value={v.senderName} onChange={(e) => set("senderName", e.target.value)} />
            </Field>
            <Field>
              <FieldLabel htmlFor="s-company">Company</FieldLabel>
              <Input id="s-company" value={v.companyName} onChange={(e) => set("companyName", e.target.value)} />
            </Field>
            <Field>
              <FieldLabel htmlFor="s-email">Contact email</FieldLabel>
              <Input id="s-email" type="email" value={v.contactEmail} onChange={(e) => set("contactEmail", e.target.value)} />
            </Field>
          </div>
          <Field>
            <FieldLabel htmlFor="s-address">Company postal address</FieldLabel>
            <Textarea
              id="s-address"
              rows={2}
              value={v.postalAddress}
              onChange={(e) => set("postalAddress", e.target.value)}
              placeholder="Street or PO box, city, postcode, country"
            />
            <FieldDescription>Required by US law (CAN-SPAM) in every outreach email. Shown in the footer with the &ldquo;Reply stop&rdquo; line.</FieldDescription>
          </Field>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field>
              <FieldLabel htmlFor="s-cap">Emails per day (max)</FieldLabel>
              <Input id="s-cap" type="number" min={1} max={200} value={v.dailyCap} onChange={(e) => set("dailyCap", e.target.value)} />
            </Field>
            <Field>
              <FieldLabel htmlFor="s-league">League name</FieldLabel>
              <Input id="s-league" value={v.leagueName} onChange={(e) => set("leagueName", e.target.value)} />
            </Field>
            <Field>
              <FieldLabel htmlFor="s-start">League starts</FieldLabel>
              <Input id="s-start" type="date" value={v.leagueStart} onChange={(e) => set("leagueStart", e.target.value)} />
            </Field>
          </div>
          {error && <FieldError>{error}</FieldError>}
          {isWriter && (
            <div>
              <Button type="submit" disabled={pending}>
                {pending && <Loader2Icon className="animate-spin" />} Save settings
              </Button>
            </div>
          )}
        </FieldGroup>
      </fieldset>
    </form>
  );
}
