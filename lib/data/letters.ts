import "server-only";
import { blindIndex, decryptText, querySearchTokens, safeDecryptText, searchTokens } from "../crypto";
import { query } from "../db";
import {
  LETTER_STATUSES, LETTER_STATUS_LABELS, LETTER_TYPES, type LetterStatus,
} from "../constants";

export type LetterFilters = { q?: string; status?: string; type?: string; page?: number; perPage?: number };

export type LetterListItem = {
  id: string; ticketCode: string; type: string; typeLabel: string; applicantName: string;
  applicantNik: string; purpose: string; status: LetterStatus; statusLabel: string;
  letterNumber: string; submittedAt: string; createdAt: string;
};

export type LetterDetail = LetterListItem & {
  applicantAddress: string; applicantPhone: string; notes: string; rejectionReason: string;
  decidedAt: string | null; decidedBy: string; createdBy: string; updatedAt: string;
};

type LetterRow = {
  id: string; ticket_code: string; type_bidx: string; applicant_name_enc: string; applicant_nik_enc: string;
  applicant_address_enc: string; applicant_phone_enc: string; purpose_enc: string; notes_enc: string;
  status: LetterStatus; letter_number_enc: string | null; rejection_reason_enc: string | null;
  submitted_at: Date; decided_at: Date | null; decided_by_name_enc: string | null; created_by_name_enc: string | null;
  created_at: Date; updated_at: Date;
};

const TYPE_LABEL_BY_BIDX = new Map(LETTER_TYPES.map((t) => [blindIndex("letter_type", t.value), t.label]));
const TYPE_VALUE_BY_BIDX = new Map(LETTER_TYPES.map((t) => [blindIndex("letter_type", t.value), t.value]));

const SELECT_SQL = `SELECT l.id, l.ticket_code, l.type_bidx, l.applicant_name_enc, l.applicant_nik_enc,
  l.applicant_address_enc, l.applicant_phone_enc, l.purpose_enc, l.notes_enc, l.status,
  l.letter_number_enc, l.rejection_reason_enc, l.submitted_at, l.decided_at,
  du.name_enc AS decided_by_name_enc, cu.name_enc AS created_by_name_enc, l.created_at, l.updated_at
  FROM letters l
  LEFT JOIN users du ON du.id = l.decided_by
  LEFT JOIN users cu ON cu.id = l.created_by`;

function toItem(row: LetterRow): LetterListItem {
  return {
    id: row.id,
    ticketCode: row.ticket_code,
    type: TYPE_VALUE_BY_BIDX.get(row.type_bidx) ?? "lainnya",
    typeLabel: TYPE_LABEL_BY_BIDX.get(row.type_bidx) ?? "Surat Keterangan",
    applicantName: safeDecryptText(row.applicant_name_enc),
    applicantNik: safeDecryptText(row.applicant_nik_enc),
    purpose: safeDecryptText(row.purpose_enc),
    status: row.status,
    statusLabel: LETTER_STATUS_LABELS[row.status] ?? row.status,
    letterNumber: safeDecryptText(row.letter_number_enc),
    submittedAt: new Date(row.submitted_at).toISOString(),
    createdAt: new Date(row.created_at).toISOString(),
  };
}

function toDetail(row: LetterRow): LetterDetail {
  return {
    ...toItem(row),
    applicantAddress: safeDecryptText(row.applicant_address_enc),
    applicantPhone: safeDecryptText(row.applicant_phone_enc),
    notes: safeDecryptText(row.notes_enc),
    rejectionReason: safeDecryptText(row.rejection_reason_enc),
    decidedAt: row.decided_at ? new Date(row.decided_at).toISOString() : null,
    decidedBy: safeDecryptText(row.decided_by_name_enc),
    createdBy: safeDecryptText(row.created_by_name_enc),
    updatedAt: new Date(row.updated_at).toISOString(),
  };
}

export async function listLetters(filters: LetterFilters) {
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
    else { params.push(tokens); where.push(`l.search_tokens @> $${params.length}::text[]`); }
  }
  if (filters.status && (LETTER_STATUSES as readonly string[]).includes(filters.status)) add("l.status = ?", filters.status);
  if (filters.type && LETTER_TYPES.some((t) => t.value === filters.type)) add("l.type_bidx = ?", blindIndex("letter_type", filters.type));

  if (searchTooShort) return { items: [] as LetterListItem[], total: 0, page: 1, totalPages: 1, searchTooShort };

  const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";
  const countRows = await query<{ total: number }>(`SELECT COUNT(*)::int AS total FROM letters l ${whereSql}`, params);
  const total = countRows[0]?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.min(Math.max(filters.page ?? 1, 1), totalPages);
  const rows = await query<LetterRow>(
    `${SELECT_SQL} ${whereSql} ORDER BY l.created_at DESC, l.id DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
    [...params, pageSize, (page - 1) * pageSize],
  );
  return { items: rows.map(toItem), total, page, totalPages, searchTooShort };
}

export async function getLetterById(id: string): Promise<LetterDetail | null> {
  const rows = await query<LetterRow>(`${SELECT_SQL} WHERE l.id = $1 LIMIT 1`, [id]);
  return rows[0] ? toDetail(rows[0]) : null;
}

export async function getLetterForPdf(id: string): Promise<LetterDetail | null> {
  return getLetterById(id);
}

export async function getLetterStats() {
  const rows = await query<{ status: LetterStatus; count: number }>(`SELECT status, COUNT(*)::int AS count FROM letters GROUP BY status`);
  const byStatus = Object.fromEntries(LETTER_STATUSES.map((s) => [s, 0])) as Record<LetterStatus, number>;
  for (const r of rows) byStatus[r.status] = r.count;
  const total = Object.values(byStatus).reduce((a, b) => a + b, 0);
  return { total, ...byStatus };
}

export async function generateLetterNumber(): Promise<string> {
  const rows = await query<{ seq: string }>(`SELECT nextval('letter_number_seq')::text AS seq`);
  const year = new Date().getFullYear();
  return `470/${String(rows[0]?.seq ?? "1").padStart(4, "0")}/DSM/${year}`;
}

export async function generateTicketCode(): Promise<string> {
  const year = new Date().getFullYear();
  const rows = await query<{ n: number }>(`SELECT COUNT(*)::int AS n FROM letters WHERE ticket_code LIKE $1`, [`SRT-${year}-%`]);
  const next = (rows[0]?.n ?? 0) + 1;
  return `SRT-${year}-${String(next).padStart(6, "0")}`;
}

export function letterSearchTokens(input: { applicantName: string; applicantNik: string; ticketCode: string }) {
  return searchTokens(input.applicantName, input.applicantNik, input.ticketCode);
}

export { decryptText };
