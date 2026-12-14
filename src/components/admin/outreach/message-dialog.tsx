"use client";

import { Loader2Icon } from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import { saveMessage } from "@/app/admin/(panel)/outreach/messages/actions";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { CHANNEL_LABELS, measure } from "@/lib/outreach/messages";
import { cn } from "@/lib/utils";

import type { MessageRow } from "./messages-list";

/** Edit a draft (or an approved message, which goes back to draft). Live length counter for the channel. */
export function MessageDialog({ message, onClose }: { message: MessageRow; onClose: () => void }) {
  const [subject, setSubject] = useState(message.subject ?? "");
  const [body, setBody] = useState(message.body);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const size = measure(message.channel, body);
  const hasSubject = message.channel === "email" || message.channel === "contact_form";

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-2xl">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setError(null);
            start(async () => {
              const res = await saveMessage({ id: message.id, subject: hasSubject ? subject : null, body });
              if (!res.ok) return setError(res.error);
              toast.success("Saved as draft");
              onClose();
            });
          }}
        >
          <DialogHeader>
            <DialogTitle>Edit message</DialogTitle>
            <DialogDescription>
              {CHANNEL_LABELS[message.channel]} to {message.contact.name}. Only facts from their source page; one clear ask.
            </DialogDescription>
          </DialogHeader>
          <FieldGroup className="my-5">
            {hasSubject && (
              <Field>
                <FieldLabel htmlFor="m-subject">Subject</FieldLabel>
                <Input id="m-subject" value={subject} maxLength={200} onChange={(e) => setSubject(e.target.value)} />
              </Field>
            )}
            <Field>
              <div className="flex items-baseline justify-between">
                <FieldLabel htmlFor="m-body">Message</FieldLabel>
                <span className={cn("font-mono text-xs", size.over ? "font-semibold text-destructive" : "text-muted-foreground")}>
                  {size.used}/{size.max} {size.unit === "words" ? "words" : "characters"}
                </span>
              </div>
              <Textarea id="m-body" rows={message.channel === "email" ? 14 : 7} value={body} onChange={(e) => setBody(e.target.value)} />
            </Field>
            {message.channel === "email" && (
              <p className="text-xs text-muted-foreground">The postal address and &ldquo;Reply stop&rdquo; line are added automatically under every email.</p>
            )}
            {error && <FieldError>{error}</FieldError>}
          </FieldGroup>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={pending || body.trim().length < 10}>
              {pending && <Loader2Icon className="animate-spin" />} Save
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
