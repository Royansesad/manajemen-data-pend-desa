import "server-only";
import { blindIndex, querySearchTokens, safeDecryptText } from "../crypto";
import { query } from "../db";
import {
  ASSET_CONDITIONS, HAMLETS, LETTER_STATUSES, LETTER_STATUS_LABELS, LETTER_TYPES, NEWS_CATEGORIES,
  RESIDENT_AGE_GROUPS, type LetterStatus,
} from "../constants";
import { getResidentStatsSummary } from "./residents";
import { getLetterStats } from "./letters";
import { getAssetStats } from "./assets";

const LETTER_TYPE_BY_BIDX = new Map(LETTER_TYPES.map((t) => [blindIndex("letter_type", t.value), t.label]));
const NEWS_CATEGORY_BY_BIDX = new Map(NEWS_CATEGORIES.map((c) => [blindIndex("news_category", c), c]));

export async function getDashboardData() {
  const currentYear = new Date().getFullYear();
  const male = blindIndex("gender", "Laki-laki");
  const female = blindIndex("gender", "Perempuan");

  const [population, letterStats, assetStats, ageGenderRows, hamletRows, newsCountRows, recentLetterRows, recentNewsRows, recentActivityRows] = await Promise.all([
    getResidentStatsSummary(),
    getLetterStats(),
    getAssetStats(),
    query<{ male_anak: number; female_anak: number; male_remaja: number; female_remaja: number; male_dewasa: number; female_dewasa: number; male_lansia: number; female_lansia: number }>(
      `SELECT
        COUNT(*) FILTER (WHERE gender_bidx = $1 AND birth_year >= $3)::int AS male_anak,
        COUNT(*) FILTER (WHERE gender_bidx = $2 AND birth_year >= $3)::int AS female_anak,
        COUNT(*) FILTER (WHERE gender_bidx = $1 AND birth_year BETWEEN $4 AND $5)::int AS male_remaja,
        COUNT(*) FILTER (WHERE gender_bidx = $2 AND birth_year BETWEEN $4 AND $5)::int AS female_remaja,
        COUNT(*) FILTER (WHERE gender_bidx = $1 AND birth_year BETWEEN $6 AND $7)::int AS male_dewasa,
        COUNT(*) FILTER (WHERE gender_bidx = $2 AND birth_year BETWEEN $6 AND $7)::int AS female_dewasa,
        COUNT(*) FILTER (WHERE gender_bidx = $1 AND birth_year <= $8)::int AS male_lansia,
        COUNT(*) FILTER (WHERE gender_bidx = $2 AND birth_year <= $8)::int AS female_lansia
       FROM residents`,
      [male, female, currentYear - 14, currentYear - 24, currentYear - 15, currentYear - 59, currentYear - 25, currentYear - 60],
    ),
    query<{ hamlet_bidx: string; count: number }>(`SELECT hamlet_bidx, COUNT(*)::int AS count FROM residents GROUP BY hamlet_bidx`),
    query<{ count: number }>(`SELECT COUNT(*)::int AS count FROM news WHERE status = 'published'`),
    query<{ id: string; ticket_code: string; type_bidx: string; applicant_name_enc: string; purpose_enc: string; status: LetterStatus; created_at: Date }>(
      `SELECT id, ticket_code, type_bidx, applicant_name_enc, purpose_enc, status, created_at FROM letters ORDER BY created_at DESC, id DESC LIMIT 5`,
    ),
    query<{ id: string; title_enc: string; category_bidx: string; cover_media_id: string | null; published_at: Date | null; created_at: Date }>(
      `SELECT id, title_enc, category_bidx, cover_media_id, published_at, created_at FROM news WHERE status = 'published' ORDER BY is_pinned DESC, published_at DESC NULLS LAST, created_at DESC LIMIT 3`,
    ),
    query<{ action: string; actor_name_enc: string; entity: string; created_at: Date }>(
      `SELECT action, actor_name_enc, entity, created_at FROM activity_logs ORDER BY created_at DESC, id DESC LIMIT 5`,
    ),
  ]);

  const ag = ageGenderRows[0] ?? { male_anak: 0, female_anak: 0, male_remaja: 0, female_remaja: 0, male_dewasa: 0, female_dewasa: 0, male_lansia: 0, female_lansia: 0 };
  const ageGender = [
    { label: RESIDENT_AGE_GROUPS[0].label, male: ag.male_anak, female: ag.female_anak },
    { label: RESIDENT_AGE_GROUPS[1].label, male: ag.male_remaja, female: ag.female_remaja },
    { label: RESIDENT_AGE_GROUPS[2].label, male: ag.male_dewasa, female: ag.female_dewasa },
    { label: RESIDENT_AGE_GROUPS[3].label, male: ag.male_lansia, female: ag.female_lansia },
  ];

  const hamletMap = new Map(hamletRows.map((r) => [r.hamlet_bidx, r.count]));
  const hamlets = HAMLETS.map((h) => ({ label: h.replace("Dusun ", ""), count: hamletMap.get(blindIndex("hamlet", h)) ?? 0 }));

  const letterByType = await query<{ type_bidx: string; count: number }>(`SELECT type_bidx, COUNT(*)::int AS count FROM letters GROUP BY type_bidx`);
  const lettersByType = letterByType
    .map((r) => ({ label: LETTER_TYPE_BY_BIDX.get(r.type_bidx) ?? "Lainnya", count: r.count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

  const conditionKeys = ASSET_CONDITIONS.map((c) => c.value);
  const conditionMap = new Map(conditionKeys.map((k, i) => [blindIndex("asset_condition", k), ASSET_CONDITIONS[i].label]));
  const conditionRows = await query<{ condition_bidx: string; count: number }>(`SELECT condition_bidx, COUNT(*)::int AS count FROM assets GROUP BY condition_bidx`);
  const assetConditions = conditionRows.map((r) => ({ label: conditionMap.get(r.condition_bidx) ?? "Lainnya", count: r.count }));

  const lettersByStatus = LETTER_STATUSES.map((s) => ({ status: s, label: LETTER_STATUS_LABELS[s], count: letterStats[s] }));

  return {
    population,
    letters: { total: letterStats.total, byStatus: lettersByStatus, byType: lettersByType },
    assets: { total: assetStats.total, totalQuantity: assetStats.totalQuantity, byCondition: assetConditions },
    newsPublished: newsCountRows[0]?.count ?? 0,
    ageGender,
    hamlets,
    recentLetters: recentLetterRows.map((r) => ({
      id: r.id, ticketCode: r.ticket_code, typeLabel: LETTER_TYPE_BY_BIDX.get(r.type_bidx) ?? "Surat",
      applicantName: safeDecryptText(r.applicant_name_enc), purpose: safeDecryptText(r.purpose_enc),
      status: r.status, statusLabel: LETTER_STATUS_LABELS[r.status], createdAt: new Date(r.created_at).toISOString(),
    })),
    recentNews: recentNewsRows.map((r) => ({
      id: r.id, title: safeDecryptText(r.title_enc), category: NEWS_CATEGORY_BY_BIDX.get(r.category_bidx) ?? "Pengumuman",
      coverMediaId: r.cover_media_id, publishedAt: (r.published_at ?? r.created_at).toISOString(),
    })),
    recentActivity: recentActivityRows.map((r) => ({
      action: r.action, actorName: safeDecryptText(r.actor_name_enc), entity: r.entity, createdAt: new Date(r.created_at).toISOString(),
    })),
  };
}

export { querySearchTokens };
