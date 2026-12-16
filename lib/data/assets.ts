import "server-only";
import { blindIndex, decryptText, querySearchTokens, safeDecryptText, searchTokens } from "../crypto";
import { query } from "../db";
import { ASSET_CATEGORIES, ASSET_CONDITIONS, ASSET_CONDITION_LABELS } from "../constants";

export type AssetFilters = { q?: string; category?: string; condition?: string; page?: number };

export type AssetListItem = {
  id: string; code: string; name: string; category: string; condition: string; conditionLabel: string;
  quantity: number; unit: string; locationName: string; latitude: number; longitude: number; createdAt: string;
};

export type AssetDetail = AssetListItem & {
  acquisitionDate: string; notes: string; createdBy: string; updatedBy: string; updatedAt: string;
};

export type AssetHistoryItem = {
  id: number; action: "create" | "update" | "delete"; actorName: string; createdAt: string;
  changes: Array<{ label: string; oldValue: string; newValue: string }>;
};

type AssetRow = {
  id: string; code_enc: string; name_enc: string; category_bidx: string; condition_bidx: string;
  quantity: number; unit_enc: string; location_name_enc: string; latitude: number; longitude: number;
  acquisition_date_enc: string; notes_enc: string; created_at: Date; updated_at: Date;
  created_by_name_enc: string | null; updated_by_name_enc: string | null;
};

const CATEGORY_BY_BIDX = new Map(ASSET_CATEGORIES.map((c) => [blindIndex("asset_category", c), c]));
const CONDITION_BY_BIDX = new Map(ASSET_CONDITIONS.map((c) => [blindIndex("asset_condition", c.value), c.value]));
const SELECT_SQL = `SELECT a.id, a.code_enc, a.name_enc, a.category_bidx, a.condition_bidx, a.quantity, a.unit_enc,
  a.location_name_enc, a.latitude, a.longitude, a.acquisition_date_enc, a.notes_enc, a.created_at, a.updated_at,
  cu.name_enc AS created_by_name_enc, uu.name_enc AS updated_by_name_enc
  FROM assets a LEFT JOIN users cu ON cu.id = a.created_by LEFT JOIN users uu ON uu.id = a.updated_by`;

function toItem(row: AssetRow): AssetListItem {
  const condition = CONDITION_BY_BIDX.get(row.condition_bidx) ?? "baik";
  return {
    id: row.id, code: safeDecryptText(row.code_enc), name: safeDecryptText(row.name_enc),
    category: CATEGORY_BY_BIDX.get(row.category_bidx) ?? "Lainnya", condition,
    conditionLabel: ASSET_CONDITION_LABELS[condition] ?? condition, quantity: row.quantity,
    unit: safeDecryptText(row.unit_enc), locationName: safeDecryptText(row.location_name_enc),
    latitude: row.latitude, longitude: row.longitude, createdAt: new Date(row.created_at).toISOString(),
  };
}

function toDetail(row: AssetRow): AssetDetail {
  return {
    ...toItem(row), acquisitionDate: safeDecryptText(row.acquisition_date_enc), notes: safeDecryptText(row.notes_enc),
    createdBy: safeDecryptText(row.created_by_name_enc), updatedBy: safeDecryptText(row.updated_by_name_enc),
    updatedAt: new Date(row.updated_at).toISOString(),
  };
}

export async function listAssets(filters: AssetFilters) {
  const pageSize = 12;
  const where: string[] = [];
  const params: unknown[] = [];
  const add = (sql: string, value: unknown) => {
    params.push(value);
    where.push(sql.replace("?", `$${params.length}`));
  };
  const q = (filters.q ?? "").trim();
  let searchTooShort = false;
  if (q) {
    const tokens = querySearchTokens(q);
    if (!tokens) searchTooShort = true;
    else { params.push(tokens); where.push(`a.search_tokens @> $${params.length}::text[]`); }
  }
  if (filters.category && (ASSET_CATEGORIES as readonly string[]).includes(filters.category)) add("a.category_bidx = ?", blindIndex("asset_category", filters.category));
  if (filters.condition && ASSET_CONDITIONS.some((c) => c.value === filters.condition)) add("a.condition_bidx = ?", blindIndex("asset_condition", filters.condition));

  if (searchTooShort) return { items: [] as AssetListItem[], total: 0, page: 1, totalPages: 1, searchTooShort };

  const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";
  const countRows = await query<{ total: number }>(`SELECT COUNT(*)::int AS total FROM assets a ${whereSql}`, params);
  const total = countRows[0]?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.min(Math.max(filters.page ?? 1, 1), totalPages);
  const rows = await query<AssetRow>(
    `${SELECT_SQL} ${whereSql} ORDER BY a.created_at DESC, a.id DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
    [...params, pageSize, (page - 1) * pageSize],
  );
  return { items: rows.map(toItem), total, page, totalPages, searchTooShort };
}

export async function getAssetById(id: string): Promise<AssetDetail | null> {
  const rows = await query<AssetRow>(`${SELECT_SQL} WHERE a.id = $1 LIMIT 1`, [id]);
  return rows[0] ? toDetail(rows[0]) : null;
}

export async function getAssetRawForForm(id: string) {
  const rows = await query<AssetRow>(`${SELECT_SQL} WHERE a.id = $1 LIMIT 1`, [id]);
  const r = rows[0];
  if (!r) return null;
  const condition = CONDITION_BY_BIDX.get(r.condition_bidx) ?? "baik";
  return {
    code: decryptText(r.code_enc), name: decryptText(r.name_enc), category: CATEGORY_BY_BIDX.get(r.category_bidx) ?? "Lainnya",
    condition, quantity: r.quantity, unit: decryptText(r.unit_enc), location_name: decryptText(r.location_name_enc),
    latitude: r.latitude, longitude: r.longitude, acquisition_date: decryptText(r.acquisition_date_enc), notes: decryptText(r.notes_enc),
  };
}

export async function getAssetHistory(assetId: string): Promise<AssetHistoryItem[]> {
  const rows = await query<{ id: string; action: "create" | "update" | "delete"; changes_enc: string; actor_name_enc: string; created_at: Date }>(
    `SELECT id::text AS id, action, changes_enc, actor_name_enc, created_at FROM asset_history WHERE asset_id = $1 ORDER BY created_at DESC, id DESC`,
    [assetId],
  );
  return rows.map((r) => {
    let changes: AssetHistoryItem["changes"] = [];
    try {
      const parsed = JSON.parse(decryptText(r.changes_enc));
      if (Array.isArray(parsed)) changes = parsed;
    } catch { changes = []; }
    return { id: Number(r.id), action: r.action, actorName: safeDecryptText(r.actor_name_enc), createdAt: new Date(r.created_at).toISOString(), changes };
  });
}

export async function getAssetStats() {
  const total = await query<{ count: number; quantity: string }>(`SELECT COUNT(*)::int AS count, COALESCE(SUM(quantity), 0)::text AS quantity FROM assets`);
  const rows = await query<{ condition_bidx: string; count: number; quantity: string }>(
    `SELECT condition_bidx, COUNT(*)::int AS count, COALESCE(SUM(quantity), 0)::text AS quantity FROM assets GROUP BY condition_bidx`,
  );
  const byCondition = Object.fromEntries(ASSET_CONDITIONS.map((c) => [c.value, { count: 0, quantity: 0 }])) as Record<string, { count: number; quantity: number }>;
  for (const r of rows) {
    const key = CONDITION_BY_BIDX.get(r.condition_bidx);
    if (key) byCondition[key] = { count: r.count, quantity: Number(r.quantity) };
  }
  return { total: total[0]?.count ?? 0, totalQuantity: Number(total[0]?.quantity ?? 0), byCondition };
}

export async function getAssetMapPoints() {
  const rows = await query<{ id: string; name_enc: string; code_enc: string; category_bidx: string; condition_bidx: string; quantity: number; unit_enc: string; location_name_enc: string; latitude: number; longitude: number }>(
    `SELECT id, name_enc, code_enc, category_bidx, condition_bidx, quantity, unit_enc, location_name_enc, latitude, longitude FROM assets`,
  );
  return rows.map((r) => ({
    id: r.id, name: safeDecryptText(r.name_enc), code: safeDecryptText(r.code_enc),
    category: CATEGORY_BY_BIDX.get(r.category_bidx) ?? "Lainnya",
    condition: CONDITION_BY_BIDX.get(r.condition_bidx) ?? "baik",
    conditionLabel: ASSET_CONDITION_LABELS[CONDITION_BY_BIDX.get(r.condition_bidx) ?? "baik"],
    quantity: r.quantity, unit: safeDecryptText(r.unit_enc), locationName: safeDecryptText(r.location_name_enc),
    lat: r.latitude, lng: r.longitude,
  }));
}

export function assetSearchTokens(name: string, code: string) {
  return searchTokens(name, code);
}
