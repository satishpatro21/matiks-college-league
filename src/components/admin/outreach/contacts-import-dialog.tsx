"use client";

import { DownloadIcon, FileUpIcon, Loader2Icon } from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import { importContacts, type ContactImportResult } from "@/app/admin/(panel)/outreach/contacts/actions";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { parseCsv } from "@/lib/csv";
import { parseContactType } from "@/lib/outreach/constants";
import { MAX_CONTACT_ROWS, type ContactCsvRow } from "@/lib/validation/outreach";

/** CSV header (any case/spacing) → field. */
const COLUMNS: Record<string, string> = {
  institution: "institution",
  institutionname: "institution",
  college: "institution",
  university: "institution",
  state: "state",
  country: "country",
  institutiontype: "institutionType",
  fullname: "fullName",
  name: "fullName",
  role: "roleTitle",
  roletitle: "roleTitle",
  title: "roleTitle",
  org: "orgName",
  orgname: "orgName",
  organization: "orgName",
  club: "orgName",
  clubordepartment: "orgName",
  organizationorclubname: "orgName",
  contacttype: "contactType",
  type: "contactType",
  channel: "contactType",
  contactvalue: "contactValue",
  value: "contactValue",
  contact: "contactValue",
  sourceurl: "sourceUrl",
  source: "sourceUrl",
  detail: "detail",
  personalization: "detail",
  confidence: "confidence",
  audience: "audience",
  audiencetype: "audience",
  notes: "notes",
};

const TEMPLATE =
  "institution,state,institution_type,full_name,role,org,contact_type,contact_value,source_url,detail,confidence,audience\n" +
  'University of California Davis,CA,university,,Club email,Math Club,email,mathclub@ucdavis.edu,https://aggielife.ucdavis.edu/organization/mathclub,"Runs weekly problem-solving nights",high,student_org\n';

const key = (h: string) => h.toLowerCase().replace(/[^a-z]/g, "");
const AUDIENCE: Record<string, string> = { studentorg: "student_org", student: "student_org", club: "student_org", faculty: "faculty", staff: "staff", organization: "organization", org: "organization" };

function toRows(text: string): ContactCsvRow[] | string {
  const table = parseCsv(text);
  if (table.length < 2) return "The file needs a header row and at least one contact.";
  const header = table[0].map((h) => COLUMNS[key(h)] ?? null);
  for (const need of ["institution", "contactType", "contactValue", "sourceUrl"])
    if (!header.includes(need)) return `Missing a "${need === "contactType" ? "contact_type" : need === "contactValue" ? "contact_value" : need === "sourceUrl" ? "source_url" : need}" column. Download the template to see the columns.`;
  return table.slice(1).map((cells) => {
    const r: Record<string, string> = {};
    header.forEach((field, i) => {
      if (field && cells[i] !== undefined && r[field] === undefined) r[field] = cells[i];
    });
    return {
      ...r,
      contactType: parseContactType(r.contactType) ?? r.contactType,
      confidence: (r.confidence || "medium").toLowerCase(),
      audience: AUDIENCE[key(r.audience ?? "")] ?? (r.audience ? r.audience.toLowerCase() : undefined),
    } as unknown as ContactCsvRow;
  });
}

/** Import contacts (e.g. the CSV Claude researched): they wait in "To review" until approved. */
export function ContactsImportDialog({ onClose }: { onClose: () => void }) {
  const [rows, setRows] = useState<ContactCsvRow[] | null>(null);
  const [fileName, setFileName] = useState("");
  const [createMissing, setCreateMissing] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<Extract<ContactImportResult, { ok: true }> | null>(null);
  const [pending, startTransition] = useTransition();

  async function onFile(file: File | undefined) {
    setError(null);
    setResult(null);
    setRows(null);
    if (!file) return;
    if (file.size > 5_000_000) return setError("That file is over 5 MB. Split it into smaller files.");
    const out = toRows(await file.text());
    if (typeof out === "string") return setError(out);
    if (out.length > MAX_CONTACT_ROWS) return setError(`That's ${out.length} rows. Import at most ${MAX_CONTACT_ROWS} at a time.`);
    setRows(out);
    setFileName(file.name);
  }

  const institutions = rows ? new Set(rows.map((r) => (r.institution ?? "").trim().toLowerCase()).filter(Boolean)).size : 0;
  const skippedTotal = result ? result.skipped.duplicates + result.skipped.suppressed + result.skipped.full : 0;

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Import contacts</DialogTitle>
          <DialogDescription>
            Every contact lands in <span className="font-semibold">To review</span> first. Do-not-contact entries, duplicates and anything past 20 per institution
            are skipped, and emails get a mail-server check.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2">
          <Button asChild variant="link" className="h-auto p-0">
            <a href={`data:text/csv;charset=utf-8,${encodeURIComponent(TEMPLATE)}`} download="outreach-contacts-template.csv">
              <DownloadIcon /> Download the template
            </a>
          </Button>

          <label className="flex cursor-pointer flex-col items-center gap-2 rounded-2xl border border-dashed bg-card/40 px-6 py-8 text-center hover:bg-card/60">
            <FileUpIcon className="size-6 text-muted-foreground" aria-hidden />
            <span className="font-semibold">{rows ? fileName : "Choose a CSV file"}</span>
            <input type="file" accept=".csv,text/csv" className="sr-only" onChange={(e) => void onFile(e.target.files?.[0])} />
          </label>

          <label className="flex items-start gap-2 text-sm">
            <Checkbox checked={createMissing} onCheckedChange={(v) => setCreateMissing(v === true)} className="mt-0.5" />
            <span>Add institutions that aren&apos;t in the list yet (matched by name and state)</span>
          </label>

          {error && <p className="text-sm text-destructive">{error}</p>}
          {rows && !result && (
            <p className="text-sm">
              <span className="font-mono text-primary">{rows.length}</span> {rows.length === 1 ? "contact" : "contacts"} at{" "}
              <span className="font-mono">{institutions}</span> {institutions === 1 ? "institution" : "institutions"} ready.
            </p>
          )}
          {result && (
            <div className="space-y-1 text-sm">
              <p>
                <span className="font-mono text-primary">{result.added}</span> added for review
                {result.institutionsCreated > 0 && (
                  <>
                    {" "}
                    · <span className="font-mono">{result.institutionsCreated}</span> new {result.institutionsCreated === 1 ? "institution" : "institutions"}
                  </>
                )}
              </p>
              {skippedTotal > 0 && (
                <p className="text-muted-foreground">
                  Skipped: {result.skipped.duplicates} already saved · {result.skipped.suppressed} do not contact · {result.skipped.full} over the 20 limit
                </p>
              )}
              {result.noMailServer > 0 && (
                <p className="text-status-pending-fg">{result.noMailServer} emails have no mail server: marked low confidence.</p>
              )}
              {result.errors.length > 0 && (
                <ul className="max-h-40 space-y-0.5 overflow-y-auto rounded-xl bg-black/25 p-3 font-mono text-xs">
                  {result.errors.map((e, i) => (
                    <li key={i}>
                      {e.row ? `Row ${e.row}: ` : ""}
                      {e.message}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            {result ? "Done" : "Cancel"}
          </Button>
          {!result && (
            <Button
              disabled={!rows || pending}
              onClick={() =>
                startTransition(async () => {
                  const res = await importContacts(rows!, createMissing);
                  if (!res.ok) return setError(res.error);
                  setResult(res);
                  if (res.added) toast.success(`${res.added} contacts waiting for review`);
                })
              }
            >
              {pending && <Loader2Icon className="animate-spin" />}
              Import {rows ? rows.length : ""}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
