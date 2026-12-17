"use server";

import crypto from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { logActivity, requireActionPermission } from "../auth";
import { blindIndex, encryptText, searchTokens } from "../db-helpers";
import { isUuid, query, withTransaction } from "../db";
import { safeActionMessage } from "../action-utils";
import { fieldErrors, letterCreateSchema, letterDecisionSchema, type ActionState } from "../validation";

export async function createLetter(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const values = {
    type: String(formData.get("type") ?? ""),
    applicant_name: String(formData.get("applicant_name") ?? ""),
    applicant_nik: String(formData.get("applicant_nik") ?? ""),
    applicant_address: String(formData.get("applicant_address") ?? ""),
    applicant_phone: String(formData.get("applicant_phone") ?? ""),
    purpose: String(formData.get("purpose") ?? ""),
    notes: String(formData.get("notes") ?? ""),
  };
  let user;
  try { user = await requireActionPermission("letters.create"); } catch (err) { return { ok: false, message: safeActionMessage(err), values }; }
  const parsed = letterCreateSchema.safeParse(values);
  if (!parsed.success) return { ok: false, errors: fieldErrors(parsed.error), message: "Periksa kembali data pengajuan.", values };
  const d = parsed.data;
  const year = new Date().getFullYear();
  const ticket = `SRT-${year}-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;
  let newId = "";
  try {
    const rows = await query<{ id: string }>(
      `INSERT INTO letters (ticket_code, type_bidx, applicant_name_enc, applicant_nik_enc, applicant_nik_bidx,
        applicant_address_enc, applicant_phone_enc, purpose_enc, notes_enc, status, search_tokens, created_by)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,'diajukan',$10,$11) RETURNING id`,
      [ticket, blindIndex("letter_type", d.type), encryptText(d.applicant_name), encryptText(d.applicant_nik),
        blindIndex("letter_nik", d.applicant_nik), encryptText(d.applicant_address), encryptText(d.applicant_phone),
        encryptText(d.purpose), encryptText(d.notes), searchTokens(d.applicant_name, d.applicant_nik, ticket), user.id],
    );
    newId = rows[0].id;
    await logActivity({ userId: user.id, actorName: user.name, action: "create", entity: "letter", entityId: newId, detail: `Pengajuan surat ${ticket}` });
  } catch (err) {
    return { ok: false, message: safeActionMessage(err), values };
  }
  revalidatePath("/dashboard", "layout");
  redirect(`/dashboard/surat/${newId}?pesan=diajukan`);
}

export async function decideLetter(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const values = {
    id: String(formData.get("id") ?? ""),
    decision: String(formData.get("decision") ?? ""),
    reason: String(formData.get("reason") ?? ""),
  };
  const parsed = letterDecisionSchema.safeParse(values);
  if (!parsed.success) return { ok: false, errors: fieldErrors(parsed.error), message: "Keputusan tidak valid.", values };
  const { id, decision, reason } = parsed.data;
  if (!isUuid(id)) return { ok: false, message: "Surat tidak ditemukan.", values };

  let user;
  try {
    user = await requireActionPermission(decision === "proses" ? "letters.process" : "letters.decide");
  } catch (err) {
    return { ok: false, message: safeActionMessage(err), values };
  }
  if (decision === "tolak" && reason.length < 5) {
    return { ok: false, errors: { reason: "Alasan penolakan minimal 5 karakter." }, message: "Alasan penolakan wajib diisi.", values };
  }

  try {
    await withTransaction(async (client) => {
      // Kunci baris surat agar dua keputusan bersamaan tidak menimpa satu sama lain.
      const existing = await client.query<{ status: string; letter_number_enc: string | null }>(
        `SELECT status, letter_number_enc FROM letters WHERE id = $1 FOR UPDATE`,
        [id],
      );
      if (!existing.rows[0]) throw new Error("Surat tidak ditemukan.");
      if (existing.rows[0].status === "disetujui" || existing.rows[0].status === "ditolak") {
        throw new Error("Surat ini sudah diputuskan dan tidak dapat diubah lagi.");
      }
      if (decision === "setujui") {
        let numberEnc = existing.rows[0].letter_number_enc;
        if (!numberEnc) {
          const seq = await client.query<{ seq: string }>(`SELECT nextval('letter_number_seq')::text AS seq`);
          const number = `470/${String(seq.rows[0]?.seq ?? "1").padStart(4, "0")}/DSM/${new Date().getFullYear()}`;
          numberEnc = encryptText(number);
        }
        await client.query(
          `UPDATE letters SET status='disetujui', letter_number_enc=$2, rejection_reason_enc=NULL, decided_at=now(), decided_by=$3, updated_at=now() WHERE id=$1`,
          [id, numberEnc, user.id],
        );
      } else if (decision === "tolak") {
        await client.query(
          `UPDATE letters SET status='ditolak', rejection_reason_enc=$2, decided_at=now(), decided_by=$3, updated_at=now() WHERE id=$1`,
          [id, encryptText(reason), user.id],
        );
      } else {
        await client.query(`UPDATE letters SET status='diproses', updated_at=now() WHERE id=$1`, [id]);
      }
    });
    const label = decision === "setujui" ? "menyetujui" : decision === "tolak" ? "menolak" : "memproses";
    await logActivity({ userId: user.id, actorName: user.name, action: decision, entity: "letter", entityId: id, detail: `Tindakan: ${label} surat` });
  } catch (err) {
    return { ok: false, message: safeActionMessage(err), values };
  }
  revalidatePath("/dashboard", "layout");
  const pesan = decision === "setujui" ? "disetujui" : decision === "tolak" ? "ditolak" : "diproses";
  redirect(`/dashboard/surat/${id}?pesan=${pesan}`);
}
