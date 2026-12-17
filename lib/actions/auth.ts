"use server";

import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { blindIndex, decryptText, query } from "../db-helpers";
import { sha256Hex } from "../crypto";
import {
  createSession, getClientIpHash, getCurrentUser, getSessionToken, logActivity, revokeCurrentSession,
} from "../auth";
import { hashPassword, verifyPassword } from "../password";
import { changePasswordSchema, fieldErrors, loginSchema, type ActionState } from "../validation";

type UserRow = { id: string; name_enc: string; email_enc: string; password_hash: string; role: "super_admin" | "admin" | "petugas"; is_active: boolean };

const MAX_FAILED_ATTEMPTS = 5;
const MAX_FAILED_IP_ATTEMPTS = 25;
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
  const ipIdentifier = `ip:${ipHash}`;

  const attempts = await query<{ identifier: string; n: number }>(
    `SELECT identifier, COUNT(*)::int AS n FROM login_attempts
      WHERE identifier = ANY($1::text[]) AND success = false AND created_at > now() - ($2 || ' minutes')::interval
      GROUP BY identifier`,
    [[identifier, ipIdentifier], String(WINDOW_MINUTES)],
  );
  const emailFails = attempts.find((a) => a.identifier === identifier)?.n ?? 0;
  const ipFails = attempts.find((a) => a.identifier === ipIdentifier)?.n ?? 0;
  if (emailFails >= MAX_FAILED_ATTEMPTS || ipFails >= MAX_FAILED_IP_ATTEMPTS) {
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
    await query(
      `INSERT INTO login_attempts (identifier, success) VALUES ($1, false), ($2, false)`,
      [identifier, ipIdentifier],
    ).catch(() => undefined);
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

export async function changePassword(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, message: "Sesi Anda telah berakhir. Silakan masuk kembali." };
  const parsed = changePasswordSchema.safeParse({
    current_password: formData.get("current_password") ?? "",
    new_password: formData.get("new_password") ?? "",
    confirm_password: formData.get("confirm_password") ?? "",
  });
  if (!parsed.success) return { ok: false, errors: fieldErrors(parsed.error), message: "Periksa kembali isian kata sandi." };
  const { current_password, new_password } = parsed.data;

  try {
    const rows = await query<{ password_hash: string }>(`SELECT password_hash FROM users WHERE id = $1 LIMIT 1`, [user.id]);
    const currentHash = rows[0]?.password_hash;
    if (!currentHash) return { ok: false, message: "Akun tidak ditemukan." };
    const matches = await verifyPassword(current_password, currentHash);
    if (!matches) return { ok: false, errors: { current_password: "Kata sandi saat ini salah." }, message: "Kata sandi gagal diubah." };
    if (current_password === new_password) {
      return { ok: false, errors: { new_password: "Kata sandi baru harus berbeda dari kata sandi saat ini." }, message: "Kata sandi gagal diubah." };
    }
    const newHash = await hashPassword(new_password);
    await query(`UPDATE users SET password_hash = $2, updated_at = now() WHERE id = $1`, [user.id, newHash]);
    const token = await getSessionToken();
    if (token) {
      await query(
        `UPDATE sessions SET revoked_at = now() WHERE user_id = $1 AND revoked_at IS NULL AND token_hash <> $2`,
        [user.id, sha256Hex(token)],
      );
    }
    await logActivity({ userId: user.id, actorName: user.name, action: "update", entity: "auth", detail: "Mengganti kata sandi sendiri" });
  } catch {
    return { ok: false, message: "Kata sandi gagal diubah. Coba beberapa saat lagi." };
  }
  revalidatePath("/dashboard", "layout");
  redirect("/dashboard/akun?pesan=diubah");
}

export async function logoutAction(): Promise<void> {
  const user = await getCurrentUser();
  if (user) {
    await logActivity({ userId: user.id, actorName: user.name, action: "logout", entity: "auth" }).catch(() => undefined);
  }
  await revokeCurrentSession();
  redirect("/login");
}
