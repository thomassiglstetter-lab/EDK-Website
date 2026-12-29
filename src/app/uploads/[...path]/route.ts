import { NextRequest, NextResponse } from "next/server";
import fs from "fs/promises";
import path from "path";

const MIME_TYPES: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".gif": "image/gif",
  ".ico": "image/x-icon",
  ".avif": "image/avif",
};

async function resolveSafeFile(baseDir: string, segments: string[]): Promise<string | null> {
  const resolvedBase = path.resolve(baseDir);
  const candidate = path.resolve(resolvedBase, ...segments);
  if (!candidate.startsWith(resolvedBase + path.sep)) {
    return null;
  }
  const ext = path.extname(candidate).toLowerCase();
  if (!MIME_TYPES[ext]) {
    return null;
  }
  try {
    const stat = await fs.stat(candidate);
    if (!stat.isFile()) return null;
    return candidate;
  } catch {
    return null;
  }
}

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
) {
  try {
    const resolvedParams = await params;
    const segments = resolvedParams.path || [];

    if (segments.length === 0) {
      return new NextResponse("File Not Found", { status: 404 });
    }

    // Strict segment sanitization: disallow traversal, dots-only, and unusual chars
    const safeSegments: string[] = [];
    for (const seg of segments) {
      if (!seg || seg === "." || seg === ".." || seg.includes("..") || seg.includes("/") || seg.includes("\\")) {
        return new NextResponse("Invalid path", { status: 400 });
      }
      const cleaned = seg.replace(/[^a-zA-Z0-9_.-]/g, "");
      if (!cleaned) return new NextResponse("Invalid path", { status: 400 });
      safeSegments.push(cleaned);
    }

    const baseDirs = [
      path.join(process.cwd(), "public", "uploads"),
      path.join(process.cwd(), "public"),
      path.join("/tmp", "uploads"),
    ];

    let filePath: string | null = null;
    for (const base of baseDirs) {
      const found = await resolveSafeFile(base, safeSegments);
      if (found) {
        filePath = found;
        break;
      }
    }

    if (!filePath) {
      return new NextResponse("File Not Found", { status: 404 });
    }

    const fileBuffer = await fs.readFile(filePath);
    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || "application/octet-stream";

    const headers: Record<string, string> = {
      "Content-Type": contentType,
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    };

    if (ext === ".svg") {
      headers["Content-Security-Policy"] = "default-src 'none'; style-src 'unsafe-inline'; sandbox";
    }

    return new NextResponse(fileBuffer, { status: 200, headers });
  } catch (error) {
    console.error("Error serving upload:", error);
    return new NextResponse("Internal Server Error", { status: 500 });
  }
}
