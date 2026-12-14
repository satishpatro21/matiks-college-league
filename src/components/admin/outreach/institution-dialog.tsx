"use client";

import { Loader2Icon, Trash2Icon } from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import { deleteInstitution, saveInstitution } from "@/app/admin/(panel)/outreach/actions";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  INSTITUTION_STATUSES,
  INSTITUTION_TYPES,
  PRIORITY_LABELS,
  STATUS_LABELS,
  TYPE_LABELS,
  type InstitutionStatus,
  type InstitutionType,
} from "@/lib/outreach/constants";

import type { InstitutionRow } from "./institutions-list";

export type InstitutionFormValues = {
  id?: string;
  name: string;
  type: InstitutionType;
  country: string;
  state: string;
  city: string;
  website: string;
  studentOrgUrl: string;
  calendarUrl: string;
  springTermStart: string;
  priority: "1" | "2" | "3";
  status: InstitutionStatus;
  notes: string;
};

export const EMPTY_INSTITUTION: InstitutionFormValues = {
  name: "",
  type: "university",
  country: "US",
  state: "",
  city: "",
  website: "",
  studentOrgUrl: "",
  calendarUrl: "",
  springTermStart: "",
  priority: "2",
  status: "not_started",
  notes: "",
};

export const toFormValues = (r: InstitutionRow): InstitutionFormValues => ({
  id: r.id,
  name: r.name,
  type: r.type,
  country: r.country,
  state: r.state ?? "",
  city: r.city ?? "",
  website: r.website ?? "",
  studentOrgUrl: r.student_org_url ?? "",
  calendarUrl: r.calendar_url ?? "",
  springTermStart: r.spring_term_start ?? "",
  priority: String(r.priority) as InstitutionFormValues["priority"],
  status: r.status,
  notes: r.notes ?? "",
});

/** Add or edit one institution (writers only). Delete sits here too, behind a confirmation. */
export function InstitutionDialog({ initial, onClose }: { initial: InstitutionFormValues; onClose: () => void }) {
  const [v, setV] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [pending, startTransition] = useTransition();
  const set = <K extends keyof InstitutionFormValues>(k: K, value: InstitutionFormValues[K]) => setV((s) => ({ ...s, [k]: value }));

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-xl">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setError(null);
            startTransition(async () => {
              const res = await saveInstitution({ ...v, priority: Number(v.priority) });
              if (!res.ok) return setError(res.error);
              toast.success(v.id ? "Saved" : `Added ${v.name}`);
              onClose();
            });
          }}
        >
          <DialogHeader>
            <DialogTitle>{v.id ? `Edit ${initial.name}` : "Add institution"}</DialogTitle>
            <DialogDescription>A university, college, school or organization to find contacts at.</DialogDescription>
          </DialogHeader>
          <FieldGroup className="my-5">
            <Field>
              <FieldLabel htmlFor="i-name">Name</FieldLabel>
              <Input id="i-name" value={v.name} onChange={(e) => set("name", e.target.value)} autoFocus={!v.id} />
            </Field>
            <div className="grid gap-4 sm:grid-cols-3">
              <Field>
                <FieldLabel htmlFor="i-type">Type</FieldLabel>
                <Select value={v.type} onValueChange={(t) => set("type", t as InstitutionType)}>
                  <SelectTrigger id="i-type" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {INSTITUTION_TYPES.map((t) => (
                      <SelectItem key={t} value={t}>
                        {TYPE_LABELS[t]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
              <Field>
                <FieldLabel htmlFor="i-priority">Priority</FieldLabel>
                <Select value={v.priority} onValueChange={(p) => set("priority", p as InstitutionFormValues["priority"])}>
                  <SelectTrigger id="i-priority" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {(["1", "2", "3"] as const).map((p) => (
                      <SelectItem key={p} value={p}>
                        {PRIORITY_LABELS[Number(p) as 1 | 2 | 3]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
              <Field>
                <FieldLabel htmlFor="i-status">Status</FieldLabel>
                <Select value={v.status} onValueChange={(s) => set("status", s as InstitutionStatus)}>
                  <SelectTrigger id="i-status" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {INSTITUTION_STATUSES.map((s) => (
                      <SelectItem key={s} value={s}>
                        {STATUS_LABELS[s]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              <Field>
                <FieldLabel htmlFor="i-country">Country</FieldLabel>
                <Input id="i-country" value={v.country} maxLength={20} onChange={(e) => set("country", e.target.value)} placeholder="US" />
              </Field>
              <Field>
                <FieldLabel htmlFor="i-state">State</FieldLabel>
                <Input id="i-state" value={v.state} onChange={(e) => set("state", e.target.value)} placeholder="CA" />
              </Field>
              <Field>
                <FieldLabel htmlFor="i-city">City</FieldLabel>
                <Input id="i-city" value={v.city} onChange={(e) => set("city", e.target.value)} />
              </Field>
            </div>
            <Field>
              <FieldLabel htmlFor="i-website">Website</FieldLabel>
              <Input id="i-website" inputMode="url" value={v.website} onChange={(e) => set("website", e.target.value)} placeholder="https://www.ucla.edu" />
            </Field>
            <Field>
              <FieldLabel htmlFor="i-orgs">Student-org directory</FieldLabel>
              <Input id="i-orgs" inputMode="url" value={v.studentOrgUrl} onChange={(e) => set("studentOrgUrl", e.target.value)} placeholder="https://…/organizations" />
              <FieldDescription>Where the clubs are listed (e.g. CampusLabs / Engage). Phase 2 searches this first.</FieldDescription>
            </Field>
            <div className="grid gap-4 sm:grid-cols-[1fr_11rem]">
              <Field>
                <FieldLabel htmlFor="i-cal">Academic calendar</FieldLabel>
                <Input id="i-cal" inputMode="url" value={v.calendarUrl} onChange={(e) => set("calendarUrl", e.target.value)} />
              </Field>
              <Field>
                <FieldLabel htmlFor="i-spring">Spring term starts</FieldLabel>
                <Input id="i-spring" type="date" value={v.springTermStart} onChange={(e) => set("springTermStart", e.target.value)} />
              </Field>
            </div>
            <Field>
              <FieldLabel htmlFor="i-notes">Notes</FieldLabel>
              <Textarea id="i-notes" rows={3} value={v.notes} onChange={(e) => set("notes", e.target.value)} />
            </Field>
            {error && <FieldError>{error}</FieldError>}
          </FieldGroup>
          <DialogFooter className="gap-2 sm:justify-between">
            {v.id ? (
              <Button type="button" variant="ghost" className="text-destructive hover:text-destructive" onClick={() => setConfirmDelete(true)}>
                <Trash2Icon /> Delete
              </Button>
            ) : (
              <span />
            )}
            <div className="flex gap-2">
              <Button type="button" variant="outline" onClick={onClose}>
                Cancel
              </Button>
              <Button type="submit" disabled={pending || v.name.trim().length < 2}>
                {pending && <Loader2Icon className="animate-spin" />}
                {v.id ? "Save" : "Add"}
              </Button>
            </div>
          </DialogFooter>
        </form>
      </DialogContent>

      <AlertDialog open={confirmDelete} onOpenChange={setConfirmDelete}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {initial.name}?</AlertDialogTitle>
            <AlertDialogDescription>It&apos;s removed from the outreach list with its sources. This can&apos;t be undone.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() =>
                startTransition(async () => {
                  const res = await deleteInstitution(v.id!);
                  if (!res.ok) return void toast.error(res.error);
                  toast.success(`Deleted ${initial.name}`);
                  onClose();
                })
              }
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Dialog>
  );
}
