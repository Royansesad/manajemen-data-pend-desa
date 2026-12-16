import { readFileSync } from "node:fs";
import path from "node:path";
import { getPool } from "../lib/db";

async function main() {
  if (typeof process.loadEnvFile === "function") {
    try {
      process.loadEnvFile(path.resolve(process.cwd(), ".env.local"));
    } catch {
      /* .env.local optional bila variabel sudah tersedia */
    }
  }
  const sql = readFileSync(path.resolve(process.cwd(), "db/schema.sql"), "utf8");
  const pool = getPool();
  await pool.query(sql);
  const tables = await pool.query<{ table_name: string }>(
    "SELECT table_name FROM information_schema.tables WHERE table_schema='public' ORDER BY table_name",
  );
  console.log("Skema database siap. Tabel:", tables.rows.map((r) => r.table_name).join(", "));
  await pool.end();
}

main().catch((err) => {
  console.error("Gagal menyiapkan database:", err.message);
  process.exit(1);
});
