"use client";

import { XIcon } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useTransition } from "react";

import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";

const ALL = "all";

export type FilterMenu = { key: string; label: string; all: string; options: { value: string; label: string }[]; clears?: string[] };

/** Filter menus synced to the URL (?country=US&state=CA…); changing one goes back to page 1. */
export function OutreachFilters({ menus, extraKeys = [] }: { menus: FilterMenu[]; extraKeys?: string[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [pending, startTransition] = useTransition();
  const keys = [...menus.map((m) => m.key), ...extraKeys];

  function go(next: URLSearchParams) {
    next.delete("page");
    startTransition(() => router.replace(`${pathname}${next.size ? `?${next}` : ""}`, { scroll: false }));
  }

  function set(menu: FilterMenu, value: string) {
    const next = new URLSearchParams(params.toString());
    if (value === ALL) next.delete(menu.key);
    else next.set(menu.key, value);
    for (const k of menu.clears ?? []) next.delete(k);
    go(next);
  }

  const active = keys.some((k) => params.get(k));

  return (
    <div className={cn("flex flex-wrap items-center gap-2 transition-opacity", pending && "opacity-60")}>
      {menus.map((m) => {
        const value = params.get(m.key) ?? ALL;
        return (
          <Select key={m.key} value={value} onValueChange={(v) => set(m, v)} disabled={m.options.length === 0}>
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
            for (const k of keys) next.delete(k);
            go(next);
          }}
        >
          <XIcon /> Clear
        </Button>
      )}
    </div>
  );
}
