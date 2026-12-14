import Link from "next/link";

import { cn } from "@/lib/utils";

const TABS = [
  { key: "institutions", href: "/admin/outreach", label: "Institutions" },
  { key: "contacts", href: "/admin/outreach/contacts", label: "Contacts" },
  { key: "messages", href: "/admin/outreach/messages", label: "Messages" },
  { key: "suppression", href: "/admin/outreach/suppression", label: "Do not contact" },
  { key: "settings", href: "/admin/outreach/settings", label: "Settings" },
] as const;

/** Outreach sub-navigation; Contacts shows how many wait for review. */
export function OutreachTabs({ active, toReview = 0 }: { active: (typeof TABS)[number]["key"]; toReview?: number }) {
  return (
    <nav aria-label="Outreach" className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-0.5">
      {TABS.map((t) => {
        const on = t.key === active;
        return (
          <Link
            key={t.key}
            href={t.key === "contacts" && toReview > 0 ? `${t.href}?status=pending_review` : t.href}
            aria-current={on ? "page" : undefined}
            className={cn(
              "inline-flex h-9 shrink-0 items-center gap-2 rounded-full px-3.5 text-sm font-semibold transition-colors",
              on ? "bg-foreground text-background" : "bg-white/6 text-foreground/85 hover:bg-white/10",
            )}
          >
            {t.label}
            {t.key === "contacts" && toReview > 0 && (
              <span className={cn("rounded-full px-1.5 font-mono text-xs", on ? "bg-background/15" : "bg-status-pending text-status-pending-fg")}>
                {toReview} to review
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}
