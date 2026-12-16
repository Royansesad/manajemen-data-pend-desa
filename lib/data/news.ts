import "server-only";
import { blindIndex, decryptText, querySearchTokens, safeDecryptText, searchTokens } from "../crypto";
import { query } from "../db";
import { NEWS_CATEGORIES, NEWS_STATUS_LABELS, type NewsStatus } from "../constants";

export type NewsFilters = { q?: string; status?: string; category?: string; page?: number; perPage?: number };

export type NewsListItem = {
  id: string; title: string; excerpt: string; category: string; status: NewsStatus; statusLabel: string;
  isPinned: boolean; coverMediaId: string | null; authorName: string; publishedAt: string | null; createdAt: string;
};

export type NewsDetail = NewsListItem & { content: string; updatedAt: string };

type NewsRow = {
  id: string; title_enc: string; excerpt_enc: string; content_enc: string; category_bidx: string;
  cover_media_id: string | null; status: NewsStatus; is_pinned: boolean; author_name_enc: string | null;
  published_at: Date | null; created_at: Date; updated_at: Date;
};

const CATEGORY_BY_BIDX = new Map(NEWS_CATEGORIES.map((c) => [blindIndex("news_category", c), c]));
const SELECT_SQL = `SELECT n.id, n.title_enc, n.excerpt_enc, n.content_enc, n.category_bidx, n.cover_media_id,
  n.status, n.is_pinned, u.name_enc AS author_name_enc, n.published_at, n.created_at, n.updated_at
  FROM news n LEFT JOIN users u ON u.id = n.author_id`;

function toItem(row: NewsRow): NewsListItem {
  return {
    id: row.id,
    title: safeDecryptText(row.title_enc),
    excerpt: safeDecryptText(row.excerpt_enc),
    category: CATEGORY_BY_BIDX.get(row.category_bidx) ?? "Pengumuman",
    status: row.status,
    statusLabel: NEWS_STATUS_LABELS[row.status] ?? row.status,
    isPinned: row.is_pinned,
    coverMediaId: row.cover_media_id,
    authorName: safeDecryptText(row.author_name_enc) || "Redaksi Desa",
    publishedAt: row.published_at ? new Date(row.published_at).toISOString() : null,
    createdAt: new Date(row.created_at).toISOString(),
  };
}

function toDetail(row: NewsRow): NewsDetail {
  return { ...toItem(row), content: safeDecryptText(row.content_enc), updatedAt: new Date(row.updated_at).toISOString() };
}

async function listNews(filters: NewsFilters, publicOnly: boolean) {
  const pageSize = Math.min(Math.max(filters.perPage ?? 9, 3), 30);
  const where: string[] = [];
  const params: unknown[] = [];
  const add = (sql: string, value: unknown) => {
    params.push(value);
    where.push(sql.replace("?", `$${params.length}`));
  };
  if (publicOnly) where.push(`n.status = 'published'`);
  else if (filters.status && (filters.status === "draft" || filters.status === "published")) add("n.status = ?", filters.status);
  if (filters.category && (NEWS_CATEGORIES as readonly string[]).includes(filters.category)) add("n.category_bidx = ?", blindIndex("news_category", filters.category));

  const q = (filters.q ?? "").trim();
  let searchTooShort = false;
  if (q) {
    const tokens = querySearchTokens(q);
    if (!tokens) searchTooShort = true;
    else { params.push(tokens); where.push(`n.search_tokens @> $${params.length}::text[]`); }
  }
  if (searchTooShort) return { items: [] as NewsListItem[], total: 0, page: 1, totalPages: 1, searchTooShort };

  const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";
  const countRows = await query<{ total: number }>(`SELECT COUNT(*)::int AS total FROM news n ${whereSql}`, params);
  const total = countRows[0]?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.min(Math.max(filters.page ?? 1, 1), totalPages);
  const order = publicOnly
    ? `n.is_pinned DESC, n.published_at DESC NULLS LAST, n.created_at DESC`
    : `n.is_pinned DESC, n.created_at DESC`;
  const rows = await query<NewsRow>(
    `${SELECT_SQL} ${whereSql} ORDER BY ${order} LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
    [...params, pageSize, (page - 1) * pageSize],
  );
  return { items: rows.map(toItem), total, page, totalPages, searchTooShort };
}

export async function listNewsAdmin(filters: NewsFilters) {
  return listNews(filters, false);
}

export async function listPublicNews(filters: NewsFilters) {
  return listNews(filters, true);
}

export async function getNewsById(id: string): Promise<NewsDetail | null> {
  const rows = await query<NewsRow>(`${SELECT_SQL} WHERE n.id = $1 LIMIT 1`, [id]);
  return rows[0] ? toDetail(rows[0]) : null;
}

export async function getPublicNewsById(id: string): Promise<NewsDetail | null> {
  const rows = await query<NewsRow>(`${SELECT_SQL} WHERE n.id = $1 AND n.status = 'published' LIMIT 1`, [id]);
  return rows[0] ? toDetail(rows[0]) : null;
}

export async function getNewsRawForForm(id: string) {
  const rows = await query<{ title_enc: string; excerpt_enc: string; content_enc: string; category_bidx: string; status: NewsStatus; is_pinned: boolean; cover_media_id: string | null }>(
    `SELECT title_enc, excerpt_enc, content_enc, category_bidx, status, is_pinned, cover_media_id FROM news WHERE id = $1 LIMIT 1`, [id],
  );
  const r = rows[0];
  if (!r) return null;
  return {
    title: decryptText(r.title_enc), excerpt: decryptText(r.excerpt_enc), content: decryptText(r.content_enc),
    category: CATEGORY_BY_BIDX.get(r.category_bidx) ?? "Pengumuman", status: r.status, is_pinned: r.is_pinned,
    coverMediaId: r.cover_media_id,
  };
}

export function newsSearchTokens(title: string, excerpt: string) {
  return searchTokens(title, excerpt);
}
