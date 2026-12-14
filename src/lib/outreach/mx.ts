import "server-only";

import { resolveMx } from "node:dns/promises";

/**
 * Does the email's domain accept mail (has MX records)? true / false, or null when DNS didn't answer in time.
 * Results are cached per domain for one call site's batch.
 */
export function makeMxChecker(timeoutMs = 4000) {
  const cache = new Map<string, Promise<boolean | null>>();
  return (email: string): Promise<boolean | null> => {
    const domain = email.split("@")[1]?.toLowerCase();
    if (!domain) return Promise.resolve(false);
    let hit = cache.get(domain);
    if (!hit) {
      hit = Promise.race([
        resolveMx(domain).then(
          (records) => records.length > 0,
          (e: NodeJS.ErrnoException) => (e.code === "ENOTFOUND" || e.code === "ENODATA" ? false : null),
        ),
        new Promise<null>((resolve) => setTimeout(() => resolve(null), timeoutMs)),
      ]);
      cache.set(domain, hit);
    }
    return hit;
  };
}
