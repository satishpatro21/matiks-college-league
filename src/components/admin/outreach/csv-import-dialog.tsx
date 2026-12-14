"use client";

import { DownloadIcon, FileUpIcon, Loader2Icon } from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import { importInstitutions, type CsvImportResult } from "@/app/admin/(panel)/outreach/actions";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { parseCsv } from "@/lib/csv";
import type { InstitutionInput } from "@/lib/validation/outreach";
import { MAX_CSV_ROWS } from "@/lib/validation/outreach";

/** CSV header (any case, spaces or underscores) → field. */
const COLUMNS: Record<string, keyof InstitutionInput> = {
  name: "name",
  institution: "name",
  college: "name",
  university: "name",
  school: "name",
  organization: "name",
  type: "type",
  country: "country",
  state: "state",
  city: "city",
  website: "website",
  url: "website",
  studentorgurl: "studentOrgUrl",
  studentorgdirectory: "studentOrgUrl",
  studentorgdirectoryurl: "studentOrgUrl",
  clubs: "studentOrgUrl",
  calendarurl: "calendarUrl",
  academiccalendar: "calendarUrl",
  academiccalendarurl: "calendarUrl",
  springtermstart: "springTermStart",
  springstart: "springTermStart",
  springtermstartdate: "springTermStart",
  priority: "priority",
  status: "status",
  notes: "notes",
};

const TEMPLATE =
  "name,type,country,state,city,website,student_org_url,calendar_url,spring_term_start,priority,notes\n" +
  "University of California Davis,university,US,CA,Davis,https://www.ucdavis.edu,https://aggielife.ucdavis.edu/organizations,https://registrar.ucdavis.edu/calendar,2027-01-05,1,\n";

const key = (h: string) => h.toLowerCase().replace(/[^a-z]/g, "");

type Parsed = { rows: InstitutionInput[]; unknown: string[]; fileName: string } | null;

function toInputs(text: string): { rows: InstitutionInput[]; unknown: string[] } | string {
  const table = parseCsv(text);
  if (table.length < 2) return "The file needs a header row and at least one institution.";
  const header = table[0].map((h) => COLUMNS[key(h)] ?? null);
  if (!header.includes("name")) return 'No "name" column. Download the template to see the columns.';
  const unknown = table[0].filter((_, i) => !header[i]);
  const rows = table.slice(1).map((cells) => {
    const r: Record<string, string> = {};
    header.forEach((field, i) => {
      if (field && cells[i] !== undefined && r[field] === undefined) r[field] = cells[i];
    });
    if (r.type) r.type = r.type.toLowerCase();
    if (r.status) r.status = r.status.toLowerCase().replace(/[\s-]+/g, "_");
    return r as unknown as InstitutionInput;
  });
  return { rows, unknown };
}

/** Upload a CSV, see how many rows and which columns were understood, then import. Duplicates are skipped. */
export function CsvImportDialog({ onClose }: { onClose: () => void }) {
  const [parsed, setParsed] = useState<Parsed>(null);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<Extract<CsvImportResult, { ok: true }> | null>(null);
  const [pending, startTransition] = useTransition();

  async function onFile(file: File | undefined) {
    setError(null);
    setResult(null);
    setParsed(null);
    if (!file) return;
    if (file.size > 5_000_000) return setError("That file is over 5 MB. Split it into smaller files.");
    const out = toInputs(await file.text());
    if (typeof out === "string") return setError(out);
    if (out.rows.length > MAX_CSV_ROWS) return setError(`That's ${out.rows.length} rows. Import at most ${MAX_CSV_ROWS} at a time.`);
    setParsed({ ...out, fileName: file.name });
  }

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Import institutions from CSV</DialogTitle>
          <DialogDescription>
            One row per institution. Only <span className="font-mono">name</span> is required; country defaults to US. Institutions already in the list are skipped.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2">
          <Button asChild variant="link" className="h-auto p-0">
            <a href={`data:text/csv;charset=utf-8,${encodeURIComponent(TEMPLATE)}`} download="outreach-institutions-template.csv">
              <DownloadIcon /> Download the template
            </a>
          </Button>

          <label className="flex cursor-pointer flex-col items-center gap-2 rounded-2xl border border-dashed bg-card/40 px-6 py-8 text-center hover:bg-card/60">
            <FileUpIcon className="size-6 text-muted-foreground" aria-hidden />
            <span className="font-semibold">{parsed ? parsed.fileName : "Choose a CSV file"}</span>
            <span className="text-xs text-muted-foreground">Exports from Google Sheets or Excel (File › Download › CSV) work.</span>
            <input type="file" accept=".csv,text/csv" className="sr-only" onChange={(e) => void onFile(e.target.files?.[0])} />
          </label>

          {error && <p className="text-sm text-destructive">{error}</p>}
          {parsed && !result && (
            <div className="space-y-1 text-sm">
              <p>
                <span className="font-mono text-primary">{parsed.rows.length}</span> {parsed.rows.length === 1 ? "row" : "rows"} ready, for example{" "}
                <span className="font-semibold">{parsed.rows[0]?.name || "—"}</span>.
              </p>
              {parsed.unknown.length > 0 && (
                <p className="text-muted-foreground">Ignored columns: {parsed.unknown.filter(Boolean).join(", ")}</p>
              )}
            </div>
          )}
          {result && (
            <div className="space-y-1 text-sm">
              <p>
                <span className="font-mono text-primary">{result.added}</span> added · <span className="font-mono">{result.duplicates}</span> already in the list ·{" "}
                <span className="font-mono">{result.errors.length}</span> with problems
              </p>
              {result.errors.length > 0 && (
                <ul className="max-h-40 space-y-0.5 overflow-y-auto rounded-xl bg-black/25 p-3 font-mono text-xs">
                  {result.errors.map((e) => (
                    <li key={e.row}>
                      Row {e.row}: {e.message}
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
              disabled={!parsed || pending}
              onClick={() =>
                startTransition(async () => {
                  const res = await importInstitutions(parsed!.rows);
                  if (!res.ok) return setError(res.error);
                  setResult(res);
                  if (res.added) toast.success(`Imported ${res.added} ${res.added === 1 ? "institution" : "institutions"}`);
                })
              }
            >
              {pending && <Loader2Icon className="animate-spin" />}
              Import {parsed ? parsed.rows.length : ""}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
