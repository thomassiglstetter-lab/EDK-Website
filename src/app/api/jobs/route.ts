import { NextRequest, NextResponse } from "next/server";
import fs from "fs/promises";
import path from "path";
import { getSiteData, setSiteData } from "@/lib/supabase";
import { isAdminAuthenticated, requireAdmin } from "@/lib/auth";
import { isValidEmail } from "@/lib/security";
import type { JobApplication, JobCategory, JobStatus, VolunteerJob } from "@/lib/jobs";

const DATA_FILE = path.join(process.cwd(), "src", "data", "jobs.json");

export const dynamic = "force-dynamic";
export const revalidate = 0;

async function getJobs(): Promise<VolunteerJob[]> {
  try {
    const fromDb = await getSiteData<VolunteerJob[] | null>("volunteer_jobs", null);
    if (fromDb !== null && Array.isArray(fromDb)) {
      return fromDb;
    }
  } catch (err) {
    console.warn("Could not read volunteer_jobs from Supabase:", err);
  }

  try {
    const raw = await fs.readFile(DATA_FILE, "utf8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function saveJobs(jobs: VolunteerJob[]): Promise<boolean> {
  const dbSaved = await setSiteData("volunteer_jobs", jobs);
  if (!process.env.VERCEL) {
    try {
      await fs.writeFile(DATA_FILE, JSON.stringify(jobs, null, 2), "utf8");
    } catch {}
  }
  return dbSaved;
}

async function getApplications(): Promise<JobApplication[]> {
  try {
    const fromDb = await getSiteData<JobApplication[] | null>("job_applications", null);
    if (fromDb !== null && Array.isArray(fromDb)) {
      return fromDb;
    }
  } catch {}
  return [];
}

function normalizeStringList(val: unknown): string[] {
  if (Array.isArray(val)) {
    return val.map((v) => String(v || "").trim()).filter(Boolean).slice(0, 20);
  }
  if (typeof val === "string") {
    return val
      .split("\n")
      .map((s) => s.replace(/^[-•*]\s*/, "").trim())
      .filter(Boolean)
      .slice(0, 20);
  }
  return [];
}

// GET: public sees only open jobs; authenticated admin sees all jobs + applications
export async function GET(req: NextRequest) {
  const jobs = await getJobs();
  const headers = { "Cache-Control": "no-store, no-cache, must-revalidate" };

  if (!isAdminAuthenticated(req)) {
    const publicJobs = jobs
      .filter((j) => j.status === "open")
      .map(({ contactEmail: _omit, ...rest }) => rest);
    return NextResponse.json({ jobs: publicJobs }, { headers });
  }

  const applications = await getApplications();
  return NextResponse.json({ jobs, applications }, { headers });
}

// POST: create new volunteer job (admin only)
export async function POST(req: NextRequest) {
  const authError = requireAdmin(req);
  if (authError) return authError;

  try {
    const body = await req.json();
    const title = typeof body.title === "string" ? body.title.trim() : "";
    const summary = typeof body.summary === "string" ? body.summary.trim() : "";

    if (!title || !summary) {
      return NextResponse.json(
        { error: "Titel und Kurzbeschreibung sind erforderlich." },
        { status: 400 }
      );
    }

    const contactEmail =
      typeof body.contactEmail === "string" && body.contactEmail.trim()
        ? body.contactEmail.trim()
        : "";
    if (contactEmail && !isValidEmail(contactEmail)) {
      return NextResponse.json(
        { error: "Bitte eine gültige Kontakt-E-Mail angeben." },
        { status: 400 }
      );
    }

    const jobs = await getJobs();
    const newJob: VolunteerJob = {
      id: `job-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: title.slice(0, 140),
      category: (body.category as JobCategory) || "Organisation & Events",
      commitment: (typeof body.commitment === "string" ? body.commitment.trim() : "Flexibel nach Absprache").slice(0, 80),
      location: (typeof body.location === "string" ? body.location.trim() : "Dachau & Karlsfeld").slice(0, 100),
      summary: summary.slice(0, 1000),
      tasks: normalizeStringList(body.tasks),
      benefits: normalizeStringList(body.benefits),
      requirements: normalizeStringList(body.requirements),
      contactEmail,
      status: (["open", "paused", "filled"].includes(body.status) ? body.status : "open") as JobStatus,
      createdAt: new Date().toISOString(),
    };

    jobs.unshift(newJob);
    const saved = await saveJobs(jobs);
    if (!saved) {
      return NextResponse.json({ error: "Fehler beim Speichern in der Datenbank." }, { status: 500 });
    }

    return NextResponse.json(newJob, { status: 201 });
  } catch (err) {
    console.error("POST /api/jobs error:", err);
    return NextResponse.json({ error: "Ungültige Anfrage." }, { status: 400 });
  }
}

// PUT: update existing volunteer job (admin only)
export async function PUT(req: NextRequest) {
  const authError = requireAdmin(req);
  if (authError) return authError;

  try {
    const body = await req.json();
    const id = typeof body.id === "string" ? body.id.trim() : "";
    if (!id) {
      return NextResponse.json({ error: "Stellen-ID fehlt." }, { status: 400 });
    }

    const jobs = await getJobs();
    const idx = jobs.findIndex((j) => j.id === id);
    if (idx === -1) {
      return NextResponse.json({ error: "Stelle nicht gefunden." }, { status: 404 });
    }

    const current = jobs[idx];
    const contactEmail =
      body.contactEmail !== undefined
        ? String(body.contactEmail || "").trim()
        : current.contactEmail || "";
    if (contactEmail && !isValidEmail(contactEmail)) {
      return NextResponse.json(
        { error: "Bitte eine gültige Kontakt-E-Mail angeben." },
        { status: 400 }
      );
    }

    const updated: VolunteerJob = {
      ...current,
      title: body.title !== undefined ? String(body.title).trim().slice(0, 140) : current.title,
      category: body.category !== undefined ? (body.category as JobCategory) : current.category,
      commitment: body.commitment !== undefined ? String(body.commitment).trim().slice(0, 80) : current.commitment,
      location: body.location !== undefined ? String(body.location).trim().slice(0, 100) : current.location,
      summary: body.summary !== undefined ? String(body.summary).trim().slice(0, 1000) : current.summary,
      tasks: body.tasks !== undefined ? normalizeStringList(body.tasks) : current.tasks,
      benefits: body.benefits !== undefined ? normalizeStringList(body.benefits) : current.benefits,
      requirements: body.requirements !== undefined ? normalizeStringList(body.requirements) : current.requirements,
      contactEmail,
      status:
        body.status !== undefined && ["open", "paused", "filled"].includes(body.status)
          ? (body.status as JobStatus)
          : current.status,
    };

    jobs[idx] = updated;
    const saved = await saveJobs(jobs);
    if (!saved) {
      return NextResponse.json({ error: "Fehler beim Speichern in der Datenbank." }, { status: 500 });
    }

    return NextResponse.json(updated);
  } catch (err) {
    console.error("PUT /api/jobs error:", err);
    return NextResponse.json({ error: "Ungültige Anfrage." }, { status: 400 });
  }
}

// DELETE: delete volunteer job (admin only)
export async function DELETE(req: NextRequest) {
  const authError = requireAdmin(req);
  if (authError) return authError;

  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json({ error: "Stellen-ID fehlt." }, { status: 400 });
    }

    const jobs = await getJobs();
    const filtered = jobs.filter((j) => j.id !== id);
    if (filtered.length === jobs.length) {
      return NextResponse.json({ error: "Stelle nicht gefunden." }, { status: 404 });
    }

    const saved = await saveJobs(filtered);
    if (!saved) {
      return NextResponse.json({ error: "Fehler beim Löschen in der Datenbank." }, { status: 500 });
    }

    return NextResponse.json({ success: true, deletedId: id });
  } catch (err) {
    console.error("DELETE /api/jobs error:", err);
    return NextResponse.json({ error: "Ungültige Anfrage." }, { status: 400 });
  }
}
