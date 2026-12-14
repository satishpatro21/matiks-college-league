"use client";

import { XIcon } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useTransition } from "react";

import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { INSTITUTION_STATUSES, INSTITUTION_TYPES, PRIORITY_LABELS, STATUS_LABELS, TYPE_LABELS } from "@/lib/outreach/constants";
import { cn } from "@/lib/utils";

const ALL = "all";
const KEYS = ["country", "state", "type", "priority", "status"] as const;

/** Filter menus synced to the URL (?country=US&state=CA…); changing one goes back to page 1. */
export function OutreachFilters({ countries, states }: { countries: { value: string; label: string }[]; states: string[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [pending, startTransition] = useTransition();

  function set(key: (typeof KEYS)[number], value: string) {
    const next = new URLSearchParams(params.toString());
    if (value === ALL) next.delete(key);
    else next.set(key, value);
    if (key === "country") next.delete("state");
    next.delete("page");
    startTransition(() => router.replace(`${pathname}${next.size ? `?${next}` : ""}`, { scroll: false }));
  }

  const active = KEYS.some((k) => params.get(k));
  const menus: { key: (typeof KEYS)[number]; label: string; all: string; options: { value: string; label: string }[] }[] = [
    { key: "country", label: "Country", all: "All countries", options: countries },
    { key: "state", label: "State", all: "All states", options: states.map((s) => ({ value: s, label: s })) },
    { key: "type", label: "Type", all: "All types", options: INSTITUTION_TYPES.map((t) => ({ value: t, label: TYPE_LABELS[t] })) },
    { key: "priority", label: "Priority", all: "All priorities", options: ([1, 2, 3] as const).map((p) => ({ value: String(p), label: PRIORITY_LABELS[p] })) },
    { key: "status", label: "Status", all: "All statuses", options: INSTITUTION_STATUSES.map((s) => ({ value: s, label: STATUS_LABELS[s] })) },
  ];

  return (
    <div className={cn("flex flex-wrap items-center gap-2 transition-opacity", pending && "opacity-60")}>
      {menus.map((m) => {
        const value = params.get(m.key) ?? ALL;
        return (
          <Select key={m.key} value={value} onValueChange={(v) => set(m.key, v)} disabled={m.options.length === 0}>
            <SelectTrigger aria-label={m.label} className={cn("h-9 min-w-28 rounded-full", value !== ALL && "bg-white/12 font-semibold")}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>{m.all}</SelectItem>
              {m.options.map((o) => (
                <SelectItem key={o.value} value={o.value}>
                  {o.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        );
      })}
      {active && (
        <Button
          variant="ghost"
          size="sm"
          className="h-9 rounded-full"
          onClick={() => {
            const next = new URLSearchParams(params.toString());
            for (const k of KEYS) next.delete(k);
            next.delete("page");
            startTransition(() => router.replace(`${pathname}${next.size ? `?${next}` : ""}`, { scroll: false }));
          }}
        >
          <XIcon /> Clear
        </Button>
      )}
    </div>
  );
}
