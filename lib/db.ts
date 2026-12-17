import { Pool, type PoolClient, type QueryResultRow } from "pg";

declare global {
  var __desaPool: Pool | undefined;
}

export function getPool(): Pool {
  if (!globalThis.__desaPool) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) throw new Error("DATABASE_URL belum diatur.");
    // Verifikasi sertifikat TLS tetap aktif bila URL meminta SSL (mis. Neon sslmode=require).
    let wantsSsl = false;
    try {
      const url = new URL(connectionString);
      const sslMode = url.searchParams.get("sslmode")?.toLowerCase();
      wantsSsl = sslMode === "require" || sslMode === "verify-ca" || sslMode === "verify-full" || url.searchParams.get("ssl") === "true";
    } catch {
      wantsSsl = false;
    }
    globalThis.__desaPool = new Pool({
      connectionString,
      ...(wantsSsl ? { ssl: { rejectUnauthorized: true } } : {}),
      max: 10,
      idleTimeoutMillis: 15_000,
      connectionTimeoutMillis: 15_000,
      allowExitOnIdle: false,
    });
    globalThis.__desaPool.on("error", (err) => {
      console.error("[db] idle client error:", err.message);
    });
  }
  return globalThis.__desaPool;
}

export async function query<T extends QueryResultRow = QueryResultRow>(
  text: string,
  params: unknown[] = [],
): Promise<T[]> {
  const res = await getPool().query<T>(text, params);
  return res.rows;
}

export async function withTransaction<T>(fn: (client: PoolClient) => Promise<T>): Promise<T> {
  const client = await getPool().connect();
  try {
    await client.query("BEGIN");
    const result = await fn(client);
    await client.query("COMMIT");
    return result;
  } catch (err) {
    await client.query("ROLLBACK").catch(() => undefined);
    throw err;
  } finally {
    client.release();
  }
}

export function isUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
}
