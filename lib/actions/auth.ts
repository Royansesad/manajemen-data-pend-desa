"use server";

import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { blindIndex, decryptText, query } from "../db-helpers";
import {
  createSession, getClientIpHash, getCurrentUser, logActivity, revokeCurrentSession,
} from "../auth";
import { fieldErrors, loginSchema, type ActionState } from "../validation";

type UserRow = { id: string; name_enc: string; email_enc: string; password_hash: string; role: "super_admin" | "admin" | "petugas"; is_active: boolean };

const MAX_FAILED_ATTEMPTS = 5;
const WINDOW_MINUTES = 15;

export async function loginAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = loginSchema.safeParse({
    email: formData.get("email") ?? "",
    password: formData.get("password") ?? "",
  });
  if (!parsed.success) return { ok: false, errors: fieldErrors(parsed.error) };
  const { email, password } = parsed.data;

  const ipHash = await getClientIpHash();
  const emailIdx = blindIndex("user_email", email);
  const identifier = `${emailIdx}:${ipHash}`;

  const attempts = await query<{ n: number }>(
    `SELECT COUNT(*)::int AS n FROM login_attempts
      WHERE identifier = $1 AND success = false AND created_at > now() - ($2 || ' minutes')::interval`,
    [identifier, String(WINDOW_MINUTES)],
  );
  if ((attempts[0]?.n ?? 0) >= MAX_FAILED_ATTEMPTS) {
    return { ok: false, message: `Terlalu banyak percobaan gagal. Coba lagi dalam ${WINDOW_MINUTES} menit.` };
  }

  let user: UserRow | undefined;
  try {
    const rows = await query<UserRow>(
      `SELECT id, name_enc, email_enc, password_hash, role, is_active FROM users WHERE email_bidx = $1 LIMIT 1`,
      [emailIdx],
    );
    user = rows[0];
  } catch {
    return { ok: false, message: "Layanan sedang tidak tersedia. Coba beberapa saat lagi." };
  }

  const valid = user ? await bcrypt.compare(password, user.password_hash) : false;
  if (!user || !valid || !user.is_active) {
    await query(`INSERT INTO login_attempts (identifier, success) VALUES ($1, false)`, [identifier]).catch(() => undefined);
    // Catatan: pesan seragam untuk mencegah enumerasi akun.
    return { ok: false, message: "Email atau kata sandi salah, atau akun tidak aktif." };
  }

  try {
    await query(`INSERT INTO login_attempts (identifier, success) VALUES ($1, true)`, [identifier]);
    await query(`DELETE FROM login_attempts WHERE created_at < now() - interval '2 days'`).catch(() => undefined);
    await query(`UPDATE users SET last_login_at = now(), updated_at = now() WHERE id = $1`, [user.id]);
    await createSession(user.id, ipHash);
    await logActivity({
      userId: user.id, actorName: decryptText(user.name_enc), action: "login", entity: "auth", ipHash,
    });
  } catch {
    return { ok: false, message: "Gagal membuat sesi. Coba beberapa saat lagi." };
  }
  redirect("/dashboard");
}

export async function logoutAction(): Promise<void> {
  const user = await getCurrentUser();
  if (user) {
    await logActivity({ userId: user.id, actorName: user.name, action: "logout", entity: "auth" }).catch(() => undefined);
  }
  await revokeCurrentSession();
  redirect("/login");
}
