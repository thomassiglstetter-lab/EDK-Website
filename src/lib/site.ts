/**
 * Canonical public site URL for SEO, Open Graph, sitemap, robots.txt, and JSON-LD.
 * Set NEXT_PUBLIC_SITE_URL in Vercel / .env.local when migrating to a custom domain
 * (e.g. https://handballeintracht.de).
 */
export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || "https://edk-website-nu.vercel.app"
).replace(/\/+$/, "");

export const CLUB_NAME = "Eintracht Dachau-Karlsfeld";
export const CLUB_EMAIL = "kontakt@handballeintracht.de";
export const CLUB_INSTAGRAM = "https://www.instagram.com/handballeintracht/";
