import { mkdir, writeFile, unlink } from "fs/promises";
import path from "path";
import { randomBytes } from "crypto";
import sharp from "sharp";

const ALLOWED = new Set(["image/png", "image/jpeg", "image/webp", "image/gif"]);
const MAX_BYTES = 2 * 1024 * 1024;

const MAX_DIMENSION: Record<"brand" | "avatars", number> = {
  avatars: 256,
  brand: 512,
};

const UPLOADS_ROOT = path.join(process.cwd(), "public", "uploads");

/**
 * Save an optimized WebP image under public/uploads/{folder}/.
 * Resizes on upload so pages never serve multi‑MB originals.
 *
 * Note: on Vercel the filesystem is ephemeral — use Blob/S3 for durable
 * production uploads. Local / single-server deploys are fine.
 */
export async function savePublicUpload(
  file: File,
  folder: "brand" | "avatars",
): Promise<{ ok: true; url: string } | { ok: false; error: string }> {
  if (!file || file.size === 0) {
    return { ok: false, error: "No file selected" };
  }
  if (!ALLOWED.has(file.type)) {
    return { ok: false, error: "Use PNG, JPG, WEBP, or GIF" };
  }
  if (file.size > MAX_BYTES) {
    return { ok: false, error: "Image must be under 2 MB" };
  }

  const dir = path.join(UPLOADS_ROOT, folder);
  await mkdir(dir, { recursive: true });

  const raw = Buffer.from(await file.arrayBuffer());
  const max = MAX_DIMENSION[folder];
  let optimized: Buffer;
  try {
    optimized = await sharp(raw)
      .rotate()
      .resize(max, max, { fit: "inside", withoutEnlargement: true })
      .webp({ quality: 82 })
      .toBuffer();
  } catch {
    return { ok: false, error: "Could not process that image" };
  }

  const name = `${Date.now()}-${randomBytes(4).toString("hex")}.webp`;
  const full = path.join(dir, name);
  await writeFile(full, optimized);

  return { ok: true, url: `/uploads/${folder}/${name}` };
}

/** Resolve an /uploads/... URL to a path under public/uploads, or null if unsafe. */
function resolveUploadPath(url: string): string | null {
  if (!url.startsWith("/uploads/")) return null;
  const relative = url.replace(/^\//, "");
  const full = path.resolve(process.cwd(), "public", relative);
  const root = path.resolve(UPLOADS_ROOT);
  if (full !== root && !full.startsWith(root + path.sep)) return null;
  return full;
}

/** Best-effort delete of a previous upload under /uploads/... */
export async function removePublicUpload(url: string | null | undefined) {
  const full = url ? resolveUploadPath(url) : null;
  if (!full) return;
  try {
    await unlink(full);
  } catch {
    // ignore missing file
  }
}
