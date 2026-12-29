import { NextRequest, NextResponse } from "next/server";
import {
  clearSessionCookie,
  createSessionToken,
  isAdminAuthConfigured,
  isAdminAuthenticated,
  setSessionCookie,
  verifyAdminPasscode,
} from "@/lib/auth";
import { checkRateLimit, getClientIp } from "@/lib/security";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  return NextResponse.json(
    {
      configured: isAdminAuthConfigured(),
      authenticated: isAdminAuthenticated(req),
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}

export async function POST(req: NextRequest) {
  if (!isAdminAuthConfigured()) {
    return NextResponse.json(
      {
        success: false,
        error: "ADMIN_PASSCODE ist auf dem Server noch nicht gesetzt.",
      },
      { status: 503 }
    );
  }

  const ip = getClientIp(req);
  if (!checkRateLimit(`admin-login:${ip}`, 10, 15 * 60 * 1000)) {
    return NextResponse.json(
      {
        success: false,
        error: "Zu viele Anmeldeversuche. Bitte warte 15 Minuten.",
      },
      { status: 429 }
    );
  }

  try {
    const body = await req.json();
    const passcode = typeof body?.passcode === "string" ? body.passcode.trim() : "";

    if (!verifyAdminPasscode(passcode)) {
      return NextResponse.json(
        { success: false, error: "Ungültiger Passcode. Bitte erneut versuchen." },
        { status: 401 }
      );
    }

    const token = createSessionToken();
    if (!token) {
      return NextResponse.json(
        { success: false, error: "Sitzung konnte nicht erstellt werden." },
        { status: 500 }
      );
    }

    const res = NextResponse.json({ success: true, authenticated: true });
    setSessionCookie(res, token);
    return res;
  } catch {
    return NextResponse.json(
      { success: false, error: "Ungültige Anfrage." },
      { status: 400 }
    );
  }
}

export async function DELETE() {
  const res = NextResponse.json({ success: true, authenticated: false });
  clearSessionCookie(res);
  return res;
}
