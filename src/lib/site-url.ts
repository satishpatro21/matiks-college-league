/**
 * Public site origin without a trailing slash: NEXT_PUBLIC_SITE_URL (set to the production domain in Vercel).
 * A value without a scheme gets https://; an invalid one (or none) falls back to Vercel's production URL, then
 * localhost, so a bad env var can't break the build (layout.tsx builds metadataBase from it).
 * On Vercel a localhost value is ignored, so a copied .env.local can never put localhost links on the live site.
 */
const ON_VERCEL = !!(process.env.VERCEL || process.env.VERCEL_ENV || process.env.NEXT_PUBLIC_VERCEL_ENV);
const PRODUCTION_FALLBACK = "https://matiks-college-league.vercel.app";

const isLocal = (host: string) => host === "localhost" || host === "127.0.0.1" || host === "0.0.0.0" || host.endsWith(".local");

function resolveSiteUrl(): string {
  const candidates = [
    process.env.NEXT_PUBLIC_SITE_URL,
    process.env.VERCEL_PROJECT_PRODUCTION_URL,
    process.env.NEXT_PUBLIC_VERCEL_PROJECT_PRODUCTION_URL,
    process.env.VERCEL_URL,
  ];
  for (const raw of candidates) {
    const value = raw?.trim();
    if (!value) continue;
    try {
      const url = new URL(/^https?:\/\//.test(value) ? value : `https://${value}`);
      if (isLocal(url.hostname)) {
        if (!ON_VERCEL) return url.origin;
        continue;
      }
      if (url.hostname.includes(".")) return url.origin;
    } catch {
      // Try the next one.
    }
  }
  return ON_VERCEL ? PRODUCTION_FALLBACK : "http://localhost:3000";
}

export const siteUrl = resolveSiteUrl();
