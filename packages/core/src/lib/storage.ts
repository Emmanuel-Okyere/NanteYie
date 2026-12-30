import "server-only";
import path from "path";
import crypto from "crypto";
import { cloudinaryTakes, deleteImage, getImage, inCloudinary, putImage } from "./cloudinary";

/**
 * File storage for hearse and service photos, the logo and family documents (from StewardFlow).
 * Images go to Cloudinary when it's set up (see cloudinary.ts). Everything else, in order of preference:
 *  - Vercel Blob (private store): BLOB_READ_WRITE_TOKEN is set (connect a Blob store to the Vercel project)
 *  - Database (StoredFile table): on Vercel with no Blob store, any Postgres database, or FILE_STORAGE=database.
 *    Works out of the box; uploads are capped smaller to keep the database lean.
 * Files are never linked to directly: they are streamed through /api/files/<key>, with an access check on documents.
 */
type Provider = "vercel" | "database";
export function storageProvider(): Provider {
  return process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID ? "vercel" : "database";
}

/** Largest single file accepted. Smaller when files live in the database. */
export function maxUploadBytes() {
  const byStorage = storageProvider() === "database" ? 2 * 1024 * 1024 : 8 * 1024 * 1024;
  return Math.min(byStorage, maxRequestBytes());
}

/** Everything sent in one form submit. Vercel functions accept about 4.5 MB per request. */
export function maxRequestBytes() {
  return process.env.VERCEL ? 4 * 1024 * 1024 : 12 * 1024 * 1024;
}


function safeKey(key: string) {
  const norm = path.posix.normalize(key).replace(/^\/+/, "");
  if (norm.startsWith("..") || norm.includes("\0")) throw new Error("Invalid key");
  return norm;
}

export function newKey(folder: string, fileName: string) {
  const ext = path.extname(fileName).toLowerCase().replace(/[^a-z0-9.]/g, "").slice(0, 8);
  // random part makes keys unguessable, so a key in a log reveals nothing
  return `${folder}/${Date.now()}-${crypto.randomBytes(8).toString("hex")}${ext}`;
}

/** Saves a file and returns the key to store: always use the returned one, it can differ from the one passed in */
export async function putFile(key: string, data: Buffer, contentType: string) {
  key = safeKey(key);
  if (cloudinaryTakes(contentType)) {
    try {
      return await putImage(key, data, contentType);
    } catch (e) {
      // Never lose someone's upload because Cloudinary is down or full: keep it in the normal storage
      console.error("[storage] Cloudinary upload failed, saved in the normal storage instead:", e instanceof Error ? e.message : e);
    }
  }
  const provider = storageProvider();
  if (provider === "vercel") {
    const { put } = await import("@vercel/blob");
    await put(key, data, { access: "private", contentType, addRandomSuffix: false, allowOverwrite: true });
  } else if (provider === "database") {
    const { db } = await import("./db");
    const bytes = new Uint8Array(data); // Prisma Bytes wants a plain Uint8Array
    await db.storedFile.upsert({
      where: { key },
      create: { key, contentType, size: bytes.length, data: bytes },
      update: { contentType, size: bytes.length, data: bytes },
    });
  }
  return key;
}

export async function getFile(key: string): Promise<{ data: Buffer; contentType: string } | null> {
  key = safeKey(key);
  if (inCloudinary(key)) {
    return getImage(key).catch((e) => {
      console.error("[storage] Cloudinary read failed:", e instanceof Error ? e.message : e);
      return null;
    });
  }
  const provider = storageProvider();
  const fromPrimary = await readPrimary(provider, key).catch(() => null);
  if (fromPrimary) return fromPrimary;
  // Files saved in the database before a Blob store was connected keep working
  return provider === "database" ? null : readDatabase(key).catch(() => null);
}

async function readDatabase(key: string) {
  const { db } = await import("./db");
  const row = await db.storedFile.findUnique({ where: { key } });
  return row ? { data: Buffer.from(row.data), contentType: row.contentType } : null;
}

async function readPrimary(provider: Provider, key: string): Promise<{ data: Buffer; contentType: string } | null> {
  if (provider === "database") return readDatabase(key);
  if (provider === "vercel") {
    const { get } = await import("@vercel/blob");
    const r = await get(key, { access: "private" });
    if (!r || r.statusCode !== 200) return null;
    return { data: Buffer.from(await new Response(r.stream).arrayBuffer()), contentType: r.blob.contentType || "application/octet-stream" };
  }
  return null;
}

/** Best-effort delete (attachments removed from a draft); a stray file is harmless */
export async function deleteFile(key: string) {
  try {
    key = safeKey(key);
    if (inCloudinary(key)) return await deleteImage(key);
    const provider = storageProvider();
    if (provider === "vercel") {
      const { del } = await import("@vercel/blob");
      await del(key);
    }
    const { db } = await import("./db");
    await db.storedFile.deleteMany({ where: { key } });
  } catch (e) {
    console.error("[storage] delete failed", e);
  }
}

/** What the file really is, from its first bytes: the browser's word isn't enough */
export function sniff(data: Buffer): { type: string; ext: string } | null {
  if (data.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) return { type: "image/jpeg", ext: ".jpg" };
  if (data.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return { type: "image/png", ext: ".png" };
  if (data.toString("latin1", 0, 4) === "RIFF" && data.toString("latin1", 8, 12) === "WEBP") return { type: "image/webp", ext: ".webp" };
  if (data.toString("latin1", 0, 5) === "%PDF-") return { type: "application/pdf", ext: ".pdf" };
  return null;
}

/** Checks and stores one uploaded file */
export async function saveUpload(folder: string, file: File, allowPdf = false): Promise<{ key: string } | { error: string }> {
  if (file.size > maxUploadBytes()) return { error: `${file.name} is too large. The limit is ${Math.floor(maxUploadBytes() / 1024 / 1024)} MB.` };
  const data = Buffer.from(await file.arrayBuffer());
  const kind = sniff(data);
  if (!kind || (kind.type === "application/pdf" && !allowPdf)) return { error: `${file.name} isn't a file we can take. Use JPG, PNG${allowPdf ? ", WebP or PDF" : " or WebP"}.` };
  return { key: await putFile(newKey(folder, `f${kind.ext}`), data, kind.type) };
}

export function fileUrl(key: string | null | undefined) {
  return key ? `/api/files/${key}` : null;
}
