/**
 * Memindahkan gambar terenkripsi dari kolom media_files.data_enc (dan sisa folder
 * lokal .data/media bila ada) ke Neon Object Storage bucket `gambar`, lalu
 * menghapus kolom data_enc. Jalankan: npm run media:migrate
 */
import { readdir, readFile, unlink } from "node:fs/promises";
import path from "node:path";
import { getPool } from "../lib/db";
import { isObjectStorageConfigured, mediaObjectKey, putEncryptedObject } from "../lib/storage";

async function listLocalMedia(): Promise<string[]> {
  const dir = path.join(process.env.MEDIA_STORAGE_DIR?.trim() || path.join(process.cwd(), ".data"), "media");
  try {
    const entries = await readdir(dir, { withFileTypes: true });
    return entries.filter((e) => e.isFile() && e.name.endsWith(".enc")).map((e) => e.name);
  } catch (err) {
    if (err && typeof err === "object" && "code" in err && (err as { code?: string }).code === "ENOENT") return [];
    throw err;
  }
}

async function main() {
  if (typeof process.loadEnvFile === "function") {
    try {
      process.loadEnvFile(path.resolve(process.cwd(), ".env.local"));
    } catch {
      /* .env.local opsional bila variabel sudah tersedia */
    }
  }
  if (!isObjectStorageConfigured()) {
    throw new Error("Kredensial Neon Object Storage belum diatur. Isi AWS_ENDPOINT_URL_S3, AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY, dan AWS_REGION.");
  }
  const pool = getPool();
  try {
    const column = await pool.query(
      `SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'media_files' AND column_name = 'data_enc'`,
    );
    if (column.rowCount) {
      const rows = await pool.query<{ id: string; stored_name: string; data_enc: Buffer | null }>(
        `SELECT id, stored_name, data_enc FROM media_files WHERE data_enc IS NOT NULL`,
      );
      console.log(`Memindahkan ${rows.rowCount} gambar ke Neon Object Storage…`);
      for (const row of rows.rows) {
        if (!row.data_enc) continue;
        await putEncryptedObject(row.stored_name, row.data_enc);
        console.log(`  ✓ ${row.stored_name} -> ${mediaObjectKey(row.stored_name)}`);
      }
      await pool.query(`ALTER TABLE media_files DROP COLUMN data_enc`);
      console.log("Selesai. Kolom media_files.data_enc dihapus.");
    } else {
      console.log("Kolom media_files.data_enc sudah tidak ada.");
    }

    const localFiles = await listLocalMedia();
    if (localFiles.length) {
      const dir = path.join(process.env.MEDIA_STORAGE_DIR?.trim() || path.join(process.cwd(), ".data"), "media");
      console.log(`Mengunggah ${localFiles.length} berkas lokal ke Neon Object Storage…`);
      for (const name of localFiles) {
        const file = path.join(dir, name);
        const bytes = await readFile(file);
        await putEncryptedObject(name, bytes);
        await unlink(file);
        console.log(`  ✓ ${name} -> ${mediaObjectKey(name)}`);
      }
    }
  } finally {
    await pool.end();
  }
}

main().catch((err) => {
  console.error("Migrasi gagal:", err instanceof Error ? err.message : err);
  process.exit(1);
});
