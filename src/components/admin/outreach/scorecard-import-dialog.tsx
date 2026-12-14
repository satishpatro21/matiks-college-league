"use client";

import { Loader2Icon } from "lucide-react";
import { useEffect, useState, useTransition } from "react";
import { toast } from "sonner";

import { importScorecard, previewScorecard, type ScorecardPreview } from "@/app/admin/(panel)/outreach/actions";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CONTROL_LABELS, PRIORITY_LABELS, US_STATES, type InstitutionControl } from "@/lib/outreach/constants";
import { cn } from "@/lib/utils";
import type { ScorecardFilters } from "@/lib/validation/outreach";

const STATES = Object.keys(US_STATES).sort();
const CONTROLS: InstitutionControl[] = ["public", "private_nonprofit", "for_profit"];
const fmt = new Intl.NumberFormat("en-US");

/**
 * US colleges from the College Scorecard (Dept. of Education, May 2025 file bundled with the site), filtered by
 * state, type, kind of school and undergrad size. Live preview of how many match and how many are new.
 */
export function ScorecardImportDialog({ onClose }: { onClose: () => void }) {
  const [states, setStates] = useState<string[]>([]);
  const [types, setTypes] = useState<("university" | "college")[]>(["university"]);
  const [controls, setControls] = useState<InstitutionControl[]>(["public", "private_nonprofit"]);
  const [minSize, setMinSize] = useState("5000");
  const [hbcuOnly, setHbcuOnly] = useState(false);
  const [priority, setPriority] = useState("2");
  const [preview, setPreview] = useState<ScorecardPreview | null>(null);
  const [previewing, startPreview] = useTransition();
  const [importing, startImport] = useTransition();

  const filters: ScorecardFilters = { states, types, controls, minSize: Number(minSize) || 0, maxSize: null, hbcuOnly };
  const filterKey = JSON.stringify(filters);

  useEffect(() => {
    const id = setTimeout(() => startPreview(async () => setPreview(await previewScorecard(JSON.parse(filterKey)))), 300);
    return () => clearTimeout(id);
  }, [filterKey]);

  const toggle = <T,>(list: T[], item: T) => (list.includes(item) ? list.filter((x) => x !== item) : [...list, item]);
  const fresh = preview?.ok ? preview.matching - preview.alreadyAdded : 0;

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Import US colleges</DialogTitle>
          <DialogDescription>
            From the U.S. Department of Education&apos;s College Scorecard: 3,173 colleges currently operating, with campus, website and undergrad size.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-5 py-2">
          <fieldset className="space-y-2">
            <div className="flex items-center justify-between">
              <legend className="text-sm font-semibold">States</legend>
              <span className="text-xs text-muted-foreground">
                {states.length ? `${states.length} selected · ` : "All states · "}
                <button type="button" className="underline underline-offset-2" onClick={() => setStates([])}>
                  all
                </button>
              </span>
            </div>
            <div className="flex flex-wrap gap-1">
              {STATES.map((s) => {
                const on = states.includes(s);
                return (
                  <button
                    key={s}
                    type="button"
                    title={US_STATES[s]}
                    aria-pressed={on}
                    onClick={() => setStates((list) => toggle(list, s))}
                    className={cn(
                      "h-8 w-10 rounded-lg font-mono text-xs font-semibold transition-colors",
                      on ? "bg-primary text-primary-foreground" : "bg-white/6 text-foreground/80 hover:bg-white/12",
                    )}
                  >
                    {s}
                  </button>
                );
              })}
            </div>
          </fieldset>

          <div className="grid gap-5 sm:grid-cols-2">
            <fieldset className="space-y-2">
              <legend className="text-sm font-semibold">Type</legend>
              {(
                [
                  ["university", "Universities (4-year, grants graduate degrees)"],
                  ["college", "Colleges (4-year or community colleges)"],
                ] as const
              ).map(([t, label]) => (
                <label key={t} className="flex items-center gap-2 text-sm">
                  <Checkbox checked={types.includes(t)} onCheckedChange={() => setTypes((l) => toggle(l, t))} />
                  {label}
                </label>
              ))}
            </fieldset>
            <fieldset className="space-y-2">
              <legend className="text-sm font-semibold">Kind of school</legend>
              {CONTROLS.map((c) => (
                <label key={c} className="flex items-center gap-2 text-sm">
                  <Checkbox checked={controls.includes(c)} onCheckedChange={() => setControls((l) => toggle(l, c))} />
                  {CONTROL_LABELS[c]}
                </label>
              ))}
              <label className="flex items-center gap-2 text-sm">
                <Checkbox checked={hbcuOnly} onCheckedChange={(v) => setHbcuOnly(v === true)} />
                HBCUs only
              </label>
            </fieldset>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field>
              <FieldLabel htmlFor="sc-min">Undergrads at least</FieldLabel>
              <Input id="sc-min" type="number" inputMode="numeric" min={0} step={500} value={minSize} onChange={(e) => setMinSize(e.target.value)} />
            </Field>
            <Field>
              <FieldLabel htmlFor="sc-priority">Priority for the new ones</FieldLabel>
              <Select value={priority} onValueChange={setPriority}>
                <SelectTrigger id="sc-priority" className="w-full">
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
          </div>

          <div className={cn("rounded-2xl bg-black/25 p-4 text-sm transition-opacity", previewing && "opacity-60")} aria-live="polite">
            {!preview ? (
              <p className="text-muted-foreground">Counting…</p>
            ) : !preview.ok ? (
              <p className="text-destructive">{preview.error}</p>
            ) : (
              <>
                <p>
                  <span className="font-mono text-lg text-primary">{fmt.format(preview.matching)}</span> match ·{" "}
                  <span className="font-mono">{fmt.format(preview.alreadyAdded)}</span> already in your list ·{" "}
                  <span className="font-mono">{fmt.format(fresh)}</span> new
                </p>
                {preview.sample.length > 0 && (
                  <ul className="mt-2 space-y-0.5 text-xs text-muted-foreground">
                    {preview.sample.map((s) => (
                      <li key={`${s.name}|${s.state}`} className="truncate">
                        <span className="text-foreground/90">{s.name}</span> · {s.city}, {s.state}
                        {s.size ? ` · ${fmt.format(s.size)} undergrads` : ""}
                      </li>
                    ))}
                    {fresh > preview.sample.length && <li>…and {fmt.format(fresh - preview.sample.length)} more</li>}
                  </ul>
                )}
              </>
            )}
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            disabled={!preview?.ok || fresh === 0 || importing || previewing}
            onClick={() =>
              startImport(async () => {
                const res = await importScorecard(filters, Number(priority));
                if (!res.ok) return void toast.error(res.error);
                toast.success(`Imported ${fmt.format(res.added)} ${res.added === 1 ? "college" : "colleges"}`);
                onClose();
              })
            }
          >
            {importing && <Loader2Icon className="animate-spin" />}
            Import {fresh ? fmt.format(fresh) : ""} {fresh === 1 ? "college" : "colleges"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
