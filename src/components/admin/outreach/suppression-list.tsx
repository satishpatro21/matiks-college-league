"use client";

import { Loader2Icon, PlusIcon, Trash2Icon } from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import { addSuppression, removeSuppression } from "@/app/admin/(panel)/outreach/contacts/actions";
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
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { SUPPRESSION_REASON_LABELS, SUPPRESSION_REASONS, type SuppressionReason } from "@/lib/outreach/constants";

type Row = { id: string; value: string; reason: string; note: string | null; created_at: string };

/** Add an email or handle by hand; remove one only if it was added by mistake. */
export function SuppressionList({ rows, isWriter }: { rows: Row[]; isWriter: boolean }) {
  const [value, setValue] = useState("");
  const [reason, setReason] = useState<SuppressionReason>("opted_out");
  const [removing, setRemoving] = useState<Row | null>(null);
  const [pending, startTransition] = useTransition();

  return (
    <div className="space-y-3">
      {isWriter && (
        <form
          className="flex flex-col gap-2 sm:flex-row"
          onSubmit={(e) => {
            e.preventDefault();
            startTransition(async () => {
              const res = await addSuppression({ value, reason });
              if (!res.ok) return void toast.error(res.error);
              toast.success(`${value.trim()} won't be contacted`);
              setValue("");
            });
          }}
        >
          <Input value={value} onChange={(e) => setValue(e.target.value)} placeholder="Email or handle, e.g. name@college.edu or @handle" aria-label="Email or handle" className="flex-1" />
          <Select value={reason} onValueChange={(r) => setReason(r as SuppressionReason)}>
            <SelectTrigger aria-label="Reason" className="sm:w-48">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {SUPPRESSION_REASONS.map((r) => (
                <SelectItem key={r} value={r}>
                  {SUPPRESSION_REASON_LABELS[r]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button type="submit" disabled={pending || value.trim().length < 3}>
            {pending ? <Loader2Icon className="animate-spin" /> : <PlusIcon />} Add
          </Button>
        </form>
      )}
      {rows.length === 0 ? (
        <p className="px-1 py-6 text-center text-sm text-muted-foreground">Nobody on the list yet.</p>
      ) : (
        <ul className="space-y-1.5">
          {rows.map((r) => (
            <li key={r.id} className="glass-surface flex flex-wrap items-center gap-x-4 gap-y-1 rounded-2xl px-4 py-2.5">
              <span className="min-w-0 flex-1 truncate font-mono text-sm">{r.value}</span>
              <span className="text-xs text-muted-foreground">
                {SUPPRESSION_REASON_LABELS[r.reason as SuppressionReason] ?? r.reason} ·{" "}
                {new Date(r.created_at).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
              </span>
              {isWriter && (
                <Button variant="ghost" size="icon" className="size-8" aria-label={`Remove ${r.value}`} onClick={() => setRemoving(r)}>
                  <Trash2Icon />
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}

      <AlertDialog open={!!removing} onOpenChange={(o) => !o && setRemoving(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove {removing?.value}?</AlertDialogTitle>
            <AlertDialogDescription>
              Only if it was added by mistake. If they asked not to be contacted, keep them on the list.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() => {
                const r = removing!;
                setRemoving(null);
                startTransition(async () => {
                  const res = await removeSuppression(r.id);
                  if (!res.ok) toast.error(res.error);
                });
              }}
            >
              Remove
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
