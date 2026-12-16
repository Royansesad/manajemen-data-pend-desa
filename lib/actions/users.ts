"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { logActivity, requireActionPermission } from "../auth";
import { blindIndex, encryptText } from "../db-helpers";
import { isUuid, query, withTransaction } from "../db";
import { pgCode, safeActionMessage } from "../action-utils";
import { countActiveSuperAdmins, getUserById } from "../data/users";
import { hashPassword } from "../password";
import { fieldErrors, userCreateSchema, userUpdateSchema, type ActionState } from "../validation";

function readForm(formData: FormData) {
  return {
    name: formData.get("name") ?? "",
    email: formData.get("email") ?? "",
    role: formData.get("role") ?? "",
    is_active: formData.get("is_active") === "on" ? "on" : undefined,
    password: formData.get("password") ?? "",
  };
}

export async function createUser(_prev: ActionState, formData: FormData): Promise<ActionState> {
  let actor;
  try { actor = await requireActionPermission("users.manage"); } catch (err) { return { ok: false, message: safeActionMessage(err) }; }
  const parsed = userCreateSchema.safeParse(readForm(formData));
  if (!parsed.success) return { ok: false, errors: fieldErrors(parsed.error), message: "Periksa kembali data pengguna." };
  const d = parsed.data;
  try {
    const idx = blindIndex("user_email", d.email);
    const dup = await query(`SELECT 1 FROM users WHERE email_bidx = $1 LIMIT 1`, [idx]);
    if (dup.length) return { ok: false, errors: { email: "Email sudah digunakan oleh akun lain." }, message: "Pengguna gagal ditambahkan." };
    const hash = await hashPassword(d.password);
    const rows = await query<{ id: string }>(
      `INSERT INTO users (name_enc, email_enc, email_bidx, password_hash, role, is_active)
       VALUES ($1,$2,$3,$4,$5,$6) RETURNING id`,
      [encryptText(d.name), encryptText(d.email), idx, hash, d.role, d.is_active === "on"],
    );
    await logActivity({ userId: actor.id, actorName: actor.name, action: "create", entity: "user", entityId: rows[0].id, detail: `Membuat akun ${d.email} (${d.role})` });
  } catch (err) {
    if (pgCode(err) === "23505") return { ok: false, errors: { email: "Email sudah digunakan oleh akun lain." }, message: "Pengguna gagal ditambahkan." };
    return { ok: false, message: safeActionMessage(err) };
  }
  revalidatePath("/dashboard", "layout");
  redirect("/dashboard/pengguna?pesan=ditambahkan");
}

export async function updateUser(_prev: ActionState, formData: FormData): Promise<ActionState> {
  let actor;
  try { actor = await requireActionPermission("users.manage"); } catch (err) { return { ok: false, message: safeActionMessage(err) }; }
  const parsed = userUpdateSchema.safeParse({ id: formData.get("id") ?? "", ...readForm(formData) });
  if (!parsed.success) return { ok: false, errors: fieldErrors(parsed.error), message: "Periksa kembali data pengguna." };
  const d = parsed.data;
  if (!isUuid(d.id)) return { ok: false, message: "Pengguna tidak ditemukan." };
  const newActive = d.is_active === "on";
  if (d.id === actor.id && !newActive) return { ok: false, errors: { is_active: "Anda tidak dapat menonaktifkan akun sendiri." }, message: "Perubahan gagal disimpan." };

  try {
    const target = await getUserById(d.id);
    if (!target) return { ok: false, message: "Pengguna tidak ditemukan." };
    if (target.role === "super_admin" && target.isActive && (d.role !== "super_admin" || !newActive)) {
      const others = await countActiveSuperAdmins(d.id);
      if (others === 0) return { ok: false, errors: { role: "Harus ada minimal satu Super Admin aktif." }, message: "Perubahan gagal disimpan." };
    }
    const idx = blindIndex("user_email", d.email);
    const dup = await query(`SELECT 1 FROM users WHERE email_bidx = $1 AND id <> $2 LIMIT 1`, [idx, d.id]);
    if (dup.length) return { ok: false, errors: { email: "Email sudah digunakan oleh akun lain." }, message: "Perubahan gagal disimpan." };
    const newHash = d.password ? await hashPassword(d.password) : null;

    await withTransaction(async (client) => {
      await client.query(
        `UPDATE users SET name_enc=$2, email_enc=$3, email_bidx=$4, role=$5, is_active=$6,
          password_hash=COALESCE($7, password_hash), updated_at=now() WHERE id=$1`,
        [d.id, encryptText(d.name), encryptText(d.email), idx, d.role, newActive, newHash],
      );
      if (!newActive || newHash) {
        await client.query(`UPDATE sessions SET revoked_at = now() WHERE user_id = $1 AND revoked_at IS NULL`, [d.id]);
      }
    });
    await logActivity({ userId: actor.id, actorName: actor.name, action: "update", entity: "user", entityId: d.id, detail: `Memperbarui akun ${d.email} (${d.role})` });
  } catch (err) {
    if (pgCode(err) === "23505") return { ok: false, errors: { email: "Email sudah digunakan oleh akun lain." }, message: "Perubahan gagal disimpan." };
    return { ok: false, message: safeActionMessage(err) };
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
  if (target.role === "super_admin" && target.isActive) {
    const others = await countActiveSuperAdmins(id);
    if (others === 0) throw new Error("Tidak dapat menghapus Super Admin aktif terakhir.");
  }
  const rows = await query<{ id: string }>(`DELETE FROM users WHERE id = $1 RETURNING id`, [id]);
  if (!rows.length) throw new Error("Pengguna tidak ditemukan.");
  await logActivity({ userId: actor.id, actorName: actor.name, action: "delete", entity: "user", entityId: id, detail: `Menghapus akun ${target.email}` });
  revalidatePath("/dashboard", "layout");
  redirect("/dashboard/pengguna?pesan=dihapus");
}
