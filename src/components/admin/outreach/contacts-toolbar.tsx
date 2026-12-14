"use client";

import { FileUpIcon, PlusIcon } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import type { InstitutionType } from "@/lib/outreach/constants";

import { ContactDialog, emptyContact } from "./contact-dialog";
import { ContactsImportDialog } from "./contacts-import-dialog";

/** Import the researched contacts CSV; add one by hand when an institution is selected. */
export function ContactsToolbar({ institution }: { institution: { id: string; name: string; type: InstitutionType } | null }) {
  const [open, setOpen] = useState<"add" | "csv" | null>(null);
  return (
    <div className="flex flex-wrap gap-2">
      <Button variant="outline" onClick={() => setOpen("csv")}>
        <FileUpIcon /> Import contacts CSV
      </Button>
      {institution && (
        <Button onClick={() => setOpen("add")}>
          <PlusIcon /> Add contact
        </Button>
      )}
      {open === "csv" && <ContactsImportDialog onClose={() => setOpen(null)} />}
      {open === "add" && institution && (
        <ContactDialog institution={institution} initial={emptyContact(institution.type)} onClose={() => setOpen(null)} />
      )}
    </div>
  );
}
