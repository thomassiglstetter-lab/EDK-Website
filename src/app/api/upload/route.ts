import { NextRequest, NextResponse } from "next/server";
import fs from "fs/promises";
import path from "path";
import { requireAdmin } from "@/lib/auth";

const ALLOWED_FOLDERS = new Set(["news", "teams", "sponsors", "reports", "uploads"]);

function hasValidMagicBytes(buffer: Buffer, ext: string): boolean {
  if (buffer.length < 12) return false;
  if (ext === "jpg") {
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }
  if (ext === "png") {
    return (
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47
    );
  }
  if (ext === "webp") {
    return (
      buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
      buffer.subarray(8, 12).toString("ascii") === "WEBP"
    );
  }
  return false;
}

function isSafeSvg(buffer: Buffer): boolean {
  const text = buffer.toString("utf8");
  if (!/<svg[\s>]/i.test(text)) return false;
  // Reject active content, scripts, event handlers, external embeds, javascript: URIs
  const dangerous =
    /<script[\s>]|<foreignObject[\s>]|<iframe[\s>]|<object[\s>]|<embed[\s>]|on[a-z]+\s*=|javascript:|vbscript:|data\s*:\s*text\/html|<!ENTITY/i;
  return !dangerous.test(text);
}

export async function POST(req: NextRequest) {
  const authError = requireAdmin(req);
  if (authError) return authError;

  try {
    const formData = await req.formData();
    const file = formData.get("file") as File | null;
    const rawFolder = (formData.get("folder") as string) || "uploads";
    const rawSlug = (formData.get("slug") as string) || "file";

    if (!file) {
      return NextResponse.json(
        { success: false, error: "Keine Datei ausgewählt." },
        { status: 400 }
      );
    }

    // Max 15 MB
    const MAX_SIZE = 15 * 1024 * 1024;
    if (file.size > MAX_SIZE) {
      return NextResponse.json(
        { success: false, error: "Die Datei ist zu groß (maximal 15 MB erlaubt)." },
        { status: 400 }
      );
    }

    const fileNameLower = file.name.toLowerCase();
    const validMimes = [
      "image/jpeg",
      "image/jpg",
      "image/png",
      "image/webp",
      "image/svg+xml",
    ];

    const hasValidExt =
      fileNameLower.endsWith(".jpg") ||
      fileNameLower.endsWith(".jpeg") ||
      fileNameLower.endsWith(".png") ||
      fileNameLower.endsWith(".webp") ||
      fileNameLower.endsWith(".svg");

    if (!validMimes.includes(file.type) && !hasValidExt) {
      return NextResponse.json(
        { success: false, error: "Ungültiges Dateiformat. Erlaubt sind JPG, PNG, WEBP und SVG." },
        { status: 400 }
      );
    }

    // Determine canonical extension
    let ext: "jpg" | "png" | "webp" | "svg" = "jpg";
    if (file.type === "image/png" || fileNameLower.endsWith(".png")) ext = "png";
    else if (file.type === "image/webp" || fileNameLower.endsWith(".webp")) ext = "webp";
    else if (file.type === "image/svg+xml" || fileNameLower.endsWith(".svg")) ext = "svg";
    else ext = "jpg";

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    // Content verification: prevent disguised executables / HTML / XSS SVGs
    if (ext === "svg") {
      if (!isSafeSvg(buffer)) {
        return NextResponse.json(
          { success: false, error: "SVG-Datei enthält unzulässige oder unsichere Inhalte." },
          { status: 400 }
        );
      }
    } else if (!hasValidMagicBytes(buffer, ext)) {
      return NextResponse.json(
        { success: false, error: "Der Dateiinhalt entspricht nicht dem angegebenen Bildformat." },
        { status: 400 }
      );
    }

    // Restrict folder strictly to allowlist
    const cleanedFolder = rawFolder.toLowerCase().replace(/[^a-z0-9_-]/g, "");
    const safeFolder = ALLOWED_FOLDERS.has(cleanedFolder) ? cleanedFolder : "uploads";

    const safeSlug =
      rawSlug
        .toLowerCase()
        .replace(/ä/g, "ae")
        .replace(/ö/g, "oe")
        .replace(/ü/g, "ue")
        .replace(/ß/g, "ss")
        .replace(/[^a-z0-9-]/g, "-")
        .replace(/-+/g, "-")
        .slice(0, 40)
        .replace(/^-|-$/g, "") || "upload";

    const filename = `${safeFolder}-${safeSlug}-${Date.now()}.${ext}`;
    const mime =
      ext === "png"
        ? "image/png"
        : ext === "webp"
        ? "image/webp"
        : ext === "svg"
        ? "image/svg+xml"
        : "image/jpeg";

    let publicUrl = "";

    // 1. Upload to Supabase Storage (primary persistent storage for both dev & Vercel)
    try {
      const { uploadToSupabaseStorage } = await import("@/lib/supabase");
      publicUrl = await uploadToSupabaseStorage(buffer, filename, mime);
    } catch (sbErr) {
      console.error("Supabase Storage upload error, attempting fallback:", sbErr);
    }

    // 2. Also save to local public/uploads (in local development) if possible
    if (!process.env.VERCEL) {
      try {
        const uploadsDir = path.resolve(process.cwd(), "public", "uploads", safeFolder);
        const uploadsPath = path.resolve(uploadsDir, filename);
        if (uploadsPath.startsWith(uploadsDir + path.sep)) {
          await fs.mkdir(uploadsDir, { recursive: true });
          await fs.writeFile(uploadsPath, buffer);
          if (!publicUrl) {
            publicUrl = `/uploads/${safeFolder}/${filename}`;
          }
        }
      } catch {
        // Ignore read-only filesystem errors
      }
    }

    if (!publicUrl) {
      return NextResponse.json(
        { success: false, error: "Upload konnte nicht dauerhaft gespeichert werden." },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      url: publicUrl,
      filename,
    });
  } catch (error) {
    console.error("Upload error:", error);
    return NextResponse.json(
      { success: false, error: "Fehler beim Verarbeiten der Datei auf dem Server." },
      { status: 500 }
    );
  }
}
