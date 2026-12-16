import "server-only";
import { decryptText, safeDecryptText } from "../crypto";
import { query } from "../db";
import { ROLE_LABELS, type Role } from "../constants";

export type UserListItem = {
  id: string; name: string; email: string; role: Role; roleLabel: string; isActive: boolean;
  lastLoginAt: string | null; createdAt: string; isSelf?: boolean;
};

type UserRow = { id: string; name_enc: string; email_enc: string; role: Role; is_active: boolean; last_login_at: Date | null; created_at: Date };

export async function listUsers(): Promise<UserListItem[]> {
  const rows = await query<UserRow>(`SELECT id, name_enc, email_enc, role, is_active, last_login_at, created_at FROM users ORDER BY created_at ASC`);
  return rows.map((r) => ({
    id: r.id, name: safeDecryptText(r.name_enc), email: safeDecryptText(r.email_enc), role: r.role,
    roleLabel: ROLE_LABELS[r.role] ?? r.role, isActive: r.is_active,
    lastLoginAt: r.last_login_at ? new Date(r.last_login_at).toISOString() : null,
    createdAt: new Date(r.created_at).toISOString(),
  }));
}

export async function getUserById(id: string) {
  const rows = await query<UserRow>(`SELECT id, name_enc, email_enc, role, is_active, last_login_at, created_at FROM users WHERE id = $1 LIMIT 1`, [id]);
  const r = rows[0];
  if (!r) return null;
  return {
    id: r.id, name: decryptText(r.name_enc), email: decryptText(r.email_enc), role: r.role,
    roleLabel: ROLE_LABELS[r.role] ?? r.role, isActive: r.is_active,
    lastLoginAt: r.last_login_at ? new Date(r.last_login_at).toISOString() : null, createdAt: new Date(r.created_at).toISOString(),
  };
}

export async function getUserStats() {
  const rows = await query<{ role: Role; count: number; active: number }>(
    `SELECT role, COUNT(*)::int AS count, COUNT(*) FILTER (WHERE is_active)::int AS active FROM users GROUP BY role`,
  );
  const stats = { total: 0, active: 0, super_admin: 0, admin: 0, petugas: 0 };
  for (const r of rows) {
    stats.total += r.count; stats.active += r.active; stats[r.role] = r.count;
  }
  return stats;
}

export async function countActiveSuperAdmins(excludeId?: string): Promise<number> {
  const rows = await query<{ n: number }>(
    `SELECT COUNT(*)::int AS n FROM users WHERE role = 'super_admin' AND is_active = true ${excludeId ? "AND id <> $1" : ""}`,
    excludeId ? [excludeId] : [],
  );
  return rows[0]?.n ?? 0;
}
