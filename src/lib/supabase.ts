// Central Supabase integration for persistent storage of site data and uploaded media

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || "";

const BUCKET_NAME = "uploads";

function getReadKey(): string {
  return SUPABASE_SERVICE_ROLE_KEY || SUPABASE_ANON_KEY;
}

/**
 * Retrieve persistent data for a given key (e.g., "teams", "news", "reports", "sponsors").
 * Falls back to the provided fallback value if not present or in case of an error.
 */
export async function getSiteData<T>(key: string, fallback: T): Promise<T> {
  const readKey = getReadKey();
  if (!SUPABASE_URL || !readKey) {
    console.warn(`[Supabase] Missing env vars; returning fallback for ${key}`);
    return fallback;
  }
  try {
    const url = `${SUPABASE_URL}/rest/v1/site_data?key=eq.${encodeURIComponent(key)}&select=data`;
    const res = await fetch(url, {
      method: "GET",
      headers: {
        apikey: readKey,
        Authorization: `Bearer ${readKey}`,
      },
      cache: "no-store",
      signal: AbortSignal.timeout(6000),
    });

    if (!res.ok) {
      console.warn(`[Supabase] getSiteData(${key}) returned status ${res.status}`);
      return fallback;
    }

    const rows = await res.json();
    if (Array.isArray(rows) && rows.length > 0 && rows[0].data !== undefined) {
      return rows[0].data as T;
    }

    return fallback;
  } catch (err) {
    console.error(`[Supabase] getSiteData(${key}) error:`, err);
    return fallback;
  }
}

/**
 * Persist data for a given key (e.g., "teams", "news", "reports", "sponsors").
 * Uses upsert (merge duplicates) to save or update.
 */
export async function setSiteData<T>(key: string, data: T): Promise<boolean> {
  if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
    console.error(`[Supabase] setSiteData(${key}) skipped: missing SUPABASE_SERVICE_ROLE_KEY or URL`);
    return false;
  }
  try {
    const url = `${SUPABASE_URL}/rest/v1/site_data`;
    const res = await fetch(url, {
      method: "POST",
      headers: {
        apikey: SUPABASE_SERVICE_ROLE_KEY,
        Authorization: `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
        "Content-Type": "application/json",
        Prefer: "resolution=merge-duplicates",
      },
      cache: "no-store",
      signal: AbortSignal.timeout(6000),
      body: JSON.stringify({
        key,
        data,
        updated_at: new Date().toISOString(),
      }),
    });

    if (!res.ok) {
      const errText = await res.text();
      console.error(`[Supabase] setSiteData(${key}) failed [${res.status}]:`, errText);
      return false;
    }

    return true;
  } catch (err) {
    console.error(`[Supabase] setSiteData(${key}) error:`, err);
    return false;
  }
}

/**
 * Upload an image or document buffer to the public Supabase Storage bucket.
 * Returns the permanent public URL.
 */
export async function uploadToSupabaseStorage(
  buffer: Buffer,
  filename: string,
  mimeType: string
): Promise<string> {
  if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
    throw new Error("Supabase Storage ist nicht konfiguriert (URL oder Service Role Key fehlt).");
  }
  // Sanitize filename
  const cleanFilename = filename.replace(/[^a-zA-Z0-9._-]/g, "-").replace(/-+/g, "-");
  const uniqueName = `${Date.now()}-${cleanFilename}`;
  const uploadUrl = `${SUPABASE_URL}/storage/v1/object/${BUCKET_NAME}/${uniqueName}`;

  const res = await fetch(uploadUrl, {
    method: "POST",
    headers: {
      apikey: SUPABASE_SERVICE_ROLE_KEY,
      Authorization: `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
      "Content-Type": mimeType,
    },
    body: buffer as unknown as BodyInit,
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Storage upload failed [${res.status}]: ${errText}`);
  }

  // Public access URL
  return `${SUPABASE_URL}/storage/v1/object/public/${BUCKET_NAME}/${uniqueName}`;
}
