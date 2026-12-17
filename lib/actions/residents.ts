"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getClientIpHash, logActivity, requireActionPermission } from "../auth";
import { blindIndex, encryptText, searchTokens, withTransaction } from "../db-helpers";
import { isUuid, query } from "../db";
import { pgCode, safeActionMessage } from "../action-utils";
import { parseBirthDate, fieldErrors, residentSchema, type ActionState } from "../validation";

function encColumns(data: ReturnType<typeof residentSchema.parse>) {
  const parsedDate = parseBirthDate(data.birth_date);
  return {
    nik_enc: encryptText(data.nik),
    nik_bidx: blindIndex("nik", data.nik),
    name_enc: encryptText(data.name),
    family_card_enc: encryptText(data.family_card),
    family_card_bidx: blindIndex("kk", data.family_card),
    gender_enc: encryptText(data.gender),
    gender_bidx: blindIndex("gender", data.gender),
    birth_place_enc: encryptText(data.birth_place),
    birth_date_enc: encryptText(data.birth_date),
    birth_year: parsedDate?.year ?? new Date().getFullYear(),
    religion_enc: encryptText(data.religion),
    religion_bidx: blindIndex("religion", data.religion),
    marital_status_enc: encryptText(data.marital_status),
    marital_status_bidx: blindIndex("marital", data.marital_status),
    education_enc: encryptText(data.education),
    education_bidx: blindIndex("education", data.education),
    occupation_enc: encryptText(data.occupation),
    occupation_bidx: blindIndex("occupation", data.occupation),
    blood_type_enc: encryptText(data.blood_type),
    phone_enc: encryptText(data.phone),
    email_enc: encryptText(data.email),
    address_enc: encryptText(data.address),
    rt_enc: encryptText(data.rt),
    rw_enc: encryptText(data.rw),
    hamlet_enc: encryptText(data.hamlet),
    hamlet_bidx: blindIndex("hamlet", data.hamlet),
    postal_code_enc: encryptText(data.postal_code),
    residency_status_enc: encryptText(data.residency_status),
    residency_status_bidx: blindIndex("residency", data.residency_status),
    latitude: data.latitude,
    longitude: data.longitude,
    search_tokens: searchTokens(data.name, data.nik),
  };
}

const RESIDENT_FIELDS = [
  "nik", "name", "family_card", "gender", "birth_place", "birth_date", "religion", "marital_status",
  "education", "occupation", "blood_type", "phone", "email", "address", "rt", "rw", "hamlet",
  "postal_code", "residency_status", "latitude", "longitude",
] as const;

function readForm(formData: FormData): Record<string, string> {
  return Object.fromEntries(RESIDENT_FIELDS.map((k) => [k, String(formData.get(k) ?? "")] as [string, string]));
}

export async function createResident(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const values = readForm(formData);
  let user;
  try { user = await requireActionPermission("residents.create"); } catch (err) { return { ok: false, message: safeActionMessage(err), values }; }
  const parsed = residentSchema.safeParse(values);
  if (!parsed.success) return { ok: false, errors: fieldErrors(parsed.error), message: "Periksa kembali data yang diisi.", values };

  const d = parsed.data;
  const c = encColumns(d);
  const ipHash = await getClientIpHash();
  try {
    const dup = await query<{ id: string }>(`SELECT id FROM residents WHERE nik_bidx = $1 LIMIT 1`, [c.nik_bidx]);
    if (dup.length) return { ok: false, errors: { nik: "NIK sudah terdaftar sebagai penduduk lain." }, message: "Data gagal disimpan.", values };
    await query(
      `INSERT INTO residents (nik_enc, nik_bidx, name_enc, family_card_enc, family_card_bidx, gender_enc, gender_bidx,
        birth_place_enc, birth_date_enc, birth_year, religion_enc, religion_bidx, marital_status_enc, marital_status_bidx,
        education_enc, education_bidx, occupation_enc, occupation_bidx, blood_type_enc, phone_enc, email_enc, address_enc,
        rt_enc, rw_enc, hamlet_enc, hamlet_bidx, postal_code_enc, residency_status_enc, residency_status_bidx,
        latitude, longitude, search_tokens, created_by, updated_by)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23,$24,$25,$26,$27,$28,$29,$30,$31,$32,$33,$33)`,
      [c.nik_enc, c.nik_bidx, c.name_enc, c.family_card_enc, c.family_card_bidx, c.gender_enc, c.gender_bidx,
        c.birth_place_enc, c.birth_date_enc, c.birth_year, c.religion_enc, c.religion_bidx, c.marital_status_enc, c.marital_status_bidx,
        c.education_enc, c.education_bidx, c.occupation_enc, c.occupation_bidx, c.blood_type_enc, c.phone_enc, c.email_enc, c.address_enc,
        c.rt_enc, c.rw_enc, c.hamlet_enc, c.hamlet_bidx, c.postal_code_enc, c.residency_status_enc, c.residency_status_bidx,
        c.latitude, c.longitude, c.search_tokens, user.id],
    );
    await logActivity({ userId: user.id, actorName: user.name, action: "create", entity: "resident", detail: `Menambah penduduk NIK ${d.nik.slice(-4).padStart(16, "•")}`, ipHash });
  } catch (err) {
    if (pgCode(err) === "23505") return { ok: false, errors: { nik: "NIK sudah terdaftar sebagai penduduk lain." }, message: "Data gagal disimpan.", values };
    return { ok: false, message: safeActionMessage(err), values };
  }
  revalidatePath("/dashboard", "layout");
  redirect("/dashboard/penduduk?pesan=ditambahkan");
}

export async function updateResident(id: string, _prev: ActionState, formData: FormData): Promise<ActionState> {
  const values = readForm(formData);
  let user;
  try { user = await requireActionPermission("residents.edit"); } catch (err) { return { ok: false, message: safeActionMessage(err), values }; }
  if (!isUuid(id)) return { ok: false, message: "Data penduduk tidak ditemukan.", values };
  const parsed = residentSchema.safeParse(values);
  if (!parsed.success) return { ok: false, errors: fieldErrors(parsed.error), message: "Periksa kembali data yang diisi.", values };

  const d = parsed.data;
  const c = encColumns(d);
  try {
    const dup = await query<{ id: string }>(`SELECT id FROM residents WHERE nik_bidx = $1 AND id <> $2 LIMIT 1`, [c.nik_bidx, id]);
    if (dup.length) return { ok: false, errors: { nik: "NIK sudah terdaftar sebagai penduduk lain." }, message: "Data gagal diperbarui.", values };
    const result = await query<{ id: string }>(
      `UPDATE residents SET nik_enc=$1, nik_bidx=$2, name_enc=$3, family_card_enc=$4, family_card_bidx=$5, gender_enc=$6,
        gender_bidx=$7, birth_place_enc=$8, birth_date_enc=$9, birth_year=$10, religion_enc=$11, religion_bidx=$12,
        marital_status_enc=$13, marital_status_bidx=$14, education_enc=$15, education_bidx=$16, occupation_enc=$17,
        occupation_bidx=$18, blood_type_enc=$19, phone_enc=$20, email_enc=$21, address_enc=$22, rt_enc=$23, rw_enc=$24,
        hamlet_enc=$25, hamlet_bidx=$26, postal_code_enc=$27, residency_status_enc=$28, residency_status_bidx=$29,
        latitude=$30, longitude=$31, search_tokens=$32, updated_by=$33, updated_at=now()
       WHERE id=$34 RETURNING id`,
      [c.nik_enc, c.nik_bidx, c.name_enc, c.family_card_enc, c.family_card_bidx, c.gender_enc, c.gender_bidx,
        c.birth_place_enc, c.birth_date_enc, c.birth_year, c.religion_enc, c.religion_bidx, c.marital_status_enc, c.marital_status_bidx,
        c.education_enc, c.education_bidx, c.occupation_enc, c.occupation_bidx, c.blood_type_enc, c.phone_enc, c.email_enc, c.address_enc,
        c.rt_enc, c.rw_enc, c.hamlet_enc, c.hamlet_bidx, c.postal_code_enc, c.residency_status_enc, c.residency_status_bidx,
        c.latitude, c.longitude, c.search_tokens, user.id, id],
    );
    if (!result.length) return { ok: false, message: "Data penduduk tidak ditemukan.", values };
    await logActivity({ userId: user.id, actorName: user.name, action: "update", entity: "resident", entityId: id, detail: "Memperbarui data penduduk" });
  } catch (err) {
    if (pgCode(err) === "23505") return { ok: false, errors: { nik: "NIK sudah terdaftar sebagai penduduk lain." }, message: "Data gagal diperbarui.", values };
    return { ok: false, message: safeActionMessage(err), values };
  }
  revalidatePath("/dashboard", "layout");
  redirect(`/dashboard/penduduk/${id}?pesan=diperbarui`);
}

export async function deleteResident(id: string): Promise<void> {
  const user = await requireActionPermission("residents.delete");
  if (!isUuid(id)) throw new Error("Data penduduk tidak ditemukan.");
  await withTransaction(async (client) => {
    const res = await client.query<{ id: string }>(`DELETE FROM residents WHERE id = $1 RETURNING id`, [id]);
    if (!res.rowCount) throw new Error("Data penduduk tidak ditemukan.");
  });
  await logActivity({ userId: user.id, actorName: user.name, action: "delete", entity: "resident", entityId: id, detail: "Menghapus data penduduk" });
  revalidatePath("/dashboard", "layout");
  redirect("/dashboard/penduduk?pesan=dihapus");
}
