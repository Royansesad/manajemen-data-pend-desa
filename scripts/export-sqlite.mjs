// Ekspor seluruh database PostgreSQL (Neon) ke satu berkas SQLite.
// Penggunaan: node scripts/export-sqlite.mjs [path-output.sqlite]
// Default output: exports/desa-sukamaju-neon.sqlite (ditulis ulang setiap run).
//
// Pemetaan tipe PostgreSQL -> SQLite:
//   uuid/text/varchar/timestamptz -> TEXT (uuid apa adanya, timestamp ISO-8601)
//   boolean                       -> INTEGER (1/0)
//   smallint/integer/bigint       -> INTEGER
//   double precision/real/numeric -> REAL
//   text[] (search_tokens)        -> TEXT berisi JSON array
//   lainnya (bytea, dll.)         -> TEXT apa adanya
// PK, UNIQUE, NOT NULL, dan FK (termasuk ON DELETE) dipertahankan.
// Indeks sekunder dan constraint CHECK PostgreSQL tidak ikut diekspor
// (GIN tidak ada padanannya di SQLite); nilai sequence disimpan di tabel _sequences.
//
// Baris diambil per batch sebagai satu payload JSON hasil agregasi server-side
// (json_agg(row_to_json(...))) dengan beberapa koneksi paralel, karena jalur
// jaringan ke Neon dapat sangat lambat per koneksi.
import { existsSync, mkdirSync, rmSync } from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import pg from "pg";

const BATCH_SIZE = 200;
const CONCURRENCY = 8;
const MAX_ATTEMPTS = 3;

const root = process.cwd();
try {
  process.loadEnvFile(path.resolve(root, ".env.local"));
} catch {
  /* .env.local opsional bila DATABASE_URL sudah ada di environment */
}

const rawUrl = process.env.DATABASE_URL;
if (!rawUrl) {
  console.error("DATABASE_URL belum diatur (isi .env.local atau environment).");
  process.exit(1);
}

// Samakan penanganan sslmode dengan lib/db.ts.
let connectionString = rawUrl;
let wantsSsl = false;
try {
  const url = new URL(rawUrl);
  const sslMode = url.searchParams.get("sslmode")?.toLowerCase();
  const libpqCompat = url.searchParams.get("uselibpqcompat")?.toLowerCase() === "true";
  wantsSsl = sslMode === "require" || sslMode === "verify-ca" || sslMode === "verify-full" || sslMode === "prefer";
  if (!libpqCompat && (sslMode === "require" || sslMode === "verify-ca")) {
    connectionString = rawUrl.replace(/([?&]sslmode=)(require|verify-ca)(?=&|$)/i, "$1verify-full");
  } else if (!libpqCompat && sslMode === "prefer") {
    connectionString = `${rawUrl}${rawUrl.includes("?") ? "&" : "?"}uselibpqcompat=true`;
  }
} catch {
  wantsSsl = false;
}

const outArg = process.argv[2];
const outPath = outArg
  ? path.resolve(root, outArg)
  : path.resolve(root, "exports", "desa-sukamaju-neon.sqlite");

const PREFERRED_ORDER = [
  "users", "sessions", "login_attempts", "media_files", "residents",
  "letters", "news", "assets", "asset_history", "activity_logs",
];

const log = (msg) => console.log(`[${new Date().toISOString()}] ${msg}`);
const quoteIdent = (name) => `"${name.replaceAll('"', '""')}"`;

function sqliteType(col) {
  const udt = (col.udt_name || "").toLowerCase();
  const dt = (col.data_type || "").toLowerCase();
  if (udt.startsWith("_") || dt === "array") return "TEXT"; // array PG -> JSON teks
  if (["smallint", "integer", "bigint"].includes(udt)) return "INTEGER";
  if (udt === "bool" || dt === "boolean") return "INTEGER";
  if (["float8", "float4", "double precision", "real", "numeric", "decimal"].includes(udt) || dt.includes("double")) return "REAL";
  if (udt === "bytea") return "BLOB";
  return "TEXT";
}

function convertValue(value, col) {
  if (value === null || value === undefined) return null;
  if (Buffer.isBuffer(value)) return new Uint8Array(value);
  if (value instanceof Date) return value.toISOString();
  if (Array.isArray(value)) return JSON.stringify(value);
  if (typeof value === "boolean") return value ? 1 : 0;
  if (typeof value === "object") return JSON.stringify(value);
  return value;
}

const pool = new pg.Pool({
  connectionString,
  ...(wantsSsl ? { ssl: { rejectUnauthorized: true } } : {}),
  max: CONCURRENCY,
  connectionTimeoutMillis: 30_000,
  idleTimeoutMillis: 60_000,
});

async function fetchBatchJson(table, orderBy, offset) {
  let lastErr;
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    try {
      const res = await pool.query(
        `SELECT (SELECT json_agg(row_to_json(s))::text FROM (
           SELECT * FROM ${quoteIdent(table)} ORDER BY ${orderBy} LIMIT $1 OFFSET $2
         ) s) AS payload`,
        [BATCH_SIZE, offset],
      );
      const payload = res.rows[0]?.payload;
      return payload ? JSON.parse(payload) : [];
    } catch (err) {
      lastErr = err;
      log(`Retry batch ${table} offset=${offset} (percobaan ${attempt}/${MAX_ATTEMPTS}): ${err.message}`);
      await new Promise((r) => setTimeout(r, attempt * 3000));
    }
  }
  throw lastErr;
}

try {
  const tablesRes = await pool.query(
    `SELECT table_name FROM information_schema.tables
     WHERE table_schema = 'public' AND table_type = 'BASE TABLE' ORDER BY table_name`,
  );
  const found = tablesRes.rows.map((r) => r.table_name);
  const ordered = [
    ...PREFERRED_ORDER.filter((t) => found.includes(t)),
    ...found.filter((t) => !PREFERRED_ORDER.includes(t)),
  ];
  if (ordered.length === 0) throw new Error("Tidak ada tabel di skema public.");
  log(`Terhubung. Tabel ditemukan: ${ordered.join(", ")}`);

  const colsRes = await pool.query(
    `SELECT table_name, column_name, data_type, udt_name, is_nullable
     FROM information_schema.columns WHERE table_schema = 'public' ORDER BY table_name, ordinal_position`,
  );
  const columnsOf = new Map();
  for (const c of colsRes.rows) {
    if (!columnsOf.has(c.table_name)) columnsOf.set(c.table_name, []);
    columnsOf.get(c.table_name).push(c);
  }

  const pkRes = await pool.query(
    `SELECT kcu.table_name, kcu.column_name
     FROM information_schema.table_constraints tc
     JOIN information_schema.key_column_usage kcu
       ON tc.constraint_name = kcu.constraint_name AND tc.table_schema = kcu.table_schema
     WHERE tc.table_schema = 'public' AND tc.constraint_type = 'PRIMARY KEY'`,
  );
  const pkOf = new Map();
  for (const r of pkRes.rows) {
    if (!pkOf.has(r.table_name)) pkOf.set(r.table_name, []);
    pkOf.get(r.table_name).push(r.column_name);
  }

  const uqRes = await pool.query(
    `SELECT kcu.table_name, kcu.column_name
     FROM information_schema.table_constraints tc
     JOIN information_schema.key_column_usage kcu
       ON tc.constraint_name = kcu.constraint_name AND tc.table_schema = kcu.table_schema
     WHERE tc.table_schema = 'public' AND tc.constraint_type = 'UNIQUE'`,
  );
  const uniqueColsOf = new Map();
  for (const r of uqRes.rows) {
    if (!uniqueColsOf.has(r.table_name)) uniqueColsOf.set(r.table_name, new Set());
    uniqueColsOf.get(r.table_name).add(r.column_name);
  }
  // UNIQUE komposit tidak dibawa sebagai constraint kolom tunggal; hanya kolom tunggal yang dipertahankan.

  const fkRes = await pool.query(
    `SELECT tc.table_name AS "from_table", kcu.column_name AS "from_col",
            ccu.table_name AS "to_table", ccu.column_name AS "to_col",
            rc.delete_rule AS "delete_rule"
     FROM information_schema.table_constraints tc
     JOIN information_schema.key_column_usage kcu
       ON tc.constraint_name = kcu.constraint_name AND tc.table_schema = kcu.table_schema
     JOIN information_schema.constraint_column_usage ccu
       ON ccu.constraint_name = tc.constraint_name AND ccu.table_schema = tc.table_schema
     JOIN information_schema.referential_constraints rc
       ON rc.constraint_name = tc.constraint_name AND rc.constraint_schema = tc.table_schema
     WHERE tc.table_schema = 'public' AND tc.constraint_type = 'FOREIGN KEY'`,
  );
  const fksOf = new Map();
  for (const r of fkRes.rows) {
    if (!fksOf.has(r.from_table)) fksOf.set(r.from_table, []);
    fksOf.get(r.from_table).push(r);
  }

  const seqRes = await pool.query(
    `SELECT sequencename AS sequence_name, last_value::text AS last_value FROM pg_sequences WHERE schemaname = 'public' ORDER BY sequencename`,
  ).catch(() => ({ rows: [] }));

  mkdirSync(path.dirname(outPath), { recursive: true });
  for (const suffix of ["", "-wal", "-shm", "-journal"]) {
    if (existsSync(outPath + suffix)) rmSync(outPath + suffix);
  }

  const db = new DatabaseSync(outPath);
  const counts = {};
  try {
    db.exec("PRAGMA journal_mode = WAL");
    db.exec("PRAGMA synchronous = NORMAL");
    db.exec("PRAGMA foreign_keys = OFF");
    db.exec("BEGIN");
    db.exec("CREATE TABLE _export_meta (key TEXT PRIMARY KEY, value TEXT)");
    const metaIns = db.prepare("INSERT INTO _export_meta (key, value) VALUES (?, ?)");
    metaIns.run("source", "Neon PostgreSQL (schema public)");
    metaIns.run("exported_at", new Date().toISOString());
    metaIns.run("note", "Snapshot ekspor via scripts/export-sqlite.mjs. Kolom *_enc tetap terenkripsi AES-256-GCM; berkas ini juga memuat password_hash/token_hash sehingga harus diperlakukan sebagai data sensitif.");

    db.exec("CREATE TABLE _sequences (sequence_name TEXT PRIMARY KEY, last_value TEXT)");
    const seqIns = db.prepare("INSERT INTO _sequences (sequence_name, last_value) VALUES (?, ?)");
    for (const s of seqRes.rows) seqIns.run(s.sequence_name, s.last_value);

    for (const table of ordered) {
      const cols = columnsOf.get(table) || [];
      const pk = pkOf.get(table) || [];
      const uniqueCols = uniqueColsOf.get(table) || new Set();
      const colDefs = cols.map((c) => {
        const parts = [quoteIdent(c.column_name), sqliteType(c)];
        if (c.is_nullable === "NO") parts.push("NOT NULL");
        if (pk.length === 1 && pk[0] === c.column_name) parts.push("PRIMARY KEY");
        else if (uniqueCols.has(c.column_name)) parts.push("UNIQUE");
        return parts.join(" ");
      });
      if (pk.length > 1) colDefs.push(`PRIMARY KEY (${pk.map(quoteIdent).join(", ")})`);
      for (const fk of fksOf.get(table) || []) {
        const rule = (fk.delete_rule || "NO ACTION").toUpperCase();
        const onDelete = rule === "CASCADE" ? " ON DELETE CASCADE"
          : rule === "SET NULL" ? " ON DELETE SET NULL"
          : rule === "SET DEFAULT" ? " ON DELETE SET DEFAULT"
          : "";
        colDefs.push(`FOREIGN KEY (${quoteIdent(fk.from_col)}) REFERENCES ${quoteIdent(fk.to_table)}(${quoteIdent(fk.to_col)})${onDelete}`);
      }
      db.exec(`CREATE TABLE ${quoteIdent(table)} (${colDefs.join(", ")})`);

      const totalRes = await pool.query(`SELECT COUNT(*)::int AS n FROM ${quoteIdent(table)}`);
      const total = totalRes.rows[0].n;
      const orderBy = pk.length > 0 ? pk.map(quoteIdent).join(", ") : quoteIdent(cols[0].column_name);
      const colNames = cols.map((c) => c.column_name);
      const stmt = db.prepare(
        `INSERT INTO ${quoteIdent(table)} (${colNames.map(quoteIdent).join(", ")}) VALUES (${colNames.map(() => "?").join(", ")})`,
      );

      let inserted = 0;
      let nextOffset = 0;
      const workers = Array.from({ length: Math.min(CONCURRENCY, Math.max(1, Math.ceil(total / BATCH_SIZE))) }, async () => {
        for (;;) {
          const offset = nextOffset;
          if (offset >= total) return;
          nextOffset += BATCH_SIZE;
          const rows = await fetchBatchJson(table, orderBy, offset);
          for (const row of rows) {
            stmt.run(...cols.map((c) => convertValue(row[c.column_name], c)));
          }
          inserted += rows.length;
          log(`${table}: ${inserted}/${total} baris`);
        }
      });
      await Promise.all(workers);
      if (inserted !== total) {
        throw new Error(`Jumlah baris ${table} tidak cocok: terambil ${inserted}, total ${total}. Database mungkin berubah saat ekspor berlangsung.`);
      }
      counts[table] = inserted;
    }
    for (const [table, n] of Object.entries(counts)) metaIns.run(`count:${table}`, String(n));
    db.exec("COMMIT");
    const integrity = db.prepare("PRAGMA integrity_check").get();
    const integrityVal = Object.values(integrity || {})[0];
    if (integrityVal !== "ok") throw new Error(`integrity_check gagal: ${JSON.stringify(integrity)}`);
    db.exec("PRAGMA foreign_keys = ON");
    const fkCheck = db.prepare("PRAGMA foreign_key_check").all();
    db.exec("PRAGMA wal_checkpoint(TRUNCATE)");
    db.exec("VACUUM");
    if (fkCheck.length > 0) console.warn(`Peringatan: ${fkCheck.length} pelanggaran foreign_key_check di berkas hasil.`);
    console.log(`Berhasil: ${outPath}`);
    for (const table of ordered) console.log(`  ${table}: ${counts[table]}`);
    console.log(`  _sequences: ${seqRes.rows.length}`);
  } finally {
    db.close();
  }
} finally {
  await pool.end();
}
