"use client";

import { FileUpIcon, LandmarkIcon, PlusIcon } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";

import { CsvImportDialog } from "./csv-import-dialog";
import { EMPTY_INSTITUTION, InstitutionDialog } from "./institution-dialog";
import { ScorecardImportDialog } from "./scorecard-import-dialog";

/** Add one institution, import a CSV, or import US colleges from the College Scorecard (writers only). */
export function OutreachToolbar() {
  const [open, setOpen] = useState<"add" | "csv" | "scorecard" | null>(null);
  const close = () => setOpen(null);
  return (
    <div className="flex flex-wrap gap-2">
      <Button variant="outline" onClick={() => setOpen("scorecard")}>
        <LandmarkIcon /> Import US colleges
      </Button>
      <Button variant="outline" onClick={() => setOpen("csv")}>
        <FileUpIcon /> Import CSV
      </Button>
      <Button onClick={() => setOpen("add")}>
        <PlusIcon /> Add
      </Button>
      {open === "add" && <InstitutionDialog initial={EMPTY_INSTITUTION} onClose={close} />}
      {open === "csv" && <CsvImportDialog onClose={close} />}
      {open === "scorecard" && <ScorecardImportDialog onClose={close} />}
    </div>
  );
}
