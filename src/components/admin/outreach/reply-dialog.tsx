"use client";

import { Loader2Icon } from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import { recordReply } from "@/app/admin/(panel)/outreach/messages/actions";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";

import type { MessageRow } from "./messages-list";

/** Log a reply: follow-ups stop. "Stop" / not interested also adds them to do-not-contact right away. */
export function ReplyDialog({ message, onClose }: { message: MessageRow; onClose: () => void }) {
  const [notes, setNotes] = useState("");
  const [optOut, setOptOut] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{message.contact.name} replied</DialogTitle>
          <DialogDescription>Follow-ups stop. Set the contact to Captain from the Contacts tab when they sign up.</DialogDescription>
        </DialogHeader>
        <FieldGroup className="my-4">
          <Field>
            <FieldLabel htmlFor="r-notes">What did they say?</FieldLabel>
            <Textarea id="r-notes" rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Interested, booked a call for Thursday" />
          </Field>
          <label className="flex items-start gap-2 text-sm">
            <Checkbox checked={optOut} onCheckedChange={(v) => setOptOut(v === true)} className="mt-0.5" />
            <span>They said &ldquo;stop&rdquo; or asked not to be contacted (adds them to Do not contact)</span>
          </label>
          {error && <FieldError>{error}</FieldError>}
        </FieldGroup>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            disabled={pending}
            variant={optOut ? "destructive" : "default"}
            onClick={() =>
              start(async () => {
                const res = await recordReply({ messageId: message.id, notes, optOut });
                if (!res.ok) return setError(res.error);
                toast.success(optOut ? "Reply saved · added to Do not contact" : "Reply saved");
                onClose();
              })
            }
          >
            {pending && <Loader2Icon className="animate-spin" />} Save reply
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
