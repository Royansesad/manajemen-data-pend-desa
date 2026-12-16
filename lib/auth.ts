import "server-only";
import { cache } from "react";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { can, type Permission, type Role } from "./constants";
import { blindIndex, decryptText, encryptText, newOpaqueToken, sha256Hex } from "./crypto";
import { query } from "./db";

export const SESSION_COOKIE = process.env.SESSION_COOKIE_NAME || "desa_session";
export const SESSION_TTL_MS = 8 * 60 * 60 * 1000; // 8 jam

export type SessionUser = {
  id: string;
  name: string;
  email: string;
  role: Role;
};

type SessionRow = {
  id: string;
  name_enc: string;
  email_enc: string;
  role: Role;
  session_id: string;
};

export const getCurrentUser = cache(async (): Promise<SessionUser | null> => {
  let token: string | undefined;
  try {
    token = (await cookies()).get(SESSION_COOKIE)?.value;
  } catch {
    return null;
  }
  if (!token) return null;
  const rows = await query<SessionRow>(
    `SELECT u.id, u.name_enc, u.email_enc, u.role, s.id AS session_id
       FROM sessions s
       JOIN users u ON u.id = s.user_id
      WHERE s.token_hash = $1
        AND s.revoked_at IS NULL
        AND s.expires_at > now()
        AND u.is_active = true
      LIMIT 1`,
    [sha256Hex(token)],
  );
  const row = rows[0];
  if (!row) return null;
  return {
    id: row.id,
    name: decryptText(row.name_enc),
    email: decryptText(row.email_enc),
    role: row.role,
  };
});

export async function requireUser(): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

/** Proteksi halaman: wajib login dan memiliki izin; selain itu dialihkan. */
export async function requirePermission(permission: Permission): Promise<SessionUser> {
  const user = await requireUser();
  if (!can(user.role, permission)) redirect("/dashboard?akses=ditolak");
  return user;
}

/** Proteksi aksi server: mengembalikan user atau melempar error yang aman ditampilkan. */
export async function requireActionPermission(permission: Permission): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) throw new Error("Sesi Anda telah berakhir. Silakan masuk kembali.");
  if (!can(user.role, permission)) throw new Error("Anda tidak memiliki izin untuk tindakan ini.");
  return user;
}

export async function getSessionToken(): Promise<string | undefined> {
  return (await cookies()).get(SESSION_COOKIE)?.value;
}

export async function createSession(userId: string, ipHash: string): Promise<void> {
  const token = newOpaqueToken(32);
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);
  await query(
    `INSERT INTO sessions (user_id, token_hash, expires_at, ip_hash) VALUES ($1, $2, $3, $4)`,
    [userId, sha256Hex(token), expiresAt, ipHash],
  );
  // Bersihkan sesi kedaluwarsa secara berkala (best-effort).
  await query(`DELETE FROM sessions WHERE expires_at < now() - interval '1 day'`).catch(() => undefined);
  const store = await cookies();
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });
}

export async function revokeCurrentSession(): Promise<void> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (token) {
    await query(`UPDATE sessions SET revoked_at = now() WHERE token_hash = $1`, [sha256Hex(token)]);
  }
  store.delete(SESSION_COOKIE);
}

export async function getClientIpHash(): Promise<string> {
  const h = await headers();
  const forwarded = h.get("x-forwarded-for")?.split(",")[0]?.trim();
  const ip = forwarded || h.get("x-real-ip") || "lokal";
  return sha256Hex(`ip:${ip}:${process.env.APP_ENCRYPTION_KEY?.slice(0, 24) ?? "dev"}`);
}

export async function logActivity(input: {
  userId?: string | null;
  actorName: string;
  action: string;
  entity: string;
  entityId?: string | null;
  detail?: string;
  ipHash?: string | null;
}): Promise<void> {
  try {
    await query(
      `INSERT INTO activity_logs (user_id, actor_name_enc, action, entity, entity_id, detail_enc, ip_hash)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [
        input.userId ?? null,
        encryptText(input.actorName),
        input.action,
        input.entity,
        input.entityId ?? null,
        input.detail ? encryptText(input.detail) : null,
        input.ipHash ?? null,
      ],
    );
  } catch (err) {
    console.error("[audit] gagal mencatat aktivitas:", err instanceof Error ? err.message : "unknown");
  }
}

export { blindIndex };
