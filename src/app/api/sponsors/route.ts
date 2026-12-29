import { NextRequest, NextResponse } from "next/server";
import fs from "fs/promises";
import path from "path";

import { getSiteData, setSiteData } from "@/lib/supabase";
import { requireAdmin } from "@/lib/auth";
import { safeHref } from "@/lib/security";

const DATA_FILE = path.join(process.cwd(), "src", "data", "sponsors.json");

export type SponsorTier = "gold" | "silver" | "partner" | "none";

export interface Sponsor {
  id: string;
  name: string;
  tier: SponsorTier;
  url?: string;
  logo?: string;
  fit?: "cover" | "contain";
  scale?: number;
  bg?: "white" | "dark" | "transparent";
}

async function getSponsors(): Promise<Sponsor[]> {
  // 1. Try reading from Supabase site_data
  try {
    const fromDb = await getSiteData<Sponsor[] | null>("sponsors", null);
    if (fromDb !== null && Array.isArray(fromDb)) {
      return fromDb;
    }
  } catch (err) {
    console.warn("Could not read sponsors from Supabase, falling back to local file:", err);
  }

  // 2. Fallback to bundled src/data/sponsors.json only if DB has never been initialized
  try {
    const raw = await fs.readFile(DATA_FILE, "utf8");
    return JSON.parse(raw);
  } catch (err) {
    console.error("Error reading sponsors.json:", err);
    return [];
  }
}

async function saveSponsors(sponsors: Sponsor[]): Promise<boolean> {
  // 1. Save to Supabase (persistent on Vercel)
  const dbSaved = await setSiteData("sponsors", sponsors);

  // 2. Also try writing to local file if writable (local dev or backup)
  try {
    await fs.writeFile(DATA_FILE, JSON.stringify(sponsors, null, 2), "utf8");
  } catch {
    // Expected on Vercel serverless read-only filesystem
  }

  return dbSaved;
}

export const dynamic = "force-dynamic";
export const revalidate = 0;

// GET: list all sponsors
export async function GET() {
  const sponsors = await getSponsors();
  return NextResponse.json(sponsors, {
    headers: {
      "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
      Pragma: "no-cache",
      Expires: "0",
    },
  });
}

// POST: create new sponsor
export async function POST(req: NextRequest) {
  const authError = requireAdmin(req);
  if (authError) return authError;
  try {
    const body = await req.json();
    const { name, tier, url, logo, fit, scale, bg } = body;

    if (!name) {
      return NextResponse.json(
        { error: "Unternehmensname ist erforderlich." },
        { status: 400 }
      );
    }

    const sponsors = await getSponsors();

    const newSponsor: Sponsor = {
      id: "sp-" + Date.now().toString(),
      name: name.trim(),
      tier: (tier as SponsorTier) || "none",
      url: url ? safeHref(url.trim(), "") : "",
      logo: logo ? safeHref(logo.trim(), "") : "",
      fit: fit || "contain",
      scale: typeof scale === "number" ? scale : 1.0,
      bg: bg === "white" ? "white" : "transparent",
    };

    sponsors.push(newSponsor);
    await saveSponsors(sponsors);

    return NextResponse.json(newSponsor, { status: 201 });
  } catch (err) {
    console.error("POST /api/sponsors error:", err);
    return NextResponse.json({ error: "Sponsor konnte nicht hinzugefügt werden." }, { status: 500 });
  }
}

// PUT: update existing sponsor
export async function PUT(req: NextRequest) {
  const authError = requireAdmin(req);
  if (authError) return authError;
  try {
    const body = await req.json();
    const { id, name, tier, url, logo, fit, scale, bg } = body;

    if (!id) {
      return NextResponse.json({ error: "Sponsor-ID fehlt." }, { status: 400 });
    }

    const sponsors = await getSponsors();
    const index = sponsors.findIndex((s) => s.id === id);

    if (index === -1) {
      return NextResponse.json({ error: "Sponsor nicht gefunden." }, { status: 404 });
    }

    const updated: Sponsor = {
      ...sponsors[index],
      name: name !== undefined ? name.trim() : sponsors[index].name,
      tier: tier !== undefined ? tier : sponsors[index].tier,
      url: url !== undefined ? safeHref(url.trim(), "") : sponsors[index].url,
      logo: logo !== undefined ? safeHref(logo.trim(), "") : sponsors[index].logo,
      fit: fit !== undefined ? fit : sponsors[index].fit || "contain",
      scale: scale !== undefined ? scale : sponsors[index].scale || 1.0,
      bg: bg !== undefined ? bg : sponsors[index].bg || "transparent",
    };

    sponsors[index] = updated;
    await saveSponsors(sponsors);

    return NextResponse.json(updated);
  } catch (err) {
    console.error("PUT /api/sponsors error:", err);
    return NextResponse.json({ error: "Sponsor konnte nicht aktualisiert werden." }, { status: 500 });
  }
}

// DELETE: delete sponsor
export async function DELETE(req: NextRequest) {
  const authError = requireAdmin(req);
  if (authError) return authError;
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ error: "Sponsor-ID fehlt." }, { status: 400 });
    }

    const sponsors = await getSponsors();
    const filtered = sponsors.filter((s) => s.id !== id);

    await saveSponsors(filtered);
    return NextResponse.json({ success: true, deletedId: id });
  } catch (err) {
    console.error("DELETE /api/sponsors error:", err);
    return NextResponse.json({ error: "Sponsor konnte nicht gelöscht werden." }, { status: 500 });
  }
}
