// Konstanta bersama antara server dan client. Tidak ada data rahasia di sini.

export const APP_NAME = "Sukamaju";
export const VILLAGE_NAME = "Desa Sukamaju";
export const VILLAGE_DISTRICT = "Kecamatan Cisarua";
export const VILLAGE_REGENCY = "Kabupaten Bogor";
export const VILLAGE_ADDRESS = "Jl. Raya Cisarua No. 12, Sukamaju, Cisarua, Bogor 16750";
export const VILLAGE_HEAD = "H. Suryana Wijaya";
export const VILLAGE_HEAD_NIP = "19710512 199603 1 004";
export const VILLAGE_CENTER = { lat: -6.6972, lng: 106.9328 };

export const ROLES = ["super_admin", "admin", "petugas"] as const;
export type Role = (typeof ROLES)[number];

export const ROLE_LABELS: Record<Role, string> = {
  super_admin: "Super Admin",
  admin: "Admin",
  petugas: "Petugas",
};

export const ROLE_DESCRIPTIONS: Record<Role, string> = {
  super_admin: "Akses penuh, termasuk pengelolaan akun dan pengaturan hak akses.",
  admin: "Mengelola seluruh data, menyetujui surat, dan mempublikasikan berita.",
  petugas: "Melayani pendataan, pengajuan surat, aset, dan draf berita.",
};

export type Permission =
  | "residents.view"
  | "residents.create"
  | "residents.edit"
  | "residents.delete"
  | "letters.view"
  | "letters.create"
  | "letters.process"
  | "letters.decide"
  | "news.view"
  | "news.create"
  | "news.edit"
  | "news.publish"
  | "news.delete"
  | "assets.view"
  | "assets.create"
  | "assets.edit"
  | "assets.delete"
  | "users.view"
  | "users.manage";

export const ROLE_PERMISSIONS: Record<Role, Permission[]> = {
  super_admin: [
    "residents.view", "residents.create", "residents.edit", "residents.delete",
    "letters.view", "letters.create", "letters.process", "letters.decide",
    "news.view", "news.create", "news.edit", "news.publish", "news.delete",
    "assets.view", "assets.create", "assets.edit", "assets.delete",
    "users.view", "users.manage",
  ],
  admin: [
    "residents.view", "residents.create", "residents.edit", "residents.delete",
    "letters.view", "letters.create", "letters.process", "letters.decide",
    "news.view", "news.create", "news.edit", "news.publish", "news.delete",
    "assets.view", "assets.create", "assets.edit", "assets.delete",
    "users.view",
  ],
  petugas: [
    "residents.view", "residents.create", "residents.edit",
    "letters.view", "letters.create", "letters.process",
    "news.view", "news.create", "news.edit",
    "assets.view", "assets.create", "assets.edit",
  ],
};

export function can(role: Role | undefined | null, permission: Permission): boolean {
  return !!role && ROLE_PERMISSIONS[role].includes(permission);
}

export const GENDERS = ["Laki-laki", "Perempuan"] as const;
export const RELIGIONS = ["Islam", "Kristen", "Katolik", "Hindu", "Buddha", "Konghucu", "Kepercayaan"] as const;
export const MARITAL_STATUSES = ["Belum Kawin", "Kawin", "Cerai Hidup", "Cerai Mati"] as const;
export const EDUCATIONS = ["Belum Sekolah", "SD/Sederajat", "SMP/Sederajat", "SMA/SMK/Sederajat", "Diploma", "Sarjana", "Magister", "Doktor"] as const;
export const BLOOD_TYPES = ["A", "B", "AB", "O", "-"] as const;
export const RESIDENCY_STATUSES = ["Tetap", "Sementara", "Pendatang"] as const;
export const OCCUPATIONS = [
  "Petani", "Buruh Harian Lepas", "Karyawan Swasta", "Wiraswasta", "Pedagang",
  "PNS", "Guru", "Tenaga Kesehatan", "Nelayan", "Sopir", "Tukang Bangunan",
  "Pensiunan", "Ibu Rumah Tangga", "Pelajar/Mahasiswa", "Belum Bekerja", "Lainnya",
] as const;
export const HAMLETS = ["Dusun Sukamaju", "Dusun Cibedug", "Dusun Pasirhalang", "Dusun Mekarwangi"] as const;
export const HAMLET_CENTERS: Record<string, { lat: number; lng: number }> = {
  "Dusun Sukamaju": { lat: -6.6972, lng: 106.9328 },
  "Dusun Cibedug": { lat: -6.7085, lng: 106.9442 },
  "Dusun Pasirhalang": { lat: -6.6862, lng: 106.9205 },
  "Dusun Mekarwangi": { lat: -6.7068, lng: 106.9186 },
};

export const LETTER_TYPES = [
  { value: "domisili", label: "Surat Keterangan Domisili" },
  { value: "pengantar", label: "Surat Pengantar" },
  { value: "usaha", label: "Surat Keterangan Usaha" },
  { value: "tidak_mampu", label: "Surat Keterangan Tidak Mampu" },
  { value: "kelahiran", label: "Surat Keterangan Kelahiran" },
  { value: "kematian", label: "Surat Keterangan Kematian" },
  { value: "pindah", label: "Surat Keterangan Pindah" },
  { value: "lainnya", label: "Surat Keterangan Lainnya" },
] as const;
export type LetterType = (typeof LETTER_TYPES)[number]["value"];

export const LETTER_STATUSES = ["diajukan", "diproses", "disetujui", "ditolak"] as const;
export type LetterStatus = (typeof LETTER_STATUSES)[number];

export const LETTER_STATUS_LABELS: Record<LetterStatus, string> = {
  diajukan: "Diajukan",
  diproses: "Diproses",
  disetujui: "Disetujui",
  ditolak: "Ditolak",
};

export const LETTER_TYPE_LABELS: Record<string, string> = Object.fromEntries(
  LETTER_TYPES.map((t) => [t.value, t.label]),
);

export const NEWS_CATEGORIES = ["Pengumuman", "Kegiatan", "Pembangunan", "Kesehatan", "Pendidikan", "Ekonomi"] as const;
export const NEWS_STATUSES = ["draft", "published"] as const;
export type NewsStatus = (typeof NEWS_STATUSES)[number];
export const NEWS_STATUS_LABELS: Record<NewsStatus, string> = {
  draft: "Draf",
  published: "Dipublikasikan",
};

export const ASSET_CATEGORIES = [
  "Tanah", "Bangunan", "Kendaraan", "Peralatan Kantor", "Peralatan Kesehatan",
  "Peralatan Olahraga", "Furnitur", "Elektronik", "Jalan & Irigasi", "Lainnya",
] as const;
export const ASSET_CATEGORY_CODES = {
  Tanah: "TNH",
  Bangunan: "BNG",
  Kendaraan: "KND",
  "Peralatan Kantor": "PKT",
  "Peralatan Kesehatan": "PKS",
  "Peralatan Olahraga": "POR",
  Furnitur: "FUR",
  Elektronik: "ELK",
  "Jalan & Irigasi": "JLG",
  Lainnya: "LAI",
} as const satisfies Record<(typeof ASSET_CATEGORIES)[number], string>;
export const ASSET_CONDITIONS = [
  { value: "baik", label: "Baik" },
  { value: "rusak_ringan", label: "Rusak Ringan" },
  { value: "rusak_berat", label: "Rusak Berat" },
] as const;
export const ASSET_CONDITION_LABELS: Record<string, string> = Object.fromEntries(
  ASSET_CONDITIONS.map((c) => [c.value, c.label]),
);
export const ASSET_UNITS = ["Unit", "Buah", "Set", "Bangunan", "Bidang", "Meter Persegi", "Kilometer"] as const;

export const RESIDENT_AGE_GROUPS = [
  { value: "anak", label: "Anak (0–14 th)" },
  { value: "remaja", label: "Remaja (15–24 th)" },
  { value: "dewasa", label: "Dewasa (25–59 th)" },
  { value: "lansia", label: "Lansia (60+ th)" },
] as const;
export type AgeGroup = (typeof RESIDENT_AGE_GROUPS)[number]["value"];

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

export const PUBLIC_PATHS = ["/login", "/berita"];
