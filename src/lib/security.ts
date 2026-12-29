import { NextRequest } from "next/server";

/**
 * Escape text before embedding it inside HTML email templates.
 */
export function escapeHtml(input: string): string {
  return String(input)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * Strip CR/LF control characters to prevent SMTP/HTTP header injection.
 */
export function sanitizeHeaderValue(input: string, maxLen = 200): string {
  return String(input || "")
    .replace(/[\r\n\0]+/g, " ")
    .trim()
    .slice(0, maxLen);
}

/**
 * Basic email validation (rejects header injection chars and malformed addresses).
 */
export function isValidEmail(email: string): boolean {
  if (!email || email.length > 254) return false;
  if (/[\r\n\0<>"']/.test(email)) return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());
}

/**
 * Allow only safe link schemes (prevents javascript: / data: / vbscript: XSS).
 */
export function safeHref(url: string | undefined | null, fallback = "#"): string {
  if (!url || typeof url !== "string") return fallback;
  const trimmed = url.trim();
  if (!trimmed) return fallback;
  if (trimmed.startsWith("/") || trimmed.startsWith("#")) {
    // Disallow protocol-relative URLs like //evil.com
    if (trimmed.startsWith("//")) return fallback;
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (["https:", "http:", "mailto:", "tel:"].includes(parsed.protocol)) {
      return trimmed;
    }
    return fallback;
  } catch {
    return fallback;
  }
}

/**
 * Validate that a nuLiga sync URL points strictly to HTTPS on an allowed liga.nu host.
 */
export function isAllowedNuLigaUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== "https:") return false;
    if (parsed.username || parsed.password) return false;
    const host = parsed.hostname.toLowerCase();
    return host === "liga.nu" || host.endsWith(".liga.nu");
  } catch {
    return false;
  }
}

/**
 * Reject obviously internal/loopback/metadata hosts when testing SMTP connections.
 */
export function isSafePublicHost(rawHost: string): boolean {
  const host = rawHost.trim().toLowerCase().replace(/^\[|\]$/g, "");
  if (!host || /[\s/@\\]/.test(host)) return false;
  if (host === "localhost" || host.endsWith(".local") || host.endsWith(".internal")) return false;
  if (host === "127.0.0.1" || host === "::1" || host === "0.0.0.0") return false;
  if (/^10\./.test(host)) return false;
  if (/^192\.168\./.test(host)) return false;
  if (/^172\.(1[6-9]|2\d|3[0-1])\./.test(host)) return false;
  if (/^169\.254\./.test(host)) return false;
  return true;
}

/**
 * Lightweight in-memory sliding-window rate limiter (best-effort per server instance).
 */
const rateBuckets = new Map<string, number[]>();

export function checkRateLimit(
  key: string,
  maxRequests: number,
  windowMs: number
): boolean {
  const now = Date.now();
  const timestamps = (rateBuckets.get(key) || []).filter((t) => now - t < windowMs);
  if (timestamps.length >= maxRequests) {
    rateBuckets.set(key, timestamps);
    return false;
  }
  timestamps.push(now);
  rateBuckets.set(key, timestamps);

  // Opportunistic cleanup to prevent unbounded map growth
  if (rateBuckets.size > 2000) {
    for (const [k, vals] of rateBuckets.entries()) {
      const fresh = vals.filter((t) => now - t < windowMs);
      if (fresh.length === 0) rateBuckets.delete(k);
      else rateBuckets.set(k, fresh);
    }
  }
  return true;
}

export function getClientIp(req: NextRequest): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  const realIp = req.headers.get("x-real-ip");
  if (realIp) return realIp.trim();
  return "unknown";
}
