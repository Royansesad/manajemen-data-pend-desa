"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { logActivity, requireActionPermission } from "../auth";
import { blindIndex, encryptText } from "../db-helpers";
import { isUuid, query, withTransaction } from "../db";
import { pgCode, safeActionMessage } from "../action-utils";
import { getUserById } from "../data/users";
import { hashPassword } from "../password";
import { fieldErrors, userCreateSchema, userUpdateSchema, type ActionState } from "../validation";

function readForm(formData: FormData): Record<string, string> {
  return {
    name: String(formData.get("name") ?? ""),
    email: String(formData.get("email") ?? ""),
    role: String(formData.get("role") ?? ""),
    is_active: formData.get("is_active") === "on" ? "on" : "",
    password: String(formData.get("password") ?? ""),
  };
}

export async function createUser(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const values = readForm(formData);
  let actor;
  try { actor = await requireActionPermission("users.manage"); } catch (err) { return { ok: false, message: safeActionMessage(err), values }; }
  const parsed = userCreateSchema.safeParse(values);
  if (!parsed.success) return { ok: false, errors: fieldErrors(parsed.error), message: "Periksa kembali data pengguna.", values };
  const d = parsed.data;
  try {
    const idx = blindIndex("user_email", d.email);
    const dup = await query(`SELECT 1 FROM users WHERE email_bidx = $1 LIMIT 1`, [idx]);
    if (dup.length) return { ok: false, errors: { email: "Email sudah digunakan oleh akun lain." }, message: "Pengguna gagal ditambahkan.", values };
    const hash = await hashPassword(d.password);
    const rows = await query<{ id: string }>(
      `INSERT INTO users (name_enc, email_enc, email_bidx, password_hash, role, is_active)
       VALUES ($1,$2,$3,$4,$5,$6) RETURNING id`,
      [encryptText(d.name), encryptText(d.email), idx, hash, d.role, d.is_active === "on"],
    );
    await logActivity({ userId: actor.id, actorName: actor.name, action: "create", entity: "user", entityId: rows[0].id, detail: `Membuat akun ${d.email} (${d.role})` });
  } catch (err) {
    if (pgCode(err) === "23505") return { ok: false, errors: { email: "Email sudah digunakan oleh akun lain." }, message: "Pengguna gagal ditambahkan.", values };
    return { ok: false, message: safeActionMessage(err), values };
  }
  revalidatePath("/dashboard", "layout");
  redirect("/dashboard/pengguna?pesan=ditambahkan");
}

export async function updateUser(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const values = readForm(formData);
  let actor;
  try { actor = await requireActionPermission("users.manage"); } catch (err) { return { ok: false, message: safeActionMessage(err), values }; }
  const parsed = userUpdateSchema.safeParse({ id: String(formData.get("id") ?? ""), ...values });
  if (!parsed.success) return { ok: false, errors: fieldErrors(parsed.error), message: "Periksa kembali data pengguna.", values };
  const d = parsed.data;
  if (!isUuid(d.id)) return { ok: false, message: "Pengguna tidak ditemukan.", values };
  const newActive = d.is_active === "on";
  if (d.id === actor.id && !newActive) return { ok: false, errors: { is_active: "Anda tidak dapat menonaktifkan akun sendiri." }, message: "Perubahan gagal disimpan.", values };

  try {
    const idx = blindIndex("user_email", d.email);
    const newHash = d.password ? await hashPassword(d.password) : null;

    const failure = await withTransaction<{ errors?: Record<string, string>; message: string } | null>(async (client): Promise<{ errors?: Record<string, string>; message: string } | null> => {
      // Kunci bersama agar dua perubahan bersamaan tidak menghabiskan Super Admin aktif.
      await client.query(`SELECT pg_advisory_xact_lock(hashtext('users_admin_guard'))`);
      const targetRows = await client.query<{ role: string; is_active: boolean }>(
        `SELECT role, is_active FROM users WHERE id = $1 FOR UPDATE`,
        [d.id],
      );
      const target = targetRows.rows[0];
      if (!target) return { message: "Pengguna tidak ditemukan." };
      if (target.role === "super_admin" && target.is_active && (d.role !== "super_admin" || !newActive)) {
        const others = await client.query<{ n: number }>(
          `SELECT COUNT(*)::int AS n FROM users WHERE role = 'super_admin' AND is_active = true AND id <> $1`,
          [d.id],
        );
        if ((others.rows[0]?.n ?? 0) === 0) {
          return { errors: { role: "Harus ada minimal satu Super Admin aktif." }, message: "Perubahan gagal disimpan." };
        }
      }
      const dup = await client.query(`SELECT 1 FROM users WHERE email_bidx = $1 AND id <> $2 LIMIT 1`, [idx, d.id]);
      if (dup.rowCount) {
        return { errors: { email: "Email sudah digunakan oleh akun lain." }, message: "Perubahan gagal disimpan." };
      }
      await client.query(
        `UPDATE users SET name_enc=$2, email_enc=$3, email_bidx=$4, role=$5, is_active=$6,
          password_hash=COALESCE($7, password_hash), updated_at=now() WHERE id=$1`,
        [d.id, encryptText(d.name), encryptText(d.email), idx, d.role, newActive, newHash],
      );
      if (!newActive || newHash) {
        await client.query(`UPDATE sessions SET revoked_at = now() WHERE user_id = $1 AND revoked_at IS NULL`, [d.id]);
      }
      return null;
    });
    if (failure) return { ok: false, ...failure, values };
    await logActivity({ userId: actor.id, actorName: actor.name, action: "update", entity: "user", entityId: d.id, detail: `Memperbarui akun ${d.email} (${d.role})` });
  } catch (err) {
    if (pgCode(err) === "23505") return { ok: false, errors: { email: "Email sudah digunakan oleh akun lain." }, message: "Perubahan gagal disimpan.", values };
    return { ok: false, message: safeActionMessage(err), values };
  }
  revalidatePath("/dashboard", "layout");
  redirect("/dashboard/pengguna?pesan=diperbarui");
}

export async function deleteUser(id: string): Promise<void> {
  const actor = await requireActionPermission("users.manage");
  if (!isUuid(id)) throw new Error("Pengguna tidak ditemukan.");
  if (id === actor.id) throw new Error("Anda tidak dapat menghapus akun sendiri.");
  const target = await getUserById(id);
  if (!target) throw new Error("Pengguna tidak ditemukan.");
  try {
    await withTransaction(async (client) => {
      await client.query(`SELECT pg_advisory_xact_lock(hashtext('users_admin_guard'))`);
      const rows = await client.query<{ role: string; is_active: boolean }>(
        `SELECT role, is_active FROM users WHERE id = $1 FOR UPDATE`,
        [id],
      );
      const current = rows.rows[0];
      if (!current) throw new Error("Pengguna tidak ditemukan.");
      if (current.role === "super_admin" && current.is_active) {
        const others = await client.query<{ n: number }>(
          `SELECT COUNT(*)::int AS n FROM users WHERE role = 'super_admin' AND is_active = true AND id <> $1`,
          [id],
        );
        if ((others.rows[0]?.n ?? 0) === 0) throw new Error("Tidak dapat menghapus Super Admin aktif terakhir.");
      }
      await client.query(`DELETE FROM users WHERE id = $1`, [id]);
    });
  } catch (err) {
    throw new Error(safeActionMessage(err));
  }
  await logActivity({ userId: actor.id, actorName: actor.name, action: "delete", entity: "user", entityId: id, detail: `Menghapus akun ${target.email}` });
  revalidatePath("/dashboard", "layout");
  redirect("/dashboard/pengguna?pesan=dihapus");
}
