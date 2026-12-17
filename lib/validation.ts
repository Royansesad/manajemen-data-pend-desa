import { z } from "zod";
import {
  ASSET_CATEGORIES, ASSET_CONDITIONS, ASSET_UNITS, BLOOD_TYPES, EDUCATIONS, GENDERS,
  HAMLETS, LETTER_TYPES, MARITAL_STATUSES, NEWS_CATEGORIES, OCCUPATIONS, RELIGIONS,
  RESIDENCY_STATUSES, ROLES,
} from "./constants";

export type ActionState = {
  ok: boolean;
  message?: string;
  errors?: Record<string, string>;
  values?: Record<string, string>;
} | undefined;

export function fieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "form");
    if (!out[key]) out[key] = issue.message;
  }
  return out;
}

const PHONE_RE = /^(\+62|62|0)8[1-9][0-9]{6,11}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const NIK_RE = /^[0-9]{16}$/;
const DATE_RE = /^\d{2}-\d{2}-\d{4}$/;

function isValidDate(value: string): boolean {
  if (!DATE_RE.test(value)) return false;
  const [d, m, y] = value.split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d;
}

export function parseBirthDate(value: string): { day: number; month: number; year: number } | null {
  if (!isValidDate(value)) return null;
  const [day, month, year] = value.split("-").map(Number);
  return { day, month, year };
}

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().min(1, "Email wajib diisi.").regex(EMAIL_RE, "Format email tidak valid."),
  password: z.string().min(1, "Kata sandi wajib diisi.").max(200),
});

export const residentSchema = z.object({
  nik: z.string().trim().regex(NIK_RE, "NIK harus 16 digit angka."),
  name: z.string().trim().min(3, "Nama minimal 3 karakter.").max(120, "Nama maksimal 120 karakter."),
  family_card: z.string().trim().regex(NIK_RE, "Nomor KK harus 16 digit angka."),
  gender: z.enum(GENDERS, "Jenis kelamin tidak valid."),
  birth_place: z.string().trim().min(2, "Tempat lahir wajib diisi.").max(80),
  birth_date: z.string().trim().refine((v) => {
    const d = parseBirthDate(v);
    if (!d) return false;
    const year = new Date().getFullYear();
    return d.year >= 1900 && d.year <= year;
  }, "Tanggal lahir tidak valid (format DD-MM-YYYY)."),
  religion: z.enum(RELIGIONS, "Agama tidak valid."),
  marital_status: z.enum(MARITAL_STATUSES, "Status perkawinan tidak valid."),
  education: z.enum(EDUCATIONS, "Pendidikan tidak valid."),
  occupation: z.enum(OCCUPATIONS, "Pekerjaan tidak valid."),
  blood_type: z.enum(BLOOD_TYPES, "Golongan darah tidak valid."),
  phone: z.string().trim().regex(PHONE_RE, "Nomor telepon tidak valid (contoh 081234567890)."),
  email: z.string().trim().max(160).refine((v) => v === "" || EMAIL_RE.test(v), "Format email tidak valid."),
  address: z.string().trim().min(5, "Alamat wajib diisi.").max(250),
  rt: z.string().trim().regex(/^[0-9]{3}$/, "RT harus 3 digit."),
  rw: z.string().trim().regex(/^[0-9]{3}$/, "RW harus 3 digit."),
  hamlet: z.enum(HAMLETS, "Dusun tidak valid."),
  postal_code: z.string().trim().regex(/^[0-9]{5}$/, "Kode pos harus 5 digit."),
  residency_status: z.enum(RESIDENCY_STATUSES, "Status kependudukan tidak valid."),
  latitude: z.coerce.number().finite().min(-90, "Latitude tidak valid.").max(90, "Latitude tidak valid."),
  longitude: z.coerce.number().finite().min(-180, "Longitude tidak valid.").max(180, "Longitude tidak valid."),
});

export type ResidentInput = z.infer<typeof residentSchema>;

export const letterCreateSchema = z.object({
  type: z.enum(LETTER_TYPES.map((t) => t.value) as [string, ...string[]], "Jenis surat tidak valid."),
  applicant_name: z.string().trim().min(3, "Nama pemohon minimal 3 karakter.").max(120),
  applicant_nik: z.string().trim().regex(NIK_RE, "NIK pemohon harus 16 digit angka."),
  applicant_address: z.string().trim().min(5, "Alamat pemohon wajib diisi.").max(250),
  applicant_phone: z.string().trim().regex(PHONE_RE, "Nomor telepon tidak valid (contoh 081234567890)."),
  purpose: z.string().trim().min(10, "Keperluan minimal 10 karakter.").max(500),
  notes: z.string().trim().max(500, "Catatan maksimal 500 karakter.").default(""),
});

export const letterDecisionSchema = z.object({
  id: z.string().uuid("Surat tidak valid."),
  decision: z.enum(["proses", "setujui", "tolak"], "Keputusan tidak valid."),
  reason: z.string().trim().max(500).default(""),
});

export const newsSchema = z.object({
  title: z.string().trim().min(6, "Judul minimal 6 karakter.").max(160, "Judul maksimal 160 karakter."),
  category: z.enum(NEWS_CATEGORIES, "Kategori tidak valid."),
  excerpt: z.string().trim().max(300, "Ringkasan maksimal 300 karakter.").default(""),
  content: z.string().trim().min(50, "Isi berita minimal 50 karakter.").max(20000, "Isi berita terlalu panjang."),
  status: z.enum(["draft", "published"], "Status tidak valid."),
  is_pinned: z.string().optional(),
});

export const assetSchema = z.object({
  code: z.string().trim().toUpperCase().regex(/^[A-Z0-9][A-Z0-9-]{2,29}$/, "Kode aset 3–30 karakter (huruf, angka, tanda hubung)."),
  name: z.string().trim().min(3, "Nama aset minimal 3 karakter.").max(120),
  category: z.enum(ASSET_CATEGORIES, "Kategori tidak valid."),
  condition: z.enum(ASSET_CONDITIONS.map((c) => c.value) as [string, ...string[]], "Kondisi tidak valid."),
  quantity: z.coerce.number().int("Jumlah harus bilangan bulat.").min(1, "Jumlah minimal 1.").max(1_000_000, "Jumlah terlalu besar."),
  unit: z.enum(ASSET_UNITS, "Satuan tidak valid."),
  location_name: z.string().trim().min(3, "Lokasi wajib diisi.").max(160),
  latitude: z.coerce.number().finite().min(-90, "Latitude tidak valid.").max(90, "Latitude tidak valid."),
  longitude: z.coerce.number().finite().min(-180, "Longitude tidak valid.").max(180, "Longitude tidak valid."),
  acquisition_date: z.string().trim().max(20).refine((v) => v === "" || isValidDate(v), "Tanggal perolehan tidak valid (DD-MM-YYYY).").default(""),
  notes: z.string().trim().max(500, "Catatan maksimal 500 karakter.").default(""),
});

export type AssetInput = z.infer<typeof assetSchema>;

const passwordSchema = z.string().min(10, "Kata sandi minimal 10 karakter.")
  .max(128, "Kata sandi maksimal 128 karakter.")
  .regex(/[a-z]/, "Kata sandi harus memiliki huruf kecil.")
  .regex(/[A-Z]/, "Kata sandi harus memiliki huruf besar.")
  .regex(/[0-9]/, "Kata sandi harus memiliki angka.")
  .regex(/[^a-zA-Z0-9]/, "Kata sandi harus memiliki simbol.");

export const changePasswordSchema = z
  .object({
    current_password: z.string().min(1, "Kata sandi saat ini wajib diisi.").max(200),
    new_password: passwordSchema,
    confirm_password: z.string().min(1, "Ulangi kata sandi baru."),
  })
  .refine((data) => data.new_password === data.confirm_password, {
    path: ["confirm_password"],
    message: "Konfirmasi kata sandi tidak sama.",
  });

export const userCreateSchema = z.object({
  name: z.string().trim().min(3, "Nama minimal 3 karakter.").max(100),
  email: z.string().trim().toLowerCase().regex(EMAIL_RE, "Format email tidak valid.").max(160),
  role: z.enum(ROLES, "Peran tidak valid."),
  is_active: z.string().optional(),
  password: passwordSchema,
});

export const userUpdateSchema = z.object({
  id: z.string().uuid("Pengguna tidak valid."),
  name: z.string().trim().min(3, "Nama minimal 3 karakter.").max(100),
  email: z.string().trim().toLowerCase().regex(EMAIL_RE, "Format email tidak valid.").max(160),
  role: z.enum(ROLES, "Peran tidak valid."),
  is_active: z.string().optional(),
  password: z.string().max(128).optional().default("").refine((v) => v === "" || passwordSchema.safeParse(v).success, "Kata sandi minimal 10 karakter dengan huruf besar, kecil, angka, dan simbol."),
});
