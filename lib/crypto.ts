import crypto from "node:crypto";

/**
 * Lapisan kriptografi aplikasi.
 * - Data teks: AES-256-GCM, IV acak 12 byte, auth tag 16 byte.
 * - Format tersimpan: v1.<iv_b64url>.<tag_b64url>.<ciphertext_b64url>
 * - Gambar: biner v1 || iv(12) || tag(16) || ciphertext.
 * - Blind index & token pencarian: HMAC-SHA256 dengan kunci turunan terpisah.
 * Kunci master berasal dari APP_ENCRYPTION_KEY (64 karakter hex = 32 byte).
 */

const VERSION = "v1";
const IV_LEN = 12;
const TAG_LEN = 16;

function masterKey(): Buffer {
  const raw = process.env.APP_ENCRYPTION_KEY;
  if (!raw || !/^[0-9a-fA-F]{64}$/.test(raw)) {
    throw new Error("APP_ENCRYPTION_KEY harus 64 karakter hex (32 byte).");
  }
  return Buffer.from(raw, "hex");
}

const derivedKeys = new Map<string, Buffer>();

function derive(info: string): Buffer {
  const cached = derivedKeys.get(info);
  if (cached) return cached;
  const key = Buffer.from(crypto.hkdfSync("sha256", masterKey(), Buffer.alloc(0), `desa-sukamaju:${info}`, 32));
  derivedKeys.set(info, key);
  return key;
}

export function encryptText(plain: string): string {
  const iv = crypto.randomBytes(IV_LEN);
  const cipher = crypto.createCipheriv("aes-256-gcm", derive("enc"), iv);
  const ct = Buffer.concat([cipher.update(Buffer.from(plain, "utf8")), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${VERSION}.${iv.toString("base64url")}.${tag.toString("base64url")}.${ct.toString("base64url")}`;
}

export function decryptText(payload: string | null | undefined): string {
  if (!payload) return "";
  const parts = payload.split(".");
  if (parts.length !== 4 || parts[0] !== VERSION) {
    throw new Error("Format ciphertext tidak dikenali.");
  }
  const [, ivB64, tagB64, ctB64] = parts;
  try {
    const iv = Buffer.from(ivB64, "base64url");
    const tag = Buffer.from(tagB64, "base64url");
    const ct = Buffer.from(ctB64, "base64url");
    const decipher = crypto.createDecipheriv("aes-256-gcm", derive("enc"), iv);
    decipher.setAuthTag(tag);
    return Buffer.concat([decipher.update(ct), decipher.final()]).toString("utf8");
  } catch {
    throw new Error("Gagal mendekripsi data: ciphertext rusak atau kunci salah.");
  }
}

/** Mengembalikan null bila gagal (untuk data lama/rusak di tampilan daftar). */
export function safeDecryptText(payload: string | null | undefined): string {
  try {
    return decryptText(payload);
  } catch {
    return "[data tidak dapat didekripsi]";
  }
}

export function encryptBuffer(plain: Buffer): Buffer {
  const iv = crypto.randomBytes(IV_LEN);
  const cipher = crypto.createCipheriv("aes-256-gcm", derive("enc"), iv);
  const ct = Buffer.concat([cipher.update(plain), cipher.final()]);
  const tag = cipher.getAuthTag();
  return Buffer.concat([Buffer.from(VERSION, "ascii"), iv, tag, ct]);
}

export function decryptBuffer(payload: Buffer): Buffer {
  const headerLen = Buffer.byteLength(VERSION, "ascii");
  if (!payload || payload.length < headerLen + IV_LEN + TAG_LEN || payload.subarray(0, headerLen).toString("ascii") !== VERSION) {
    throw new Error("Format file terenkripsi tidak dikenali.");
  }
  const iv = payload.subarray(headerLen, headerLen + IV_LEN);
  const tag = payload.subarray(headerLen + IV_LEN, headerLen + IV_LEN + TAG_LEN);
  const ct = payload.subarray(headerLen + IV_LEN + TAG_LEN);
  try {
    const decipher = crypto.createDecipheriv("aes-256-gcm", derive("enc"), iv);
    decipher.setAuthTag(tag);
    return Buffer.concat([decipher.update(ct), decipher.final()]);
  } catch {
    throw new Error("Gagal mendekripsi file: ciphertext rusak atau kunci salah.");
  }
}

/** Normalisasi nilai sebelum di-indeks: huruf kecil, hanya alfanumerik. */
export function normalizeIndexValue(value: string): string {
  return value.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "");
}

/** Blind index deterministik untuk exact-match/filter. */
export function blindIndex(namespace: string, value: string): string {
  return crypto
    .createHmac("sha256", derive("bidx"))
    .update(`${namespace}:${normalizeIndexValue(value)}`)
    .digest("hex");
}

function trigramToken(trigram: string): string {
  return crypto.createHmac("sha256", derive("search")).update(trigram).digest("hex").slice(0, 32);
}

function trigramsOfTerm(term: string): string[] {
  const out: string[] = [];
  for (let i = 0; i + 3 <= term.length; i++) out.push(term.slice(i, i + 3));
  return out;
}

/** Token trigram untuk pencarian substring (nama, NIK, judul, kode). */
export function searchTokens(...values: string[]): string[] {
  const set = new Set<string>();
  for (const value of values) {
    const normalized = normalizeIndexValue(value);
    if (!normalized) continue;
    for (const token of trigramsOfTerm(normalized)) set.add(trigramToken(token));
  }
  return [...set];
}

/** Token query: setiap kata >= 3 karakter diwajibkan ada (AND). */
export function querySearchTokens(query: string): string[] | null {
  const terms = query
    .trim()
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .map((t) => t.replace(/[^a-z0-9]/g, ""))
    .filter((t) => t.length >= 3);
  if (terms.length === 0) return null;
  const set = new Set<string>();
  for (const term of terms) for (const token of trigramsOfTerm(term)) set.add(trigramToken(token));
  return [...set];
}

export function sha256Hex(value: string): string {
  return crypto.createHash("sha256").update(value).digest("hex");
}

export function newOpaqueToken(bytes = 32): string {
  return crypto.randomBytes(bytes).toString("base64url");
}
