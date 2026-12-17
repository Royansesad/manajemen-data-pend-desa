"use server";

import crypto from "node:crypto";
import type { PoolClient } from "pg";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { logActivity, requireActionPermission } from "../auth";
import { blindIndex, encryptText, searchTokens } from "../db-helpers";
import { isUuid, withTransaction } from "../db";
import { pgCode, safeActionMessage } from "../action-utils";
import { getAssetRawForForm } from "../data/assets";
import { fieldErrors, assetSchema, type ActionState } from "../validation";
import { ASSET_CATEGORY_CODES } from "../constants";

type AssetData = ReturnType<typeof assetSchema.parse>;
type Change = { label: string; oldValue: string; newValue: string };

const CONDITION_LABEL: Record<string, string> = { baik: "Baik", rusak_ringan: "Rusak Ringan", rusak_berat: "Rusak Berat" };

const ASSET_FIELDS = [
  "code", "name", "category", "condition", "quantity", "unit", "location_name", "latitude", "longitude",
  "acquisition_date", "notes",
] as const;

function readForm(formData: FormData): Record<string, string> {
  return Object.fromEntries(ASSET_FIELDS.map((k) => [k, String(formData.get(k) ?? "")] as [string, string]));
}

async function nextAssetCode(client: PoolClient, category: AssetData["category"]): Promise<string> {
  const prefix = ASSET_CATEGORY_CODES[category];
  for (;;) {
    const result = await client.query<{ value: string }>("SELECT nextval('asset_code_seq')::text AS value");
    const code = `AST-${prefix}-${result.rows[0].value.padStart(4, "0")}`;
    const codeIndex = blindIndex("asset_code", code);
    const duplicate = await client.query("SELECT 1 FROM assets WHERE code_bidx = $1 LIMIT 1", [codeIndex]);
    if (duplicate.rows.length === 0) return code;
  }
}

function displayFields(d: AssetData): Record<string, string> {
  return {
    "Kode aset": d.code, "Nama aset": d.name, "Kategori": d.category, "Kondisi": CONDITION_LABEL[d.condition] ?? d.condition,
    "Jumlah": `${d.quantity} ${d.unit}`, "Lokasi": d.location_name, "Latitude": String(d.latitude), "Longitude": String(d.longitude),
    "Tanggal perolehan": d.acquisition_date || "—", "Catatan": d.notes || "—",
  };
}

function buildChanges(oldData: AssetData, newData: AssetData): Change[] {
  const oldF = displayFields(oldData);
  const newF = displayFields(newData);
  const changes: Change[] = [];
  for (const label of Object.keys(newF)) {
    if (oldF[label] !== newF[label]) changes.push({ label, oldValue: oldF[label], newValue: newF[label] });
  }
  return changes;
}

export async function createAsset(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const values = readForm(formData);
  let user;
  try { user = await requireActionPermission("assets.create"); } catch (err) { return { ok: false, message: safeActionMessage(err), values }; }
  const parsed = assetSchema.safeParse({ ...values, code: "AST-XXX-0000" });
  if (!parsed.success) return { ok: false, errors: fieldErrors(parsed.error), message: "Periksa kembali data aset.", values };
  const id = crypto.randomUUID();

  try {
    const code = await withTransaction(async (client) => {
      const d: AssetData = { ...parsed.data, code: await nextAssetCode(client, parsed.data.category) };
      const codeIdx = blindIndex("asset_code", d.code);
      const changes: Change[] = Object.entries(displayFields(d)).map(([label, newValue]) => ({ label, oldValue: "", newValue }));
      await client.query(
        `INSERT INTO assets (id, code_enc, code_bidx, name_enc, category_bidx, condition_bidx, quantity, unit_enc,
          location_name_enc, latitude, longitude, acquisition_date_enc, notes_enc, search_tokens, created_by, updated_by)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$15)`,
        [id, encryptText(d.code), codeIdx, encryptText(d.name), blindIndex("asset_category", d.category),
          blindIndex("asset_condition", d.condition), d.quantity, encryptText(d.unit), encryptText(d.location_name),
          d.latitude, d.longitude, encryptText(d.acquisition_date), encryptText(d.notes), searchTokens(d.name, d.code), user.id],
      );
      await client.query(
        `INSERT INTO asset_history (asset_id, asset_code_enc, asset_name_enc, action, changes_enc, actor_id, actor_name_enc)
         VALUES ($1,$2,$3,'create',$4,$5,$6)`,
        [id, encryptText(d.code), encryptText(d.name), encryptText(JSON.stringify(changes)), user.id, encryptText(user.name)],
      );
      return d.code;
    });
    await logActivity({ userId: user.id, actorName: user.name, action: "create", entity: "asset", entityId: id, detail: `Menambah aset ${code}` });
  } catch (err) {
    if (pgCode(err) === "23505" || (err instanceof Error && err.message.startsWith("Kode aset"))) {
      return { ok: false, errors: { code: "Kode aset sudah digunakan. Gunakan kode lain." }, message: "Data aset gagal disimpan.", values };
    }
    return { ok: false, message: safeActionMessage(err), values };
  }
  revalidatePath("/dashboard", "layout");
  redirect("/dashboard/aset?pesan=ditambahkan");
}

export async function updateAsset(id: string, _prev: ActionState, formData: FormData): Promise<ActionState> {
  const values = readForm(formData);
  let user;
  try { user = await requireActionPermission("assets.edit"); } catch (err) { return { ok: false, message: safeActionMessage(err), values }; }
  if (!isUuid(id)) return { ok: false, message: "Aset tidak ditemukan.", values };

  try {
    const oldRaw = await getAssetRawForForm(id);
    if (!oldRaw) return { ok: false, message: "Aset tidak ditemukan.", values };
    values.code = oldRaw.code;
    const parsed = assetSchema.safeParse({ ...values, code: oldRaw.code });
    if (!parsed.success) return { ok: false, errors: fieldErrors(parsed.error), message: "Periksa kembali data aset.", values };
    const d = parsed.data;
    const oldData = assetSchema.parse(oldRaw);
    const changes = buildChanges(oldData, d);
    const codeIdx = blindIndex("asset_code", d.code);

    await withTransaction(async (client) => {
      const dup = await client.query(`SELECT 1 FROM assets WHERE code_bidx = $1 AND id <> $2 LIMIT 1`, [codeIdx, id]);
      if (dup.rowCount) throw new Error("Kode aset sudah digunakan. Gunakan kode lain.");
      await client.query(
        `UPDATE assets SET code_enc=$2, code_bidx=$3, name_enc=$4, category_bidx=$5, condition_bidx=$6, quantity=$7,
          unit_enc=$8, location_name_enc=$9, latitude=$10, longitude=$11, acquisition_date_enc=$12, notes_enc=$13,
          search_tokens=$14, updated_by=$15, updated_at=now() WHERE id=$1`,
        [id, encryptText(d.code), codeIdx, encryptText(d.name), blindIndex("asset_category", d.category),
          blindIndex("asset_condition", d.condition), d.quantity, encryptText(d.unit), encryptText(d.location_name),
          d.latitude, d.longitude, encryptText(d.acquisition_date), encryptText(d.notes), searchTokens(d.name, d.code), user.id],
      );
      if (changes.length) {
        await client.query(
          `INSERT INTO asset_history (asset_id, asset_code_enc, asset_name_enc, action, changes_enc, actor_id, actor_name_enc)
           VALUES ($1,$2,$3,'update',$4,$5,$6)`,
          [id, encryptText(d.code), encryptText(d.name), encryptText(JSON.stringify(changes)), user.id, encryptText(user.name)],
        );
      }
    });
    await logActivity({ userId: user.id, actorName: user.name, action: "update", entity: "asset", entityId: id, detail: `Memperbarui aset ${d.code}` });
  } catch (err) {
    if (pgCode(err) === "23505" || (err instanceof Error && err.message.startsWith("Kode aset"))) {
      return { ok: false, errors: { code: "Kode aset sudah digunakan. Gunakan kode lain." }, message: "Data aset gagal diperbarui.", values };
    }
    return { ok: false, message: safeActionMessage(err), values };
  }
  revalidatePath("/dashboard", "layout");
  redirect(`/dashboard/aset/${id}?pesan=diperbarui`);
}

export async function deleteAsset(id: string): Promise<void> {
  const user = await requireActionPermission("assets.delete");
  if (!isUuid(id)) throw new Error("Aset tidak ditemukan.");
  const oldRaw = await getAssetRawForForm(id);
  if (!oldRaw) throw new Error("Aset tidak ditemukan.");
  const oldData = assetSchema.parse(oldRaw);
  const changes: Change[] = [{ label: "Aset dihapus", oldValue: `${oldData.name} (${oldData.code})`, newValue: "—" }];

  await withTransaction(async (client) => {
    await client.query(
      `INSERT INTO asset_history (asset_id, asset_code_enc, asset_name_enc, action, changes_enc, actor_id, actor_name_enc)
       VALUES ($1,$2,$3,'delete',$4,$5,$6)`,
      [id, encryptText(oldData.code), encryptText(oldData.name), encryptText(JSON.stringify(changes)), user.id, encryptText(user.name)],
    );
    await client.query(`DELETE FROM assets WHERE id = $1`, [id]);
  });
  await logActivity({ userId: user.id, actorName: user.name, action: "delete", entity: "asset", entityId: id, detail: `Menghapus aset ${oldData.code}` });
  revalidatePath("/dashboard", "layout");
  redirect("/dashboard/aset?pesan=dihapus");
}
