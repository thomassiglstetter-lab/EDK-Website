import { NextRequest, NextResponse } from "next/server";
import fs from "fs/promises";
import path from "path";
import nodemailer from "nodemailer";
import { getSiteData, setSiteData } from "@/lib/supabase";
import { requireAdmin } from "@/lib/auth";
import {
  checkRateLimit,
  escapeHtml,
  getClientIp,
  isValidEmail,
  sanitizeHeaderValue,
} from "@/lib/security";
import type { ApplicationStatus, JobApplication, VolunteerJob } from "@/lib/jobs";

export const dynamic = "force-dynamic";

async function getApplications(): Promise<JobApplication[]> {
  try {
    const fromDb = await getSiteData<JobApplication[] | null>("job_applications", null);
    if (fromDb !== null && Array.isArray(fromDb)) {
      return fromDb;
    }
  } catch {}
  return [];
}

async function getJobs(): Promise<VolunteerJob[]> {
  try {
    const fromDb = await getSiteData<VolunteerJob[] | null>("volunteer_jobs", null);
    if (fromDb !== null && Array.isArray(fromDb)) {
      return fromDb;
    }
  } catch {}
  try {
    const raw = await fs.readFile(path.join(process.cwd(), "src", "data", "jobs.json"), "utf8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

// POST: public volunteer application submission (rate-limited, validated, SMTP-notified)
export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  if (!checkRateLimit(`job-apply:${ip}`, 5, 15 * 60 * 1000)) {
    return NextResponse.json(
      { error: "Zu viele Bewerbungen in kurzer Zeit. Bitte warte kurz und versuche es erneut." },
      { status: 429 }
    );
  }

  try {
    const body = await req.json();
    const jobId = typeof body.jobId === "string" ? body.jobId.trim() : "initiativ";
    const name = sanitizeHeaderValue(typeof body.name === "string" ? body.name : "", 120);
    const email = typeof body.email === "string" ? body.email.trim().slice(0, 254) : "";
    const phone = sanitizeHeaderValue(typeof body.phone === "string" ? body.phone : "", 40);
    const availability = sanitizeHeaderValue(
      typeof body.availability === "string" ? body.availability : "",
      140
    );
    const message = typeof body.message === "string" ? body.message.trim().slice(0, 4000) : "";

    if (!name) {
      return NextResponse.json({ error: "Bitte deinen Namen angeben." }, { status: 400 });
    }
    if (!isValidEmail(email)) {
      return NextResponse.json({ error: "Bitte eine gültige E-Mail-Adresse angeben." }, { status: 400 });
    }
    if (!message) {
      return NextResponse.json(
        { error: "Bitte kurz schreiben, wie du dich einbringen möchtest." },
        { status: 400 }
      );
    }

    const jobs = await getJobs();
    const matchedJob = jobId !== "initiativ" ? jobs.find((j) => j.id === jobId) : undefined;
    const jobTitle = matchedJob ? matchedJob.title : "Initiativbewerbung (Freiwilliges Engagement)";

    const contactSettings = await getSiteData<any>("contact_settings", null);
    const targetEmail =
      matchedJob?.contactEmail && isValidEmail(matchedJob.contactEmail)
        ? matchedJob.contactEmail
        : contactSettings?.generalEmail || "kontakt@handballeintracht.de";

    const application: JobApplication = {
      id: `app-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      jobId: matchedJob ? matchedJob.id : "initiativ",
      jobTitle,
      name,
      email,
      phone: phone || undefined,
      availability: availability || undefined,
      message,
      status: "neu",
      read: false,
      mailSent: false,
      createdAt: new Date().toISOString(),
    };

    const smtp = contactSettings?.smtp;
    const isSmtpConfigured = Boolean(smtp?.host && smtp?.user && smtp?.password);

    if (isSmtpConfigured) {
      try {
        const transporter = nodemailer.createTransport({
          host: String(smtp.host).trim(),
          port: Number(smtp.port) || 587,
          secure: Boolean(smtp.secure),
          auth: {
            user: String(smtp.user).trim(),
            pass: String(smtp.password).trim(),
          },
          tls: {
            minVersion: "TLSv1.2",
            rejectUnauthorized: true,
          },
        });

        const fromName = sanitizeHeaderValue(smtp.fromName || "Eintracht Dachau-Karlsfeld", 120);
        const fromAddress = String(smtp.fromEmail || smtp.user).trim();
        const htmlName = escapeHtml(name);
        const htmlEmail = escapeHtml(email);
        const htmlPhone = escapeHtml(phone || "–");
        const htmlAvail = escapeHtml(availability || "–");
        const htmlJobTitle = escapeHtml(jobTitle);
        const htmlMessage = escapeHtml(message);

        await transporter.sendMail({
          from: { name: fromName, address: fromAddress },
          to: targetEmail,
          replyTo: { name, address: email },
          subject: `[Stellenbörse] Neue Bewerbung: ${jobTitle} – ${name}`,
          text: `Neue Bewerbung über die Stellenbörse\n\nStelle: ${jobTitle}\nName: ${name}\nE-Mail: ${email}\nTelefon: ${phone || "–"}\nVerfügbarkeit: ${availability || "–"}\n\nNachricht:\n${message}`,
          html: `
            <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; background: #0c111a; color: #f8fafc; border-radius: 16px; overflow: hidden; border: 1px solid #1e293b;">
              <div style="background: linear-gradient(135deg, #0ea5e9 0%, #991636 100%); padding: 24px; text-align: center;">
                <h1 style="margin: 0; font-size: 20px; color: #fff;">Neue Bewerbung – Freiwilliges Engagement</h1>
                <p style="margin: 6px 0 0 0; font-size: 13px; color: #e2e8f0;">${htmlJobTitle}</p>
              </div>
              <div style="padding: 24px;">
                <table style="width: 100%; font-size: 14px; border-collapse: collapse; margin-bottom: 18px;">
                  <tr><td style="color: #94a3b8; padding: 5px 0; width: 120px;">Name:</td><td style="color: #fff; font-weight: 600;">${htmlName}</td></tr>
                  <tr><td style="color: #94a3b8; padding: 5px 0;">E-Mail:</td><td><a href="mailto:${htmlEmail}" style="color: #38bdf8;">${htmlEmail}</a></td></tr>
                  <tr><td style="color: #94a3b8; padding: 5px 0;">Telefon:</td><td style="color: #e2e8f0;">${htmlPhone}</td></tr>
                  <tr><td style="color: #94a3b8; padding: 5px 0;">Verfügbarkeit:</td><td style="color: #e2e8f0;">${htmlAvail}</td></tr>
                </table>
                <div style="background: rgba(255,255,255,0.04); border-left: 3px solid #0ea5e9; padding: 14px; border-radius: 0 8px 8px 0; white-space: pre-wrap; font-size: 14px; line-height: 1.6;">${htmlMessage}</div>
              </div>
            </div>
          `,
        });

        try {
          await transporter.sendMail({
            from: { name: fromName, address: fromAddress },
            to: email,
            subject: `Vielen Dank für dein Interesse: ${jobTitle}`,
            text: `Hallo ${name},\n\nvielen Dank für deine Bewerbung auf "${jobTitle}" bei der Eintracht Dachau-Karlsfeld Handball!\nWir haben deine Nachricht erhalten und melden uns zeitnah bei dir.\n\nSportliche Grüße,\nEintracht Dachau-Karlsfeld Handball`,
          });
        } catch (confirmErr) {
          console.warn("Application confirmation mail failed (non-blocking):", confirmErr);
        }

        application.mailSent = true;
      } catch (mailErr) {
        console.error("Application SMTP error:", mailErr);
        application.mailSent = false;
      }
    }

    const apps = await getApplications();
    apps.unshift(application);
    await setSiteData("job_applications", apps);

    return NextResponse.json({
      success: true,
      mailSent: application.mailSent,
      message: "Vielen Dank! Deine Bewerbung ist erfolgreich bei uns eingegangen.",
    });
  } catch (err) {
    console.error("POST /api/jobs/apply error:", err);
    return NextResponse.json({ error: "Fehler beim Übermitteln der Bewerbung." }, { status: 500 });
  }
}

// PUT: update application status / read state (admin only)
export async function PUT(req: NextRequest) {
  const authError = requireAdmin(req);
  if (authError) return authError;

  try {
    const body = await req.json();
    const id = typeof body.id === "string" ? body.id.trim() : "";
    if (!id) return NextResponse.json({ error: "ID fehlt." }, { status: 400 });

    const apps = await getApplications();
    const idx = apps.findIndex((a) => a.id === id);
    if (idx === -1) return NextResponse.json({ error: "Bewerbung nicht gefunden." }, { status: 404 });

    const allowedStatuses: ApplicationStatus[] = ["neu", "kontaktiert", "eingeladen", "erledigt"];
    apps[idx] = {
      ...apps[idx],
      read: body.read !== undefined ? Boolean(body.read) : apps[idx].read,
      status:
        body.status !== undefined && allowedStatuses.includes(body.status)
          ? (body.status as ApplicationStatus)
          : apps[idx].status,
    };

    await setSiteData("job_applications", apps);
    return NextResponse.json({ success: true, application: apps[idx], applications: apps });
  } catch (err) {
    console.error("PUT /api/jobs/apply error:", err);
    return NextResponse.json({ error: "Ungültige Anfrage." }, { status: 400 });
  }
}

// DELETE: delete application (admin only)
export async function DELETE(req: NextRequest) {
  const authError = requireAdmin(req);
  if (authError) return authError;

  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    if (!id) return NextResponse.json({ error: "ID fehlt." }, { status: 400 });

    const apps = await getApplications();
    const filtered = apps.filter((a) => a.id !== id);
    await setSiteData("job_applications", filtered);
    return NextResponse.json({ success: true, applications: filtered });
  } catch (err) {
    console.error("DELETE /api/jobs/apply error:", err);
    return NextResponse.json({ error: "Ungültige Anfrage." }, { status: 400 });
  }
}
