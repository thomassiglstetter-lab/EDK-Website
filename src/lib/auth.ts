import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";

export const ADMIN_COOKIE_NAME = "edk_admin_session";
const SESSION_TTL_SECONDS = 60 * 60 * 12; // 12 hours

function getAdminPasscode(): string | null {
  const code = process.env.ADMIN_PASSCODE?.trim();
  return code && code.length > 0 ? code : null;
}

function getSessionSecret(): string | null {
  const explicit = process.env.ADMIN_SESSION_SECRET?.trim();
  if (explicit && explicit.length >= 16) return explicit;

  const passcode = getAdminPasscode();
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() || "";
  if (!passcode) return null;

  // Derive a deterministic server-only signing secret from env vars
  return crypto
    .createHash("sha256")
    .update(`edk-session-v1:${passcode}:${serviceKey}`)
    .digest("hex");
}

export function isAdminAuthConfigured(): boolean {
  return Boolean(getAdminPasscode() && getSessionSecret());
}

/**
 * Constant-time comparison of the submitted passcode against ADMIN_PASSCODE.
 */
export function verifyAdminPasscode(submitted: string): boolean {
  const expected = getAdminPasscode();
  if (!expected || !submitted) return false;

  const a = crypto.createHash("sha256").update(submitted).digest();
  const b = crypto.createHash("sha256").update(expected).digest();
  return crypto.timingSafeEqual(a, b);
}

/**
 * Create a signed session token (base64url payload + HMAC-SHA256 signature).
 */
export function createSessionToken(): string | null {
  const secret = getSessionSecret();
  if (!secret) return null;

  const payload = {
    role: "admin",
    iat: Math.floor(Date.now() / 1000),
    exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS,
    nonce: crypto.randomBytes(12).toString("hex"),
  };

  const payloadB64 = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = crypto
    .createHmac("sha256", secret)
    .update(payloadB64)
    .digest("base64url");

  return `${payloadB64}.${sig}`;
}

/**
 * Verify a signed session token string.
 */
export function verifySessionToken(token: string | undefined | null): boolean {
  if (!token || typeof token !== "string") return false;
  const secret = getSessionSecret();
  if (!secret) return false;

  const dotIdx = token.indexOf(".");
  if (dotIdx <= 0 || dotIdx === token.length - 1) return false;

  const payloadB64 = token.slice(0, dotIdx);
  const sigB64 = token.slice(dotIdx + 1);

  const expectedSig = crypto
    .createHmac("sha256", secret)
    .update(payloadB64)
    .digest("base64url");

  const sigBuf = Buffer.from(sigB64, "utf8");
  const expectedBuf = Buffer.from(expectedSig, "utf8");
  if (sigBuf.length !== expectedBuf.length) return false;
  if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return false;

  try {
    const payload = JSON.parse(Buffer.from(payloadB64, "base64url").toString("utf8"));
    if (payload.role !== "admin") return false;
    if (typeof payload.exp !== "number" || payload.exp < Math.floor(Date.now() / 1000)) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

export function isAdminAuthenticated(req: NextRequest): boolean {
  const token = req.cookies.get(ADMIN_COOKIE_NAME)?.value;
  return verifySessionToken(token);
}

/**
 * Returns a 401 NextResponse if the request is not from an authenticated admin, or null if authorized.
 */
export function requireAdmin(req: NextRequest): NextResponse | null {
  if (!isAdminAuthConfigured()) {
    return NextResponse.json(
      { error: "Admin-Authentifizierung ist serverseitig nicht konfiguriert (ADMIN_PASSCODE fehlt)." },
      { status: 503 }
    );
  }
  if (!isAdminAuthenticated(req)) {
    return NextResponse.json(
      { error: "Nicht autorisiert. Bitte im Admin-Bereich anmelden." },
      { status: 401 }
    );
  }
  return null;
}

export function setSessionCookie(res: NextResponse, token: string): void {
  res.cookies.set(ADMIN_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
}

export function clearSessionCookie(res: NextResponse): void {
  res.cookies.set(ADMIN_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
}
