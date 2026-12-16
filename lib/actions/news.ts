"use server";

import crypto from "node:crypto";
import type { PoolClient } from "pg";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { logActivity, requireActionPermission } from "../auth";
import { blindIndex, encryptBuffer, encryptText, searchTokens } from "../db-helpers";
import { isUuid, query, withTransaction } from "../db";
import { can } from "../constants";
import { safeActionMessage } from "../action-utils";
import { validateImageUpload, type ImageValidation } from "../media";
import { fieldErrors, newsSchema, type ActionState } from "../validation";

type ExistingNews = {
  id: string; title_enc: string; excerpt_enc: string; content_enc: string; category_bidx: string;
  status: "draft" | "published"; is_pinned: boolean; cover_media_id: string | null; published_at: Date | null;
};

async function insertEncryptedImage(client: PoolClient, img: Extract<ImageValidation, { kind: "ok" }>, userId: string): Promise<string> {
  const id = crypto.randomUUID();
  const storedName = `${id}_${img.ext}.enc`;
  await client.query(
    `INSERT INTO media_files (id, stored_name, original_name_enc, mime_type, size_bytes, data_enc, is_public, purpose, uploaded_by)
     VALUES ($1,$2,$3,$4,$5,$6,true,'news',$7)`,
    [id, storedName, encryptText(img.originalName), img.mime, img.buffer.length, encryptBuffer(img.buffer), userId],
  );
  return id;
}

async function deleteOrphanCover(mediaId: string | null): Promise<void> {
  if (!mediaId) return;
  await query(
    `DELETE FROM media_files WHERE id = $1 AND purpose = 'news' AND NOT EXISTS (SELECT 1 FROM news WHERE cover_media_id = $1)`,
    [mediaId],
  ).catch(() => undefined);
}

function readForm(formData: FormData) {
  return {
    title: formData.get("title") ?? "",
    category: formData.get("category") ?? "",
    excerpt: formData.get("excerpt") ?? "",
    content: formData.get("content") ?? "",
    status: formData.get("status") ?? "draft",
    is_pinned: formData.get("is_pinned") === "on" ? "on" : undefined,
  };
}

function excerptOf(excerpt: string, content: string): string {
  if (excerpt.trim()) return excerpt.trim();
  return content.trim().replace(/\s+/g, " ").slice(0, 180).trimEnd() + "…";
}

export async function createNews(_prev: ActionState, formData: FormData): Promise<ActionState> {
  let user;
  try { user = await requireActionPermission("news.create"); } catch (err) { return { ok: false, message: safeActionMessage(err) }; }
  const parsed = newsSchema.safeParse(readForm(formData));
  if (!parsed.success) return { ok: false, errors: fieldErrors(parsed.error), message: "Periksa kembali data berita." };
  const d = parsed.data;
  const upload = await validateImageUpload(formData.get("cover"));
  if (upload.kind === "error") return { ok: false, errors: { cover: upload.message }, message: "Gambar tidak valid." };

  const canPublish = can(user.role, "news.publish");
  const status = canPublish ? d.status : "draft";
  const excerpt = excerptOf(d.excerpt, d.content);
  const newsId = crypto.randomUUID();
  try {
    await withTransaction(async (client) => {
      let coverId: string | null = null;
      if (upload.kind === "ok") coverId = await insertEncryptedImage(client, upload, user.id);
      await client.query(
        `INSERT INTO news (id, title_enc, excerpt_enc, content_enc, category_bidx, cover_media_id, status, is_pinned, author_id, published_at, search_tokens)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`,
        [newsId, encryptText(d.title), encryptText(excerpt), encryptText(d.content), blindIndex("news_category", d.category),
          coverId, status, canPublish && d.is_pinned === "on", user.id, status === "published" ? new Date() : null, searchTokens(d.title, excerpt)],
      );
    });
    await logActivity({ userId: user.id, actorName: user.name, action: "create", entity: "news", entityId: newsId, detail: `Membuat berita "${d.title}"` });
  } catch (err) {
    return { ok: false, message: safeActionMessage(err) };
  }
  revalidatePath("/berita");
  revalidatePath("/dashboard", "layout");
  redirect("/dashboard/berita?pesan=ditambahkan");
}

export async function updateNews(id: string, _prev: ActionState, formData: FormData): Promise<ActionState> {
  let user;
  try { user = await requireActionPermission("news.edit"); } catch (err) { return { ok: false, message: safeActionMessage(err) }; }
  if (!isUuid(id)) return { ok: false, message: "Berita tidak ditemukan." };
  const parsed = newsSchema.safeParse(readForm(formData));
  if (!parsed.success) return { ok: false, errors: fieldErrors(parsed.error), message: "Periksa kembali data berita." };
  const d = parsed.data;
  const upload = await validateImageUpload(formData.get("cover"));
  if (upload.kind === "error") return { ok: false, errors: { cover: upload.message }, message: "Gambar tidak valid." };
  const removeCover = formData.get("remove_cover") === "on";

  const existingRows = await query<ExistingNews>(
    `SELECT id, title_enc, excerpt_enc, content_enc, category_bidx, status, is_pinned, cover_media_id, published_at FROM news WHERE id = $1 LIMIT 1`,
    [id],
  );
  const existing = existingRows[0];
  if (!existing) return { ok: false, message: "Berita tidak ditemukan." };
  const canPublish = can(user.role, "news.publish");
  if (!canPublish && existing.status === "published") {
    return { ok: false, message: "Anda tidak dapat mengubah berita yang sudah dipublikasikan. Minta admin untuk menurunkannya menjadi draf." };
  }
  const status = canPublish ? d.status : "draft";
  const isPinned = canPublish ? d.is_pinned === "on" : existing.is_pinned;
  const excerpt = excerptOf(d.excerpt, d.content);
  let newCoverId = existing.cover_media_id;
  let oldCoverToDelete: string | null = null;

  try {
    await withTransaction(async (client) => {
      if (upload.kind === "ok") {
        newCoverId = await insertEncryptedImage(client, upload, user.id);
        oldCoverToDelete = existing.cover_media_id;
      } else if (removeCover) {
        newCoverId = null;
        oldCoverToDelete = existing.cover_media_id;
      }
      await client.query(
        `UPDATE news SET title_enc=$2, excerpt_enc=$3, content_enc=$4, category_bidx=$5, cover_media_id=$6, status=$7,
          is_pinned=$8, published_at=$9, search_tokens=$10, updated_at=now() WHERE id=$1`,
        [id, encryptText(d.title), encryptText(excerpt), encryptText(d.content), blindIndex("news_category", d.category),
          newCoverId, status, isPinned, status === "published" ? (existing.published_at ?? new Date()) : null, searchTokens(d.title, excerpt)],
      );
    });
    if (oldCoverToDelete && oldCoverToDelete !== newCoverId) await deleteOrphanCover(oldCoverToDelete);
    await logActivity({ userId: user.id, actorName: user.name, action: "update", entity: "news", entityId: id, detail: `Memperbarui berita "${d.title}"` });
  } catch (err) {
    return { ok: false, message: safeActionMessage(err) };
  }
  revalidatePath("/berita");
  revalidatePath("/dashboard", "layout");
  redirect("/dashboard/berita?pesan=diperbarui");
}

export async function deleteNews(id: string): Promise<void> {
  const user = await requireActionPermission("news.delete");
  if (!isUuid(id)) throw new Error("Berita tidak ditemukan.");
  const rows = await query<{ cover_media_id: string | null }>(`DELETE FROM news WHERE id = $1 RETURNING cover_media_id`, [id]);
  if (!rows.length) throw new Error("Berita tidak ditemukan.");
  await deleteOrphanCover(rows[0].cover_media_id);
  await logActivity({ userId: user.id, actorName: user.name, action: "delete", entity: "news", entityId: id, detail: "Menghapus berita" });
  revalidatePath("/berita");
  revalidatePath("/dashboard", "layout");
  redirect("/dashboard/berita?pesan=dihapus");
}
