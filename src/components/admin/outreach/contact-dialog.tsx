"use client";

import { Loader2Icon } from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import { saveContact } from "@/app/admin/(panel)/outreach/contacts/actions";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  AUDIENCE_LABELS,
  AUDIENCES,
  CONFIDENCE_LABELS,
  CONFIDENCES,
  CONTACT_TYPE_LABELS,
  CONTACT_TYPES,
  type Audience,
  type Confidence,
  type ContactType,
  type InstitutionType,
} from "@/lib/outreach/constants";

import type { ContactRow } from "./contacts-list";

export type ContactFormValues = {
  id?: string;
  fullName: string;
  roleTitle: string;
  orgName: string;
  contactType: ContactType;
  contactValue: string;
  sourceUrl: string;
  detail: string;
  confidence: Confidence;
  audience: Audience;
  notes: string;
};

export const emptyContact = (institutionType: InstitutionType): ContactFormValues => ({
  fullName: "",
  roleTitle: "",
  orgName: "",
  contactType: "email",
  contactValue: "",
  sourceUrl: "",
  detail: "",
  confidence: "medium",
  audience: institutionType === "school" ? "faculty" : "student_org",
  notes: "",
});

export const contactToForm = (r: ContactRow): ContactFormValues => ({
  id: r.id,
  fullName: r.full_name ?? "",
  roleTitle: r.role_title ?? "",
  orgName: r.org_name ?? "",
  contactType: r.contact_type,
  contactValue: r.contact_value,
  sourceUrl: r.source_url,
  detail: r.detail ?? "",
  confidence: r.confidence,
  audience: r.audience,
  notes: r.notes ?? "",
});

const PLACEHOLDERS: Record<ContactType, string> = {
  email: "mathclub@ucdavis.edu",
  instagram: "@ucdmathclub",
  linkedin: "https://www.linkedin.com/in/…",
  discord: "https://discord.gg/…",
  contact_form: "https://…/contact",
  office_phone: "+1 530 752 0000",
};

/** Add (to the selected institution) or edit a contact. Schools only allow faculty and staff. */
export function ContactDialog({
  institution,
  initial,
  onClose,
}: {
  institution: { id: string; name: string; type: InstitutionType };
  initial: ContactFormValues;
  onClose: () => void;
}) {
  const [v, setV] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const set = <K extends keyof ContactFormValues>(k: K, value: ContactFormValues[K]) => setV((s) => ({ ...s, [k]: value }));
  const audiences = institution.type === "school" ? AUDIENCES.filter((a) => a === "faculty" || a === "staff") : AUDIENCES;

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-xl">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setError(null);
            startTransition(async () => {
              const res = await saveContact({ ...v, institutionId: institution.id });
              if (!res.ok) return setError(res.error);
              toast.success(v.id ? "Saved" : "Added: waiting for review");
              onClose();
            });
          }}
        >
          <DialogHeader>
            <DialogTitle>{v.id ? "Edit contact" : "Add contact"}</DialogTitle>
            <DialogDescription>
              {institution.name}. Only contacts listed publicly on the source page; never guessed emails or personal numbers.
            </DialogDescription>
          </DialogHeader>
          <FieldGroup className="my-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field>
                <FieldLabel htmlFor="c-name">Name (if listed)</FieldLabel>
                <Input id="c-name" value={v.fullName} onChange={(e) => set("fullName", e.target.value)} />
              </Field>
              <Field>
                <FieldLabel htmlFor="c-role">Role or title</FieldLabel>
                <Input id="c-role" value={v.roleTitle} onChange={(e) => set("roleTitle", e.target.value)} placeholder="President" />
              </Field>
            </div>
            <Field>
              <FieldLabel htmlFor="c-org">Club or department</FieldLabel>
              <Input id="c-org" value={v.orgName} onChange={(e) => set("orgName", e.target.value)} placeholder="Math Club" />
            </Field>
            <div className="grid gap-4 sm:grid-cols-[11rem_1fr]">
              <Field>
                <FieldLabel htmlFor="c-type">Channel</FieldLabel>
                <Select value={v.contactType} onValueChange={(t) => set("contactType", t as ContactType)}>
                  <SelectTrigger id="c-type" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {CONTACT_TYPES.map((t) => (
                      <SelectItem key={t} value={t}>
                        {CONTACT_TYPE_LABELS[t]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
              <Field>
                <FieldLabel htmlFor="c-value">{CONTACT_TYPE_LABELS[v.contactType]}</FieldLabel>
                <Input id="c-value" value={v.contactValue} onChange={(e) => set("contactValue", e.target.value)} placeholder={PLACEHOLDERS[v.contactType]} />
              </Field>
            </div>
            <Field>
              <FieldLabel htmlFor="c-source">Source URL</FieldLabel>
              <Input id="c-source" inputMode="url" value={v.sourceUrl} onChange={(e) => set("sourceUrl", e.target.value)} placeholder="The page this contact is listed on" />
            </Field>
            <Field>
              <FieldLabel htmlFor="c-detail">One detail from the page</FieldLabel>
              <Textarea id="c-detail" rows={2} value={v.detail} onChange={(e) => set("detail", e.target.value)} placeholder="Hosted a Pi Day puzzle hunt in March 2026" />
              <FieldDescription>Used to personalize the message. Only real facts from the source page.</FieldDescription>
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field>
                <FieldLabel htmlFor="c-audience">Audience</FieldLabel>
                <Select value={v.audience} onValueChange={(a) => set("audience", a as Audience)}>
                  <SelectTrigger id="c-audience" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {audiences.map((a) => (
                      <SelectItem key={a} value={a}>
                        {AUDIENCE_LABELS[a]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
              <Field>
                <FieldLabel htmlFor="c-confidence">Confidence</FieldLabel>
                <Select value={v.confidence} onValueChange={(c) => set("confidence", c as Confidence)}>
                  <SelectTrigger id="c-confidence" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {CONFIDENCES.map((c) => (
                      <SelectItem key={c} value={c}>
                        {CONFIDENCE_LABELS[c]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
            </div>
            <Field>
              <FieldLabel htmlFor="c-notes">Notes</FieldLabel>
              <Textarea id="c-notes" rows={2} value={v.notes} onChange={(e) => set("notes", e.target.value)} />
            </Field>
            {error && <FieldError>{error}</FieldError>}
          </FieldGroup>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={pending || !v.contactValue.trim() || !v.sourceUrl.trim()}>
              {pending && <Loader2Icon className="animate-spin" />}
              {v.id ? "Save" : "Add"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
