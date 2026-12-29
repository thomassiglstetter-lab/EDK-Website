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
  isSafePublicHost,
  isValidEmail,
  sanitizeHeaderValue,
} from "@/lib/security";

const CONTACT_FILE = path.join(process.cwd(), "src", "data", "contact.json");
const MESSAGES_FILE = path.join(process.cwd(), "src", "data", "contact-messages.json");

interface ContactCategory {
  id: string;
  name: string;
  email: string;
  description?: string;
  active?: boolean;
}

interface SmtpConfig {
  host: string;
  port: number;
  secure: boolean;
  user: string;
  password?: string;
  fromEmail: string;
  fromName: string;
}

interface ContactSettings {
  generalEmail: string;
  categories: ContactCategory[];
  smtp?: SmtpConfig;
}

export interface ContactMessage {
  id: string;
  createdAt: string;
  name: string;
  email: string;
  category: string;
  targetEmail: string;
  message: string;
  read: boolean;
  mailSent: boolean;
  sendError?: string;
}

async function getContactSettings(): Promise<ContactSettings> {
  try {
    const fromDb = await getSiteData<ContactSettings | null>("contact_settings", null);
    if (fromDb && Array.isArray(fromDb.categories)) {
      return fromDb;
    }
  } catch (err) {
    console.warn("Could not read contact_settings from Supabase:", err);
  }

  try {
    const raw = await fs.readFile(CONTACT_FILE, "utf8");
    return JSON.parse(raw);
  } catch (err) {
    console.error("Error reading contact.json:", err);
    return {
      generalEmail: "kontakt@handballeintracht.de",
      categories: [],
    };
  }
}

async function getMessages(): Promise<ContactMessage[]> {
  try {
    const fromDb = await getSiteData<ContactMessage[] | null>("contact_messages", null);
    if (fromDb !== null && Array.isArray(fromDb)) {
      return fromDb;
    }
  } catch (err) {
    console.warn("Could not read contact_messages from Supabase:", err);
  }

  try {
    const raw = await fs.readFile(MESSAGES_FILE, "utf8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function saveMessages(messages: ContactMessage[]): Promise<boolean> {
  const dbSaved = await setSiteData("contact_messages", messages);

  if (!process.env.VERCEL) {
    try {
      await fs.writeFile(MESSAGES_FILE, JSON.stringify(messages, null, 2), "utf8");
    } catch {}
  }

  return dbSaved;
}

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    // -------------------------------------------------------------
    // ACTION: TEST SMTP CONNECTION (ADMIN ONLY)
    // -------------------------------------------------------------
    if (body.action === "testSmtp") {
      const authError = requireAdmin(req);
      if (authError) return authError;

      const settings = await getContactSettings();
      const host = typeof body.host === "string" ? body.host.trim() : "";
      const port = Number(body.port) || 587;
      const secure = Boolean(body.secure);
      const user = typeof body.user === "string" ? body.user.trim() : "";
      const password =
        typeof body.password === "string" && body.password.trim().length > 0
          ? body.password.trim()
          : settings.smtp?.password?.trim() || "";
      const fromEmail = sanitizeHeaderValue(
        typeof body.fromEmail === "string" && body.fromEmail.trim() ? body.fromEmail : user,
        200
      );
      const fromName = sanitizeHeaderValue(
        typeof body.fromName === "string" && body.fromName.trim()
          ? body.fromName
          : "Eintracht Dachau-Karlsfeld Handball",
        120
      );
      const testEmail = typeof body.testEmail === "string" ? body.testEmail.trim() : "";

      if (!host || !user || !password) {
        return NextResponse.json(
          { error: "Bitte Host, Benutzername und Passwort angeben." },
          { status: 400 }
        );
      }
      if (!isSafePublicHost(host)) {
        return NextResponse.json(
          { error: "Ungültiger SMTP-Host." },
          { status: 400 }
        );
      }
      if (port < 1 || port > 65535) {
        return NextResponse.json(
          { error: "Ungültiger SMTP-Port." },
          { status: 400 }
        );
      }
      if (!isValidEmail(testEmail)) {
        return NextResponse.json(
          { error: "Bitte eine gültige Test-Empfänger-Adresse angeben." },
          { status: 400 }
        );
      }
      if (!isValidEmail(fromEmail)) {
        return NextResponse.json(
          { error: "Bitte eine gültige Absender-Adresse angeben." },
          { status: 400 }
        );
      }

      const transporter = nodemailer.createTransport({
        host,
        port,
        secure,
        auth: { user, pass: password },
        tls: {
          minVersion: "TLSv1.2",
          rejectUnauthorized: true,
        },
      });

      await transporter.verify();

      await transporter.sendMail({
        from: { name: fromName, address: fromEmail },
        to: testEmail,
        subject: "[Test-Mail] Eintracht Dachau-Karlsfeld SMTP-Konfiguration",
        text: "Glückwunsch! Die SMTP-Einstellungen der Eintracht Dachau-Karlsfeld Website funktionieren einwandfrei.",
        html: `
          <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 580px; margin: 0 auto; background: #0c111a; color: #ffffff; border-radius: 14px; overflow: hidden; border: 1px solid #222d3d;">
            <div style="background: linear-gradient(135deg, #0ea5e9, #8f1838); padding: 24px; text-align: center;">
              <h1 style="color: #ffffff; margin: 0; font-size: 20px;">Eintracht Dachau-Karlsfeld</h1>
              <p style="color: #e2e8f0; margin: 6px 0 0 0; font-size: 14px;">SMTP-Verbindungstest erfolgreich</p>
            </div>
            <div style="padding: 24px; line-height: 1.6; color: #cbd5e1;">
              <p>Hallo,</p>
              <p>dein E-Mail-Server wurde erfolgreich angebunden. Zukünftige Kontaktanfragen über die Website werden automatisch an die jeweilige Kategorie-Adresse zugestellt.</p>
              <div style="background: rgba(255,255,255,0.05); padding: 14px; border-radius: 8px; font-size: 13px; margin: 16px 0;">
                <div><strong>Server:</strong> ${escapeHtml(host)}:${escapeHtml(String(port))}</div>
                <div><strong>Absender:</strong> ${escapeHtml(fromEmail)}</div>
                <div><strong>Empfänger:</strong> ${escapeHtml(testEmail)}</div>
              </div>
              <p style="font-size: 12px; color: #64748b; margin-top: 24px;">Diese Testnachricht wurde vom Adminbereich generiert.</p>
            </div>
          </div>
        `,
      });

      return NextResponse.json({ success: true, message: "Test-E-Mail erfolgreich versendet!" });
    }

    // -------------------------------------------------------------
    // ACTION: SEND CONTACT FORM MESSAGE (PUBLIC, RATE-LIMITED)
    // -------------------------------------------------------------
    const ip = getClientIp(req);
    if (!checkRateLimit(`contact-send:${ip}`, 5, 10 * 60 * 1000)) {
      return NextResponse.json(
        { error: "Zu viele Anfragen. Bitte warte kurz und versuche es erneut." },
        { status: 429 }
      );
    }

    const rawName = typeof body.name === "string" ? body.name : "";
    const rawEmail = typeof body.email === "string" ? body.email : "";
    const rawCategory = typeof body.category === "string" ? body.category : "";
    const rawMessage = typeof body.message === "string" ? body.message : "";

    const safeName = sanitizeHeaderValue(rawName, 120);
    const safeEmail = rawEmail.trim().slice(0, 254);
    const safeCategory = sanitizeHeaderValue(rawCategory || "Allgemeine Vereinsanfrage", 120);
    const safeMessage = rawMessage.trim().slice(0, 5000);

    if (!safeName) {
      return NextResponse.json({ error: "Bitte deinen Namen angeben." }, { status: 400 });
    }
    if (!isValidEmail(safeEmail)) {
      return NextResponse.json({ error: "Bitte eine gültige E-Mail-Adresse angeben." }, { status: 400 });
    }
    if (!safeMessage) {
      return NextResponse.json({ error: "Bitte eine Nachricht eingeben." }, { status: 400 });
    }

    const settings = await getContactSettings();

    let targetEmail = settings.generalEmail || "kontakt@handballeintracht.de";
    if (safeCategory && settings.categories) {
      const match = settings.categories.find(
        (c) =>
          c.active !== false &&
          (c.name.toLowerCase() === safeCategory.toLowerCase() || c.id === safeCategory)
      );
      if (match && match.email && isValidEmail(match.email)) {
        targetEmail = match.email;
      }
    }

    const msgId = `msg-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
    const newMsg: ContactMessage = {
      id: msgId,
      createdAt: new Date().toISOString(),
      name: safeName,
      email: safeEmail,
      category: safeCategory,
      targetEmail: targetEmail.trim(),
      message: safeMessage,
      read: false,
      mailSent: false,
    };

    const smtp = settings.smtp;
    const isSmtpConfigured = Boolean(
      smtp && smtp.host && smtp.user && smtp.password && smtp.host.trim() !== ""
    );

    if (isSmtpConfigured && smtp) {
      try {
        const transporter = nodemailer.createTransport({
          host: smtp.host.trim(),
          port: Number(smtp.port) || 587,
          secure: Boolean(smtp.secure),
          auth: {
            user: smtp.user.trim(),
            pass: smtp.password ? smtp.password.trim() : "",
          },
          tls: {
            minVersion: "TLSv1.2",
            rejectUnauthorized: true,
          },
        });

        const formattedDate = new Date().toLocaleString("de-DE", {
          day: "2-digit",
          month: "2-digit",
          year: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        });

        const htmlName = escapeHtml(safeName);
        const htmlEmail = escapeHtml(safeEmail);
        const htmlCategory = escapeHtml(safeCategory);
        const htmlTargetEmail = escapeHtml(targetEmail);
        const htmlMessage = escapeHtml(safeMessage);
        const htmlDate = escapeHtml(formattedDate);
        const fromName = sanitizeHeaderValue(smtp.fromName || "Eintracht Website", 120);
        const fromAddress = (smtp.fromEmail || smtp.user).trim();

        await transporter.sendMail({
          from: { name: fromName, address: fromAddress },
          to: targetEmail,
          replyTo: { name: safeName, address: safeEmail },
          subject: `[Kontaktanfrage Website] ${safeCategory} – von ${safeName}`,
          text: `Neue Kontaktanfrage über die Eintracht Dachau-Karlsfeld Website\n\nKategorie: ${safeCategory}\nDatum: ${formattedDate}\nAbsender: ${safeName} (${safeEmail})\n\nNachricht:\n${safeMessage}\n\nAntworten Sie einfach auf diese E-Mail, um direkt mit ${safeName} in Kontakt zu treten.`,
          html: `
            <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; background: #0c111a; color: #ffffff; border-radius: 16px; overflow: hidden; border: 1px solid #1e293b;">
              <div style="background: linear-gradient(135deg, #0ea5e9 0%, #8f1838 100%); padding: 28px 24px; text-align: center;">
                <h1 style="color: #ffffff; margin: 0; font-size: 22px; font-weight: 700; letter-spacing: -0.02em;">Eintracht Dachau-Karlsfeld</h1>
                <div style="display: inline-block; margin-top: 8px; padding: 4px 12px; border-radius: 20px; background: rgba(0,0,0,0.25); color: #ffffff; font-size: 12px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.05em;">
                  Neue Kontaktanfrage
                </div>
              </div>
              <div style="padding: 28px 24px;">
                <div style="background: rgba(255, 255, 255, 0.04); border: 1px solid rgba(255, 255, 255, 0.08); border-radius: 12px; padding: 18px; margin-bottom: 22px;">
                  <table style="width: 100%; border-collapse: collapse; font-size: 14px;">
                    <tr>
                      <td style="color: #94a3b8; padding: 6px 0; width: 130px;">Bereich:</td>
                      <td style="color: #38bdf8; font-weight: 600; padding: 6px 0;">${htmlCategory}</td>
                    </tr>
                    <tr>
                      <td style="color: #94a3b8; padding: 6px 0;">Absender:</td>
                      <td style="color: #ffffff; font-weight: 600; padding: 6px 0;">${htmlName}</td>
                    </tr>
                    <tr>
                      <td style="color: #94a3b8; padding: 6px 0;">E-Mail-Adresse:</td>
                      <td style="padding: 6px 0;"><a href="mailto:${htmlEmail}" style="color: #38bdf8; text-decoration: none;">${htmlEmail}</a></td>
                    </tr>
                    <tr>
                      <td style="color: #94a3b8; padding: 6px 0;">Empfänger-Postfach:</td>
                      <td style="color: #cbd5e1; padding: 6px 0;">${htmlTargetEmail}</td>
                    </tr>
                    <tr>
                      <td style="color: #94a3b8; padding: 6px 0;">Datum / Uhrzeit:</td>
                      <td style="color: #cbd5e1; padding: 6px 0;">${htmlDate} Uhr</td>
                    </tr>
                  </table>
                </div>
                <div style="margin-bottom: 26px;">
                  <div style="font-size: 13px; color: #94a3b8; text-transform: uppercase; letter-spacing: 0.06em; margin-bottom: 8px;">
                    Nachricht:
                  </div>
                  <div style="background: rgba(255, 255, 255, 0.02); border-left: 3px solid #0ea5e9; padding: 14px 18px; border-radius: 0 8px 8px 0; color: #f1f5f9; font-size: 15px; line-height: 1.6; white-space: pre-wrap;">
${htmlMessage}
                  </div>
                </div>
                <div style="text-align: center; margin-top: 24px; padding-top: 20px; border-top: 1px solid rgba(255,255,255,0.08);">
                  <a href="mailto:${htmlEmail}?subject=${encodeURIComponent(`Re: [Eintracht Dachau-Karlsfeld] Deine Anfrage bezüglich ${safeCategory}`)}" style="display: inline-block; background: #0ea5e9; color: #ffffff; padding: 12px 24px; border-radius: 8px; text-decoration: none; font-weight: 600; font-size: 14px;">
                    Direkt per E-Mail antworten ↗
                  </a>
                  <p style="color: #64748b; font-size: 12px; margin-top: 12px;">
                    Sie können auch einfach direkt auf diese Benachrichtigungs-E-Mail antworten.
                  </p>
                </div>
              </div>
            </div>
          `,
        });

        try {
          await transporter.sendMail({
            from: { name: fromName, address: fromAddress },
            to: safeEmail,
            subject: `Eingangsbestätigung: Deine Anfrage an die Eintracht Dachau-Karlsfeld`,
            text: `Hallo ${safeName},\n\nvielen Dank für deine Kontaktaufnahme mit der Eintracht Dachau-Karlsfeld Handball!\n\nWir haben deine Nachricht zum Thema "${safeCategory}" erfolgreich erhalten. Unser Team prüft dein Anliegen und meldet sich in der Regel innerhalb von 1–2 Werktagen bei dir.\n\nZusammenfassung deiner Anfrage:\n- Datum: ${formattedDate} Uhr\n- Bereich: ${safeCategory}\n\nDeine Nachricht:\n${safeMessage}\n\nSportliche Grüße,\nEintracht Dachau-Karlsfeld Handball`,
            html: `
              <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; background: #0c111a; color: #ffffff; border-radius: 16px; overflow: hidden; border: 1px solid #1e293b;">
                <div style="background: linear-gradient(135deg, #0ea5e9 0%, #8f1838 100%); padding: 32px 24px; text-align: center;">
                  <h1 style="color: #ffffff; margin: 0; font-size: 22px; font-weight: 700;">Eintracht Dachau-Karlsfeld</h1>
                  <p style="color: #e2e8f0; margin: 8px 0 0 0; font-size: 14px;">Eingangsbestätigung deiner Kontaktanfrage</p>
                </div>
                <div style="padding: 28px 24px; line-height: 1.6; color: #cbd5e1;">
                  <p style="font-size: 16px; color: #ffffff; margin-top: 0;">
                    Hallo <strong>${htmlName}</strong>,
                  </p>
                  <p>
                    vielen Dank für dein Interesse und deine Nachricht an die <strong>Eintracht Dachau-Karlsfeld Handball</strong>!
                  </p>
                  <p>
                    Deine Anfrage zum Thema <span style="color: #38bdf8; font-weight: 600;">${htmlCategory}</span> ist erfolgreich bei uns eingegangen und wurde an unser zuständiges Team weitergeleitet. Wir bearbeiten dein Anliegen schnellstmöglich und melden uns in der Regel innerhalb von <strong>1–2 Werktagen</strong> bei dir.
                  </p>
                  <div style="background: rgba(255, 255, 255, 0.04); border: 1px solid rgba(255, 255, 255, 0.08); border-radius: 12px; padding: 18px; margin: 24px 0;">
                    <div style="font-size: 12px; color: #94a3b8; text-transform: uppercase; letter-spacing: 0.06em; margin-bottom: 10px; font-weight: 600;">
                      Deine übermittelten Daten
                    </div>
                    <table style="width: 100%; border-collapse: collapse; font-size: 14px;">
                      <tr>
                        <td style="color: #94a3b8; padding: 5px 0; width: 110px;">Bereich:</td>
                        <td style="color: #ffffff; font-weight: 600; padding: 5px 0;">${htmlCategory}</td>
                      </tr>
                      <tr>
                        <td style="color: #94a3b8; padding: 5px 0;">Datum:</td>
                        <td style="color: #ffffff; padding: 5px 0;">${htmlDate} Uhr</td>
                      </tr>
                    </table>
                    <div style="margin-top: 14px; padding-top: 12px; border-top: 1px solid rgba(255, 255, 255, 0.08);">
                      <div style="font-size: 12px; color: #94a3b8; margin-bottom: 6px;">Deine Nachricht:</div>
                      <div style="color: #f1f5f9; font-size: 14px; white-space: pre-wrap; font-style: italic;">"${htmlMessage}"</div>
                    </div>
                  </div>
                  <p style="font-size: 13px; color: #94a3b8; margin-bottom: 0;">
                    Solltest du dringende Fragen haben oder zusätzliche Informationen nachreichen wollen, antworte einfach direkt auf diese E-Mail.
                  </p>
                </div>
                <div style="background: rgba(255, 255, 255, 0.02); padding: 18px 24px; text-align: center; border-top: 1px solid rgba(255, 255, 255, 0.06); font-size: 12px; color: #64748b;">
                  <div>Eintracht Dachau-Karlsfeld Handball</div>
                  <div style="margin-top: 4px;">Dachau &amp; Karlsfeld • Spielgemeinschaft des TSV Dachau 1865 &amp; TSV Eintracht Karlsfeld</div>
                </div>
              </div>
            `,
          });
        } catch (confirmErr) {
          console.error("Confirmation email to sender failed (non-blocking):", confirmErr);
        }

        newMsg.mailSent = true;
      } catch (mailErr) {
        console.error("SMTP sending error:", mailErr);
        newMsg.mailSent = false;
        newMsg.sendError = "Fehler beim E-Mail-Versand";
      }
    } else {
      newMsg.mailSent = false;
      newMsg.sendError = "Keine SMTP-Zugangsdaten konfiguriert (Nachricht im Posteingang gespeichert).";
    }

    const messages = await getMessages();
    messages.unshift(newMsg);
    await saveMessages(messages);

    return NextResponse.json({
      success: true,
      mailSent: newMsg.mailSent,
      targetEmail: newMsg.targetEmail,
      smtpConfigured: isSmtpConfigured,
      message: newMsg.mailSent
        ? `Deine Nachricht wurde erfolgreich an ${targetEmail} gesendet!`
        : "Deine Nachricht wurde erfolgreich im System registriert!",
    });
  } catch (err) {
    console.error("Error in /api/contact/send:", err);
    return NextResponse.json(
      { error: "Fehler beim Verarbeiten der Nachricht." },
      { status: 500 }
    );
  }
}
