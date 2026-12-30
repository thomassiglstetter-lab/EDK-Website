import type { MetadataRoute } from "next";
import fs from "fs/promises";
import path from "path";
import { SITE_URL } from "@/lib/site";
import { getSiteData } from "@/lib/supabase";

interface MinimalTeam {
  slug: string;
}

interface MinimalNews {
  id: string;
}

async function loadTeams(): Promise<MinimalTeam[]> {
  try {
    const dbTeams = await getSiteData<MinimalTeam[] | null>("teams", null);
    if (Array.isArray(dbTeams) && dbTeams.length > 0) return dbTeams;
  } catch {}
  try {
    const raw = await fs.readFile(path.join(process.cwd(), "src", "data", "teams.json"), "utf8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function loadNews(): Promise<MinimalNews[]> {
  try {
    const dbNews = await getSiteData<MinimalNews[] | null>("news", null);
    if (Array.isArray(dbNews) && dbNews.length > 0) return dbNews;
  } catch {}
  try {
    const raw = await fs.readFile(path.join(process.cwd(), "src", "data", "news.json"), "utf8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${SITE_URL}/`, lastModified: now, changeFrequency: "daily", priority: 1.0 },
    { url: `${SITE_URL}/verein`, lastModified: now, changeFrequency: "monthly", priority: 0.9 },
    { url: `${SITE_URL}/hallen`, lastModified: now, changeFrequency: "monthly", priority: 0.85 },
    { url: `${SITE_URL}/engagement`, lastModified: now, changeFrequency: "weekly", priority: 0.85 },
    { url: `${SITE_URL}/news`, lastModified: now, changeFrequency: "weekly", priority: 0.85 },
    { url: `${SITE_URL}/impressum`, lastModified: now, changeFrequency: "yearly", priority: 0.3 },
    { url: `${SITE_URL}/datenschutz`, lastModified: now, changeFrequency: "yearly", priority: 0.3 },
  ];

  const [teams, news] = await Promise.all([loadTeams(), loadNews()]);

  const teamRoutes: MetadataRoute.Sitemap = teams
    .filter((t) => t?.slug)
    .flatMap((t) => [
      {
        url: `${SITE_URL}/teams/${encodeURIComponent(t.slug)}`,
        lastModified: now,
        changeFrequency: "weekly" as const,
        priority: 0.8,
      },
      {
        url: `${SITE_URL}/teams/${encodeURIComponent(t.slug)}/spielberichte`,
        lastModified: now,
        changeFrequency: "weekly" as const,
        priority: 0.65,
      },
    ]);

  const newsRoutes: MetadataRoute.Sitemap = news
    .filter((n) => n?.id)
    .map((n) => ({
      url: `${SITE_URL}/news/${encodeURIComponent(String(n.id))}`,
      lastModified: now,
      changeFrequency: "monthly" as const,
      priority: 0.7,
    }));

  return [...staticRoutes, ...teamRoutes, ...newsRoutes];
}
