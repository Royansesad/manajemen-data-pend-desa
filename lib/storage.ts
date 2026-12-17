import "server-only";
import { DeleteObjectCommand, GetObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";

const MEDIA_PREFIX = "media/";
const DEFAULT_BUCKET = "gambar";

type StorageConfig = { client: S3Client; bucket: string };
let cached: StorageConfig | null = null;

function neonConfig(): StorageConfig {
  const endpoint = process.env.AWS_ENDPOINT_URL_S3?.trim();
  const accessKeyId = process.env.AWS_ACCESS_KEY_ID?.trim();
  const secretAccessKey = process.env.AWS_SECRET_ACCESS_KEY?.trim();
  if (!endpoint || !accessKeyId || !secretAccessKey) {
    throw new Error("Penyimpanan objek Neon belum diatur. Isi AWS_ENDPOINT_URL_S3, AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY, dan AWS_REGION.");
  }
  if (!cached) {
    cached = {
      bucket: process.env.NEON_STORAGE_BUCKET?.trim() || DEFAULT_BUCKET,
      client: new S3Client({
        region: process.env.AWS_REGION?.trim() || "us-east-2",
        endpoint,
        credentials: { accessKeyId, secretAccessKey },
        forcePathStyle: true,
        requestChecksumCalculation: "WHEN_REQUIRED",
      }),
    };
  }
  return cached;
}

export function isObjectStorageConfigured(): boolean {
  return Boolean(
    process.env.AWS_ENDPOINT_URL_S3?.trim() &&
    process.env.AWS_ACCESS_KEY_ID?.trim() &&
    process.env.AWS_SECRET_ACCESS_KEY?.trim(),
  );
}

/** Kunci objek di bucket Neon untuk satu berkas media terenkripsi. */
export function mediaObjectKey(storedName: string): string {
  return `${MEDIA_PREFIX}${storedName}`;
}

function notFoundError(): Error {
  const err = new Error("Objek gambar tidak ditemukan.");
  err.name = "NoSuchKey";
  return err;
}

export async function putEncryptedObject(storedName: string, encrypted: Buffer): Promise<void> {
  const config = neonConfig();
  await config.client.send(new PutObjectCommand({
    Bucket: config.bucket,
    Key: mediaObjectKey(storedName),
    Body: encrypted,
    ContentType: "application/octet-stream",
  }));
}

export async function getEncryptedObject(storedName: string): Promise<Buffer> {
  const config = neonConfig();
  const res = await config.client.send(new GetObjectCommand({ Bucket: config.bucket, Key: mediaObjectKey(storedName) }));
  if (!res.Body) throw notFoundError();
  const bytes = await res.Body.transformToByteArray();
  return Buffer.from(bytes);
}

export async function deleteEncryptedObject(storedName: string): Promise<void> {
  const config = neonConfig();
  await config.client.send(new DeleteObjectCommand({ Bucket: config.bucket, Key: mediaObjectKey(storedName) }));
}
