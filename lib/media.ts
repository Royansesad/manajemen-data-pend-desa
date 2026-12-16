import "server-only";
import { MAX_IMAGE_BYTES } from "./constants";

export type DetectedImage = { mime: "image/jpeg" | "image/png" | "image/webp"; ext: "jpg" | "png" | "webp" };

/** Deteksi tipe gambar dari magic bytes, bukan dari nama file atau header klien. */
export function detectImageMime(buffer: Buffer): DetectedImage | null {
  if (buffer.length < 12) return null;
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return { mime: "image/jpeg", ext: "jpg" };
  if (buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return { mime: "image/png", ext: "png" };
  if (buffer.subarray(0, 4).toString("ascii") === "RIFF" && buffer.subarray(8, 12).toString("ascii") === "WEBP") return { mime: "image/webp", ext: "webp" };
  return null;
}

export type ImageValidation =
  | { kind: "empty" }
  | { kind: "error"; message: string }
  | { kind: "ok"; buffer: Buffer; mime: string; ext: string; originalName: string };

export async function validateImageUpload(value: FormDataEntryValue | null): Promise<ImageValidation> {
  if (!value || typeof value === "string") return { kind: "empty" };
  const file = value as File;
  if (!file.name || file.size === 0) return { kind: "empty" };
  if (file.size > MAX_IMAGE_BYTES) return { kind: "error", message: "Ukuran gambar maksimal 5 MB." };
  const buffer = Buffer.from(await file.arrayBuffer());
  const detected = detectImageMime(buffer);
  if (!detected) return { kind: "error", message: "Format gambar harus JPG, PNG, atau WebP." };
  return { kind: "ok", buffer, mime: detected.mime, ext: detected.ext, originalName: file.name.slice(0, 160) };
}
