import "server-only";
import { blindIndex, querySearchTokens, safeDecryptText } from "../crypto";
import { query } from "../db";
import {
  EDUCATIONS, GENDERS, HAMLETS, MARITAL_STATUSES, OCCUPATIONS, RELIGIONS,
  RESIDENCY_STATUSES, RESIDENT_AGE_GROUPS,
} from "../constants";
import { ageFromBirthYear, maskNik } from "../format";
import type { ResidentInput } from "../validation";

export type ResidentFilters = {
  q?: string;
  gender?: string;
  occupation?: string;
  age?: string;
  hamlet?: string;
  page?: number;
  perPage?: number;
};

export type ResidentListItem = {
  id: string;
  name: string;
  nik: string;
  familyCard: string;
  gender: string;
  age: number;
  birthYear: number;
  occupation: string;
  hamlet: string;
  address: string;
  phone: string;
  createdAt: string;
};

export type ResidentDetail = ResidentListItem & {
  birthPlace: string;
  birthDate: string;
  religion: string;
  maritalStatus: string;
  education: string;
  bloodType: string;
  email: string;
  rt: string;
  rw: string;
  postalCode: string;
  residencyStatus: string;
  latitude: number;
  longitude: number;
  updatedAt: string;
};

type ResidentRow = {
  id: string;
  nik_enc: string;
  name_enc: string;
  family_card_enc: string;
  gender_enc: string;
  gender_bidx: string;
  birth_place_enc: string;
  birth_date_enc: string;
  birth_year: number;
  religion_enc: string;
  marital_status_enc: string;
  education_enc: string;
  occupation_enc: string;
  blood_type_enc: string;
  phone_enc: string;
  email_enc: string;
  address_enc: string;
  rt_enc: string;
  rw_enc: string;
  hamlet_enc: string;
  postal_code_enc: string;
  residency_status_enc: string;
  latitude: number;
  longitude: number;
  created_at: Date;
  updated_at: Date;
};

const SELECT_COLUMNS = `id, nik_enc, name_enc, family_card_enc, gender_enc, gender_bidx, birth_place_enc,
  birth_date_enc, birth_year, religion_enc, marital_status_enc, education_enc, occupation_enc,
  blood_type_enc, phone_enc, email_enc, address_enc, rt_enc, rw_enc, hamlet_enc, postal_code_enc,
  residency_status_enc, latitude, longitude, created_at, updated_at`;

function toListItem(row: ResidentRow): ResidentListItem {
  return {
    id: row.id,
    name: safeDecryptText(row.name_enc),
    nik: safeDecryptText(row.nik_enc),
    familyCard: safeDecryptText(row.family_card_enc),
    gender: safeDecryptText(row.gender_enc),
    age: ageFromBirthYear(row.birth_year),
    birthYear: row.birth_year,
    occupation: safeDecryptText(row.occupation_enc),
    hamlet: safeDecryptText(row.hamlet_enc),
    address: safeDecryptText(row.address_enc),
    phone: safeDecryptText(row.phone_enc),
    createdAt: new Date(row.created_at).toISOString(),
  };
}

export function toResidentDetail(row: ResidentRow): ResidentDetail {
  return {
    ...toListItem(row),
    birthPlace: safeDecryptText(row.birth_place_enc),
    birthDate: safeDecryptText(row.birth_date_enc),
    religion: safeDecryptText(row.religion_enc),
    maritalStatus: safeDecryptText(row.marital_status_enc),
    education: safeDecryptText(row.education_enc),
    bloodType: safeDecryptText(row.blood_type_enc),
    email: safeDecryptText(row.email_enc),
    rt: safeDecryptText(row.rt_enc),
    rw: safeDecryptText(row.rw_enc),
    postalCode: safeDecryptText(row.postal_code_enc),
    residencyStatus: safeDecryptText(row.residency_status_enc),
    latitude: row.latitude,
    longitude: row.longitude,
    updatedAt: new Date(row.updated_at).toISOString(),
  };
}

export async function listResidents(filters: ResidentFilters) {
  const pageSize = Math.min(Math.max(filters.perPage ?? 12, 5), 50);
  const currentYear = new Date().getFullYear();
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
    if (!tokens) {
      searchTooShort = true;
    } else {
      params.push(tokens);
      where.push(`r.search_tokens @> $${params.length}::text[]`);
    }
  }
  if (filters.gender && (GENDERS as readonly string[]).includes(filters.gender)) add("r.gender_bidx = ?", blindIndex("gender", filters.gender));
  if (filters.occupation && (OCCUPATIONS as readonly string[]).includes(filters.occupation)) add("r.occupation_bidx = ?", blindIndex("occupation", filters.occupation));
  if (filters.hamlet && (HAMLETS as readonly string[]).includes(filters.hamlet)) add("r.hamlet_bidx = ?", blindIndex("hamlet", filters.hamlet));
  switch (filters.age) {
    case "anak": where.push(`r.birth_year >= ${currentYear - 14}`); break;
    case "remaja": {
      params.push(currentYear - 24, currentYear - 15);
      where.push(`r.birth_year BETWEEN $${params.length - 1} AND $${params.length}`);
      break;
    }
    case "dewasa": {
      params.push(currentYear - 59, currentYear - 25);
      where.push(`r.birth_year BETWEEN $${params.length - 1} AND $${params.length}`);
      break;
    }
    case "lansia": where.push(`r.birth_year <= ${currentYear - 60}`); break;
    default: break;
  }
  const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";

  if (searchTooShort) {
    return { items: [] as ResidentListItem[], total: 0, page: 1, perPage: pageSize, totalPages: 1, searchTooShort };
  }

  const countRows = await query<{ total: number }>(`SELECT COUNT(*)::int AS total FROM residents r ${whereSql}`, params);
  const total = countRows[0]?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.min(Math.max(filters.page ?? 1, 1), totalPages);
  const offset = (page - 1) * pageSize;

  const rows = await query<ResidentRow>(
    `SELECT ${SELECT_COLUMNS} FROM residents r ${whereSql} ORDER BY r.created_at DESC, r.id DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
    [...params, pageSize, offset],
  );
  return { items: rows.map(toListItem), total, page, perPage: pageSize, totalPages, searchTooShort };
}

export async function getResidentById(id: string): Promise<ResidentDetail | null> {
  const rows = await query<ResidentRow>(`SELECT ${SELECT_COLUMNS} FROM residents WHERE id = $1 LIMIT 1`, [id]);
  return rows[0] ? toResidentDetail(rows[0]) : null;
}

/** Ambil data mentah terdekripsi untuk keperluan pembaruan (tidak dikirim ke client). */
export async function getResidentRawForForm(id: string): Promise<ResidentInput | null> {
  const d = await getResidentById(id);
  if (!d) return null;
  return {
    nik: d.nik, name: d.name, family_card: d.familyCard, gender: d.gender as ResidentInput["gender"],
    birth_place: d.birthPlace, birth_date: d.birthDate, religion: d.religion as ResidentInput["religion"],
    marital_status: d.maritalStatus as ResidentInput["marital_status"], education: d.education as ResidentInput["education"],
    occupation: d.occupation as ResidentInput["occupation"], blood_type: d.bloodType as ResidentInput["blood_type"],
    phone: d.phone, email: d.email, address: d.address, rt: d.rt, rw: d.rw,
    hamlet: d.hamlet as ResidentInput["hamlet"], postal_code: d.postalCode,
    residency_status: d.residencyStatus as ResidentInput["residency_status"],
    latitude: d.latitude, longitude: d.longitude,
  };
}

let occupationCache: { at: number; values: string[] } | null = null;

export async function getOccupationOptions(): Promise<string[]> {
  if (occupationCache && Date.now() - occupationCache.at < 5 * 60 * 1000) return occupationCache.values;
  // Ciphertext berbeda untuk nilai sama, jadi DISTINCT harus memakai blind index.
  const rows = await query<{ occupation_bidx: string; occupation_enc: string }>(
    `SELECT DISTINCT ON (occupation_bidx) occupation_bidx, occupation_enc FROM residents`,
  );
  const set = new Set<string>();
  for (const r of rows) set.add(safeDecryptText(r.occupation_enc));
  const known = OCCUPATIONS as readonly string[];
  const values = [...set].filter(Boolean).sort((a, b) => {
    const ai = known.indexOf(a);
    const bi = known.indexOf(b);
    if (ai !== -1 && bi !== -1) return ai - bi;
    if (ai !== -1) return -1;
    if (bi !== -1) return 1;
    return a.localeCompare(b);
  });
  occupationCache = { at: Date.now(), values };
  return values;
}

export async function getResidentGroups() {
  const currentYear = new Date().getFullYear();
  // Agregasi di SQL: hasil hanya puluhan/ratusan baris, bukan 25.000 baris penuh.
  const [rows, occupationSamples] = await Promise.all([
    query<{
      gender_bidx: string; religion_bidx: string; education_bidx: string; marital_status_bidx: string;
      hamlet_bidx: string; residency_status_bidx: string; occupation_bidx: string; age_bucket: number; total: number;
    }>(
      `SELECT gender_bidx, religion_bidx, education_bidx, marital_status_bidx, hamlet_bidx, residency_status_bidx,
              occupation_bidx,
              CASE WHEN birth_year >= $1 THEN 0 WHEN birth_year >= $2 THEN 1 WHEN birth_year >= $3 THEN 2 ELSE 3 END AS age_bucket,
              COUNT(*)::int AS total
         FROM residents
        GROUP BY 1, 2, 3, 4, 5, 6, 7, 8`,
      [currentYear - 14, currentYear - 24, currentYear - 59],
    ),
    query<{ occupation_bidx: string; occupation_enc: string }>(
      `SELECT DISTINCT ON (occupation_bidx) occupation_bidx, occupation_enc FROM residents`,
    ),
  ]);
  const occupationLabelByBidx = new Map(occupationSamples.map((s) => [s.occupation_bidx, safeDecryptText(s.occupation_enc)]));

  const labelMap = (namespace: string, values: readonly string[]) =>
    new Map(values.map((v) => [blindIndex(namespace, v), v]));
  const genderMap = labelMap("gender", GENDERS);
  const religionMap = labelMap("religion", RELIGIONS);
  const educationMap = labelMap("education", EDUCATIONS);
  const maritalMap = labelMap("marital", MARITAL_STATUSES);
  const hamletMap = labelMap("hamlet", HAMLETS);
  const residencyMap = labelMap("residency", RESIDENCY_STATUSES);

  const genderCounts = new Map<string, number>();
  const religionCounts = new Map<string, number>();
  const educationCounts = new Map<string, number>();
  const maritalCounts = new Map<string, number>();
  const hamletCounts = new Map<string, number>();
  const residencyCounts = new Map<string, number>();
  const occupationCounts = new Map<string, number>();
  const ageCounts = new Map<string, { total: number; male: number; female: number }>();
  for (const g of RESIDENT_AGE_GROUPS) ageCounts.set(g.label, { total: 0, male: 0, female: 0 });

  let totalResidents = 0;
  for (const r of rows) {
    const n = r.total;
    totalResidents += n;
    const genderLabel = genderMap.get(r.gender_bidx);
    if (genderLabel) genderCounts.set(genderLabel, (genderCounts.get(genderLabel) ?? 0) + n);
    const religionLabel = religionMap.get(r.religion_bidx);
    if (religionLabel) religionCounts.set(religionLabel, (religionCounts.get(religionLabel) ?? 0) + n);
    const educationLabel = educationMap.get(r.education_bidx);
    if (educationLabel) educationCounts.set(educationLabel, (educationCounts.get(educationLabel) ?? 0) + n);
    const maritalLabel = maritalMap.get(r.marital_status_bidx);
    if (maritalLabel) maritalCounts.set(maritalLabel, (maritalCounts.get(maritalLabel) ?? 0) + n);
    const hamletLabel = hamletMap.get(r.hamlet_bidx);
    if (hamletLabel) hamletCounts.set(hamletLabel, (hamletCounts.get(hamletLabel) ?? 0) + n);
    const residencyLabel = residencyMap.get(r.residency_status_bidx);
    if (residencyLabel) residencyCounts.set(residencyLabel, (residencyCounts.get(residencyLabel) ?? 0) + n);

    const occLabel = occupationLabelByBidx.get(r.occupation_bidx) ?? "Lainnya";
    occupationCounts.set(occLabel, (occupationCounts.get(occLabel) ?? 0) + n);

    const bucket = ageCounts.get(RESIDENT_AGE_GROUPS[Math.min(Math.max(r.age_bucket, 0), 3)].label)!;
    bucket.total += n;
    if (genderLabel === "Laki-laki") bucket.male += n;
    else bucket.female += n;
  }

  const fromCounts = (values: readonly string[], counts: Map<string, number>) =>
    values.map((label) => ({ label, count: counts.get(label) ?? 0 }));

  return {
    total: totalResidents,
    gender: fromCounts(GENDERS, genderCounts),
    age: RESIDENT_AGE_GROUPS.map((g) => ({ label: g.label, ...(ageCounts.get(g.label) ?? { total: 0, male: 0, female: 0 }) })),
    occupation: [...occupationCounts.entries()].map(([label, count]) => ({ label, count })).sort((a, b) => b.count - a.count),
    religion: fromCounts(RELIGIONS, religionCounts),
    education: fromCounts(EDUCATIONS, educationCounts),
    marital: fromCounts(MARITAL_STATUSES, maritalCounts),
    hamlet: fromCounts(HAMLETS, hamletCounts),
    residency: fromCounts(RESIDENCY_STATUSES, residencyCounts),
  };
}

export async function getResidentMapPoints() {
  const currentYear = new Date().getFullYear();
  // Petakan blind index ke kode pendek di SQL agar payload 25.000 titik tetap ringan.
  const params: string[] = [];
  const genderCases = GENDERS.map((g) => {
    params.push(blindIndex("gender", g));
    return `WHEN $${params.length} THEN '${g === "Laki-laki" ? "L" : "P"}'`;
  }).join(" ");
  const hamletCases = HAMLETS.map((h) => {
    params.push(blindIndex("hamlet", h));
    return `WHEN $${params.length} THEN '${h.replace("Dusun ", "")}'`;
  }).join(" ");
  const rows = await query<{
    id: string; g: string; h: string; birth_year: number; latitude: number; longitude: number;
  }>(
    `SELECT id,
            CASE gender_bidx ${genderCases} ELSE '?' END AS g,
            CASE hamlet_bidx ${hamletCases} ELSE 'Lainnya' END AS h,
            birth_year, latitude, longitude
       FROM residents`,
    params,
  );
  return rows.map((r) => ({
    id: r.id,
    g: r.g,
    h: r.h,
    a: Math.max(0, currentYear - r.birth_year),
    lat: r.latitude,
    lng: r.longitude,
  }));
}

/** Clustering dilakukan di SQL per sel grid sesuai zoom agar respons peta tetap kecil. */
export async function getResidentMapView(input: {
  bounds: { west: number; south: number; east: number; north: number };
  zoom: number;
  gender?: string;
  hamlet?: string;
}) {
  const currentYear = new Date().getFullYear();
  const zoom = Math.min(Math.max(Math.round(input.zoom), 5), 19);
  const cellPx = zoom >= 17 ? 14 : zoom >= 15 ? 32 : 56;
  const cellDeg = (360 / (256 * 2 ** zoom)) * cellPx;
  const latStep = cellDeg;
  const lngStep = cellDeg / Math.max(Math.cos((((input.bounds.south + input.bounds.north) / 2) * Math.PI) / 180), 0.2);

  const filterSql: string[] = [];
  const filterParams: unknown[] = [];
  const addFilter = (sql: string, value: unknown) => {
    filterParams.push(value);
    filterSql.push(sql.replace("?", `$${filterParams.length}`));
  };
  if (input.gender === "L" || input.gender === "P") {
    addFilter("gender_bidx = ?", blindIndex("gender", input.gender === "L" ? "Laki-laki" : "Perempuan"));
  }
  if (input.hamlet) {
    const full = HAMLETS.find((h) => h === input.hamlet || h.replace("Dusun ", "") === input.hamlet);
    if (full) addFilter("hamlet_bidx = ?", blindIndex("hamlet", full));
  }
  const filterWhere = filterSql.length ? `WHERE ${filterSql.join(" AND ")}` : "";
  const clusterFilter = filterSql.length
    ? `AND ${filterSql.map((s) => s.replace(/\$(\d+)/g, (_, n: string) => `$${Number(n) + 6}`)).join(" AND ")}`
    : "";

  const genderCode = new Map(GENDERS.map((g) => [blindIndex("gender", g), g === "Laki-laki" ? "L" : "P"]));
  const hamletCode = new Map(HAMLETS.map((h) => [blindIndex("hamlet", h), h.replace("Dusun ", "")]));
  const { west, south, east, north } = input.bounds;
  const clusterParams = [south, north, west, east, latStep, lngStep, ...filterParams];

  const [rows, summaryRows] = await Promise.all([
    query<{
      n: number; lat: number; lng: number; sample_id: string; gender_bidx: string; hamlet_bidx: string; birth_year: number;
    }>(
      `SELECT COUNT(*)::int AS n,
              AVG(latitude) AS lat,
              AVG(longitude) AS lng,
              MIN(id::text) AS sample_id,
              MIN(gender_bidx) AS gender_bidx,
              MIN(hamlet_bidx) AS hamlet_bidx,
              MIN(birth_year)::int AS birth_year
         FROM residents
        WHERE latitude BETWEEN $1 AND $2
          AND longitude BETWEEN $3 AND $4
          ${clusterFilter}
        GROUP BY floor(latitude / $5), floor(longitude / $6)`,
      clusterParams,
    ),
    query<{
      total_all: number; total: number; min_lat: number | null; max_lat: number | null; min_lng: number | null; max_lng: number | null;
    }>(
      `SELECT (SELECT COUNT(*)::int FROM residents) AS total_all,
              COUNT(*)::int AS total,
              MIN(latitude) AS min_lat, MAX(latitude) AS max_lat,
              MIN(longitude) AS min_lng, MAX(longitude) AS max_lng
         FROM residents ${filterWhere}`,
      filterParams,
    ),
  ]);

  const round6 = (v: number) => Math.round(v * 1e6) / 1e6;
  const clusters = rows.map((r) => {
    const base = { lat: round6(r.lat), lng: round6(r.lng), count: r.n };
    if (r.n !== 1) return base;
    return {
      ...base,
      id: r.sample_id,
      g: genderCode.get(r.gender_bidx) ?? "?",
      h: hamletCode.get(r.hamlet_bidx) ?? "Lainnya",
      a: Math.max(0, currentYear - r.birth_year),
    };
  });
  const summary = summaryRows[0];
  const bounds = summary && summary.min_lat != null && summary.max_lat != null && summary.min_lng != null && summary.max_lng != null
    ? { minLat: summary.min_lat, minLng: summary.min_lng, maxLat: summary.max_lat, maxLng: summary.max_lng }
    : null;
  return {
    clusters,
    total: summary?.total ?? 0,
    totalAll: summary?.total_all ?? 0,
    bounds,
  };
}

/** Detail ringkas untuk popup peta; didekripsi hanya saat titik diklik. */
export async function getResidentMapDetail(id: string) {
  const rows = await query<{
    id: string; name_enc: string; nik_enc: string; gender_enc: string; hamlet_enc: string; birth_year: number;
  }>(`SELECT id, name_enc, nik_enc, gender_enc, hamlet_enc, birth_year FROM residents WHERE id = $1 LIMIT 1`, [id]);
  const r = rows[0];
  if (!r) return null;
  return {
    id: r.id,
    name: safeDecryptText(r.name_enc),
    nik: maskNik(safeDecryptText(r.nik_enc), 4),
    gender: safeDecryptText(r.gender_enc),
    age: ageFromBirthYear(r.birth_year),
    hamlet: safeDecryptText(r.hamlet_enc),
  };
}

export async function getResidentStatsSummary() {
  const currentYear = new Date().getFullYear();
  const male = blindIndex("gender", "Laki-laki");
  const female = blindIndex("gender", "Perempuan");
  const rows = await query<{
    total: number; kk: number; male: number; female: number; anak: number; remaja: number; dewasa: number; lansia: number;
  }>(
    `SELECT COUNT(*)::int AS total,
            COUNT(DISTINCT family_card_bidx)::int AS kk,
            COUNT(*) FILTER (WHERE gender_bidx = $1)::int AS male,
            COUNT(*) FILTER (WHERE gender_bidx = $2)::int AS female,
            COUNT(*) FILTER (WHERE birth_year >= $3)::int AS anak,
            COUNT(*) FILTER (WHERE birth_year BETWEEN $4 AND $5)::int AS remaja,
            COUNT(*) FILTER (WHERE birth_year BETWEEN $6 AND $7)::int AS dewasa,
            COUNT(*) FILTER (WHERE birth_year <= $8)::int AS lansia
       FROM residents`,
    [male, female, currentYear - 14, currentYear - 24, currentYear - 15, currentYear - 59, currentYear - 25, currentYear - 60],
  );
  const r = rows[0] ?? { total: 0, kk: 0, male: 0, female: 0, anak: 0, remaja: 0, dewasa: 0, lansia: 0 };
  return {
    total: r.total, kk: r.kk, male: r.male, female: r.female,
    age: [
      { label: RESIDENT_AGE_GROUPS[0].label, count: r.anak },
      { label: RESIDENT_AGE_GROUPS[1].label, count: r.remaja },
      { label: RESIDENT_AGE_GROUPS[2].label, count: r.dewasa },
      { label: RESIDENT_AGE_GROUPS[3].label, count: r.lansia },
    ],
  };
}
