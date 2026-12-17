/**
 * Seeder data dummy lengkap untuk Desa Sukamaju.
 * Menghasilkan 25.000 penduduk, 3.000 surat, 1.800 aset, 24 berita, 3 akun.
 * Semua data adalah fiktif. Jalankan: npm run db:seed
 */
import path from "node:path";
import { existsSync, readFileSync } from "node:fs";
import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import type { PoolClient } from "pg";
import {
  blindIndex, encryptBuffer, encryptText, searchTokens,
} from "../lib/crypto";
import { deleteEncryptedObject, putEncryptedObject } from "../lib/storage";
import {
  ASSET_CATEGORIES, BLOOD_TYPES,
  HAMLETS, HAMLET_CENTERS, LETTER_TYPES, OCCUPATIONS,
  RELIGIONS, RESIDENCY_STATUSES, VILLAGE_CENTER,
} from "../lib/constants";

if (typeof process.loadEnvFile === "function") {
  try { process.loadEnvFile(path.resolve(process.cwd(), ".env.local")); } catch { /* opsional */ }
}

const RESIDENT_COUNT = 25_000;
const FAMILY_COUNT = 6_500;
const LETTER_COUNT = 3_000;
const ASSET_COUNT = 1_800;
const SEED = 20261216;

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rnd = mulberry32(SEED);
const pick = <T,>(arr: readonly T[]): T => arr[Math.floor(rnd() * arr.length)];
const int = (min: number, max: number) => Math.floor(rnd() * (max - min + 1)) + min;
const pad = (n: number, len: number) => String(n).padStart(len, "0");
const chance = (p: number) => rnd() < p;
const daysAgo = (maxDays: number) => new Date(Date.now() - Math.floor(rnd() * maxDays * 86400000));

const MALE_FIRST = ["Ahmad", "Muhammad", "Abdul", "Budi", "Dedi", "Eko", "Fajar", "Gilang", "Hendra", "Iwan", "Joko", "Kusnadi", "Lukman", "Maman", "Nanda", "Oki", "Putra", "Rizki", "Slamet", "Taufik", "Ujang", "Wahyu", "Yusuf", "Zainal", "Agus", "Bambang", "Cecep", "Darmawan", "Endang", "Farhan", "Galih", "Haris", "Imam", "Jamal", "Kamil", "Lutfi", "Miftah", "Naufal", "Rafi", "Sandi"];
const FEMALE_FIRST = ["Siti", "Nur", "Dewi", "Ayu", "Rina", "Yuni", "Lestari", "Indah", "Fitri", "Ratna", "Sri", "Wulan", "Maya", "Intan", "Putri", "Rahma", "Sari", "Tika", "Umi", "Vina", "Wati", "Yanti", "Zahra", "Aisyah", "Bella", "Citra", "Dian", "Elis", "Farida", "Gita", "Hesti", "Iis", "Jihan", "Kartika", "Lina", "Mega", "Nia", "Okta", "Rosa", "Sinta"];
const LAST = ["Saputra", "Wijaya", "Nugraha", "Hidayat", "Pratama", "Setiawan", "Kurniawan", "Permana", "Ramadhan", "Firmansyah", "Gunawan", "Susanto", "Hermawan", "Rahayu", "Lestari", "Handayani", "Purnamasari", "Wulandari", "Safitri", "Anggraeni", "Maulana", "Syahputra", "Siregar", "Nasution", "Harahap", "Sitorus", "Simanjuntak", "Pasaribu", "Sutisna", "Supriatna", "Rukmana", "Mulyadi", "Suherman", "Hakim", "Iskandar", "Mardani", "Setiadi", "Wibisono", "Prabowo", "Santoso"];
const STREETS = ["Melati", "Kenanga", "Mawar", "Anggrek", "Cempaka", "Seroja", "Dahlia", "Flamboyan", "Beringin", "Pinus", "Cemara", "Mahoni"];
const LETTER_PURPOSES: Record<string, string[]> = {
  domisili: ["Persyaratan administrasi sekolah anak", "Persyaratan pembuatan rekening bank", "Persyaratan lamaran kerja", "Persyaratan administrasi kependudukan"],
  pengantar: ["Pengurusan KTP elektronik", "Pengurusan akta kelahiran", "Pengurusan kartu keluarga", "Pengajuan bantuan sosial"],
  usaha: ["Pengajuan kredit usaha mikro", "Persyaratan izin usaha mikro", "Pengajuan bantuan modal UMKM", "Kerja sama pemasaran produk lokal"],
  tidak_mampu: ["Pengajuan beasiswa pendidikan", "Persyaratan bantuan kesehatan", "Pengajuan bantuan sosial", "Keringanan biaya rumah sakit"],
  kelahiran: ["Persyaratan akta kelahiran", "Pengurusan kartu keluarga baru", "Persyaratan jaminan kesehatan"],
  kematian: ["Pengurusan akta kematian", "Persyaratan administrasi warisan", "Penutupan layanan kesehatan"],
  pindah: ["Pindah domisili ke luar kecamatan", "Pindah kerja ke luar daerah", "Persyaratan administrasi mutasi"],
  lainnya: ["Keperluan administrasi umum", "Persyaratan organisasi kemasyarakatan", "Keperluan pengajuan izin kegiatan"],
};
const NEWS_SEED = [
  { title: "Musyawarah Desa Sahkan RKPDes 2027", category: "Pengumuman", excerpt: "Warga dan tokoh masyarakat menyepakati prioritas pembangunan desa untuk tahun anggaran 2027.", pinned: true },
  { title: "Panen Raya Padi di Blok Cibedug", category: "Ekonomi", excerpt: "Kelompok tani Sumber Rejeki mencatat hasil panen meningkat 18 persen dibanding musim sebelumnya.", pinned: false },
  { title: "Kerja Bakti Bersihkan Saluran Irigasi", category: "Kegiatan", excerpt: "Lebih dari 200 warga bergotong royong membersihkan saluran irigasi sepanjang 1,8 kilometer.", pinned: false },
  { title: "Posyandu Melati Gelar Pemeriksaan Balita", category: "Kesehatan", excerpt: "Sebanyak 86 balita mengikuti penimbangan dan pemeriksaan tumbuh kembang bulan ini.", pinned: false },
  { title: "Perbaikan Jalan Lingkungan Dusun Pasirhalang", category: "Pembangunan", excerpt: "Pengerjaan rabat beton jalan lingkungan sepanjang 650 meter memasuki tahap akhir.", pinned: false },
  { title: "Pendaftaran Beasiswa Pelajar Desa Dibuka", category: "Pendidikan", excerpt: "Pelajar berprestasi dari keluarga kurang mampu dapat mendaftar hingga akhir bulan.", pinned: true },
  { title: "Pasar Murah Digelar di Lapangan Sukamaju", category: "Ekonomi", excerpt: "Pemerintah desa bersama BUMDes menyediakan kebutuhan pokok dengan harga terjangkau.", pinned: false },
  { title: "Pelatihan UMKM Digital untuk Pelaku Usaha", category: "Ekonomi", excerpt: "Pelaku usaha mikro belajar memasarkan produk melalui marketplace dan media sosial.", pinned: false },
  { title: "Pemberitahuan Libur Pelayanan Akhir Bulan", category: "Pengumuman", excerpt: "Kantor desa tidak melayani administrasi pada tanggal 28–29 untuk pemeliharaan sistem.", pinned: false },
  { title: "Penyaluran Bantuan Bibit untuk Kelompok Tani", category: "Kegiatan", excerpt: "Sebanyak 12 kelompok tani menerima bibit unggul dan pendampingan budidaya.", pinned: false },
  { title: "Kelas Ibu Balita dan Pemberian Makanan Tambahan", category: "Kesehatan", excerpt: "Kader posyandu mendampingi ibu balita menyusun menu bergizi dengan bahan lokal.", pinned: false },
  { title: "Renovasi Ruang Baca Desa Dimulai", category: "Pembangunan", excerpt: "Ruang baca desa akan dilengkapi koleksi buku anak dan akses internet belajar.", pinned: false },
  { title: "Pengumuman Jadwal Pemilihan Ketua RW 04", category: "Pengumuman", excerpt: "Pemilihan ketua RW 04 akan berlangsung di Balai Desa pada hari Minggu pagi.", pinned: false },
  { title: "Lomba Kebersihan Lingkungan Antar-RT", category: "Kegiatan", excerpt: "Kegiatan ini bertujuan meningkatkan kesadaran warga dalam mengelola sampah rumah tangga.", pinned: false },
  { title: "Pendataan Ulang Lansia Penerima Bantuan", category: "Pengumuman", excerpt: "Petugas desa melakukan verifikasi data lansia di seluruh dusun hingga pekan depan.", pinned: false },
  { title: "Sosialisasi Pencegahan Demam Berdarah", category: "Kesehatan", excerpt: "Warga diajak melakukan 3M plus untuk menekan perkembangbiakan nyamuk aedes aegypti.", pinned: false },
  { title: "Beasiswa Mahasiswa Berprestasi Tahun Ini", category: "Pendidikan", excerpt: "Enam mahasiswa asal desa menerima bantuan biaya pendidikan dari program desa cerdas.", pinned: false },
  { title: "Pembangunan Sumur Bor untuk Air Bersih", category: "Pembangunan", excerpt: "Sumur bor di Dusun Mekarwangi ditargetkan melayani 120 keluarga.", pinned: false },
  { title: "Bazar Produk Lokal dan Kuliner Tradisional", category: "Ekonomi", excerpt: "Produk olahan warga seperti keripik, kopi, dan gula aren dipamerkan dalam bazar desa.", pinned: false },
  { title: "Gotong Royong Bangun Pos Ronda", category: "Kegiatan", excerpt: "Warga RW 02 menyelesaikan pembangunan pos ronda baru untuk meningkatkan keamanan.", pinned: false },
  { title: "Pelatihan Tanggap Bencana untuk Relawan", category: "Kegiatan", excerpt: "Relawan desa dilatih simulasi evakuasi dan pertolongan pertama oleh tim BPBD.", pinned: false },
  { title: "Pengumuman Penerimaan Peserta Kelas Menjahit", category: "Pengumuman", excerpt: "Kelas menjahit gratis dibuka untuk 20 ibu rumah tangga di Balai Desa.", pinned: false },
  { title: "Digitalisasi Layanan Administrasi Desa", category: "Pembangunan", excerpt: "Warga kini dapat mengajukan surat keterangan secara daring dan memantau statusnya.", pinned: false },
  { title: "Perbaikan Drainase di Dusun Sukamaju", category: "Pembangunan", excerpt: "Normalisasi drainase sepanjang 400 meter mengurangi genangan saat musim hujan.", pinned: false },
];
function detectImage(buffer: Buffer): { mime: string; ext: string } {
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return { mime: "image/jpeg", ext: "jpg" };
  if (buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return { mime: "image/png", ext: "png" };
  if (buffer.subarray(0, 4).toString("ascii") === "RIFF" && buffer.subarray(8, 12).toString("ascii") === "WEBP") return { mime: "image/webp", ext: "webp" };
  return { mime: "image/jpeg", ext: "jpg" };
}

const NEWS_CONTENT = [
  "Pemerintah Desa Sukamaju terus mendorong partisipasi warga dalam setiap tahap perencanaan pembangunan. Kegiatan ini menjadi ruang bagi warga untuk menyampaikan kebutuhan dan usulan secara langsung.",
  "Dalam pertemuan tersebut, berbagai usulan dibahas bersama oleh perangkat desa, Badan Permusyawaratan Desa, tokoh masyarakat, dan perwakilan pemuda. Prioritas disusun berdasarkan tingkat kebutuhan serta ketersediaan anggaran.",
  "Kepala Desa Sukamaju menyampaikan bahwa transparansi adalah kunci kepercayaan. Seluruh rencana kegiatan dan penggunaan anggaran akan diumumkan melalui papan informasi desa dan kanal digital resmi.",
  "Warga yang ingin menyampaikan masukan dapat datang langsung ke kantor desa pada hari kerja pukul 08.00–15.00 WIB atau melalui petugas dusun masing-masing. Masukan akan dicatat dan dibahas pada forum berikutnya.",
  "Dengan kerja sama seluruh pihak, program ini diharapkan memberi manfaat nyata, berkelanjutan, dan tepat sasaran bagi masyarakat Desa Sukamaju.",
].join("\n\n");

type ResidentSeed = {
  id: string; nik: string; name: string; familyCard: string; gender: string;
  birthPlace: string; birthDate: string; birthYear: number; religion: string;
  marital: string; education: string; occupation: string; blood: string;
  phone: string; email: string; address: string; rt: string; rw: string;
  hamlet: string; postal: string; residency: string; lat: number; lng: number;
};

async function insertBatch(client: PoolClient, table: string, columns: string[], rows: unknown[][], chunk = 200) {
  const colSql = columns.join(", ");
  for (let i = 0; i < rows.length; i += chunk) {
    const part = rows.slice(i, i + chunk);
    const values: unknown[] = [];
    const tuples = part.map((row) => {
      const ph = row.map((v) => { values.push(v); return `$${values.length}`; }).join(", ");
      return `(${ph})`;
    });
    await client.query(`INSERT INTO ${table} (${colSql}) VALUES ${tuples.join(", ")}`, values);
  }
}

function makeNewsContent(title: string, category: string): string {
  const opening = `SUKAMAJU — ${title}. Kegiatan ini merupakan bagian dari komitmen pemerintah desa bersama seluruh warga untuk mewujudkan Desa Sukamaju yang maju, mandiri, dan sejahtera. Kategori informasi: ${category}.`;
  return [opening, NEWS_CONTENT[0], NEWS_CONTENT[1], NEWS_CONTENT[2], NEWS_CONTENT[3], NEWS_CONTENT[4]].join("\n\n");
}

async function main() {
  const { getPool } = await import("../lib/db");
  const pool = getPool();
  const client = await pool.connect();
  const started = Date.now();
  console.log("Menyiapkan data dummy (fiktif)…");

  let oldMediaNames: string[] = [];
  try {
    await client.query("BEGIN");
    const oldMedia = await client.query<{ stored_name: string }>("SELECT stored_name FROM media_files");
    oldMediaNames = oldMedia.rows.map((r) => r.stored_name);
    await client.query("TRUNCATE asset_history, activity_logs, login_attempts, news, letters, assets, residents, media_files, sessions, users RESTART IDENTITY CASCADE");
    await client.query("SELECT setval('letter_number_seq', 1, false)");

    // ---------------------------------------------------------------- users
    const accounts = [
      { name: "Suryana Wijaya", email: "superadmin@desa.id", password: "SuperAdmin#2026", role: "super_admin" },
      { name: "Rina Kartika", email: "admin@desa.id", password: "AdminDesa#2026", role: "admin" },
      { name: "Dedi Kurniawan", email: "petugas@desa.id", password: "PetugasDesa#2026", role: "petugas" },
    ];
    const userIds: Record<string, string> = {};
    for (const acc of accounts) {
      const hash = await bcrypt.hash(acc.password, 11);
      const res = await client.query<{ id: string }>(
        `INSERT INTO users (name_enc, email_enc, email_bidx, password_hash, role, last_login_at)
         VALUES ($1,$2,$3,$4,$5, now() - interval '2 hours') RETURNING id`,
        [encryptText(acc.name), encryptText(acc.email), blindIndex("user_email", acc.email), hash, acc.role],
      );
      userIds[acc.role] = res.rows[0].id;
    }
    console.log("  ✓ 3 akun pengguna");

    // ------------------------------------------------------------- residents
    const residents: ResidentSeed[] = [];
    const familyCards: string[] = [];
    for (let i = 0; i < FAMILY_COUNT; i++) {
      familyCards.push(`3201${pad(int(100000000000, 999999999999), 12)}`);
    }
    const usedNik = new Set<string>();
    for (let i = 0; i < RESIDENT_COUNT; i++) {
      const gender = chance(0.505) ? "Laki-laki" : "Perempuan";
      const firstName = pick(gender === "Laki-laki" ? MALE_FIRST : FEMALE_FIRST);
      const name = `${firstName} ${pick(LAST)}${chance(0.55) ? " " + pick(LAST) : ""}`;
      const birthYear = chance(0.08) ? int(1940, 1959) : chance(0.35) ? int(1960, 1984) : chance(0.35) ? int(1985, 2005) : int(2006, 2025);
      const month = int(1, 12);
      const day = int(1, 28);
      let nik = "";
      do {
        nik = `3201${pad(int(1, 16), 2)}${pad(day, 2)}${pad(month, 2)}${pad(birthYear % 100, 2)}${pad(int(1, 9999), 4)}`;
      } while (usedNik.has(nik));
      usedNik.add(nik);
      const familyIndex = i < FAMILY_COUNT ? i : int(0, FAMILY_COUNT - 1);
      const hamlet = chance(0.34) ? HAMLETS[0] : chance(0.28) ? HAMLETS[1] : chance(0.2) ? HAMLETS[2] : HAMLETS[3];
      const center = HAMLET_CENTERS[hamlet] ?? VILLAGE_CENTER;
      const lat = +(center.lat + (rnd() - 0.5) * 0.014).toFixed(6);
      const lng = +(center.lng + (rnd() - 0.5) * 0.014).toFixed(6);
      const rt = pad(int(1, 9), 3);
      const rw = pad(int(1, 6), 3);
      const age = new Date().getFullYear() - birthYear;
      const marital = age < 22 ? (chance(0.94) ? "Belum Kawin" : "Kawin") : age > 65 ? (chance(0.55) ? "Kawin" : chance(0.5) ? "Cerai Mati" : "Cerai Hidup") : chance(0.8) ? "Kawin" : chance(0.6) ? "Belum Kawin" : "Cerai Hidup";
      let occupation: string;
      if (age < 7) occupation = "Belum Bekerja";
      else if (age < 18) occupation = "Pelajar/Mahasiswa";
      else if (age <= 24) occupation = chance(0.55) ? "Pelajar/Mahasiswa" : pick(["Buruh Harian Lepas", "Karyawan Swasta", "Wiraswasta", "Pedagang", "Petani", "Belum Bekerja"]);
      else if (gender === "Perempuan" && age < 55 && chance(0.28)) occupation = "Ibu Rumah Tangga";
      else if (age >= 58 && chance(0.45)) occupation = "Pensiunan";
      else if (age >= 60) occupation = pick(["Petani", "Pensiunan", "Wiraswasta", "Ibu Rumah Tangga", "Pedagang"]);
      else occupation = pick(OCCUPATIONS.slice(0, 14));
      residents.push({
        id: crypto.randomUUID(), nik, name, familyCard: familyCards[familyIndex], gender,
        birthPlace: pick(["Bogor", "Cianjur", "Sukabumi", "Jakarta", "Bandung", "Bekasi", "Depok", "Tangerang"]),
        birthDate: `${pad(day, 2)}-${pad(month, 2)}-${birthYear}`, birthYear,
        religion: chance(0.9) ? "Islam" : pick(RELIGIONS.slice(1)),
        marital, education: age < 7 ? "Belum Sekolah" : age < 13 ? "SD/Sederajat" : age < 16 ? "SMP/Sederajat" : age < 19 ? "SMA/SMK/Sederajat" : pick(["SD/Sederajat", "SMP/Sederajat", "SMA/SMK/Sederajat", "SMA/SMK/Sederajat", "SMA/SMK/Sederajat", "Diploma", "Sarjana", "Sarjana", "Magister"]),
        occupation, blood: pick(BLOOD_TYPES),
        phone: `08${int(11, 99)}${pad(int(10000000, 99999999), 8)}`,
        email: chance(0.18) ? `warga${nik.slice(-6)}@contoh.id` : "",
        address: `Kp. ${hamlet.replace("Dusun ", "")} RT ${rt}/RW ${rw}, Jl. ${pick(STREETS)} No. ${int(1, 120)}`,
        rt, rw, hamlet, postal: "16750", residency: chance(0.93) ? "Tetap" : pick(RESIDENCY_STATUSES.slice(1)),
        lat, lng,
      });
    }
    const residentRows = residents.map((r) => [
      r.id, encryptText(r.nik), blindIndex("nik", r.nik), encryptText(r.name),
      encryptText(r.familyCard), blindIndex("kk", r.familyCard),
      encryptText(r.gender), blindIndex("gender", r.gender),
      encryptText(r.birthPlace), encryptText(r.birthDate), r.birthYear,
      encryptText(r.religion), blindIndex("religion", r.religion),
      encryptText(r.marital), blindIndex("marital", r.marital),
      encryptText(r.education), blindIndex("education", r.education),
      encryptText(r.occupation), blindIndex("occupation", r.occupation),
      encryptText(r.blood), encryptText(r.phone), encryptText(r.email), encryptText(r.address),
      encryptText(r.rt), encryptText(r.rw), encryptText(r.hamlet), blindIndex("hamlet", r.hamlet),
      encryptText(r.postal), encryptText(r.residency), blindIndex("residency", r.residency),
      r.lat, r.lng, searchTokens(r.name, r.nik), userIds.admin, userIds.admin,
    ]);
    await insertBatch(client, "residents", [
      "id", "nik_enc", "nik_bidx", "name_enc", "family_card_enc", "family_card_bidx",
      "gender_enc", "gender_bidx", "birth_place_enc", "birth_date_enc", "birth_year",
      "religion_enc", "religion_bidx", "marital_status_enc", "marital_status_bidx",
      "education_enc", "education_bidx", "occupation_enc", "occupation_bidx",
      "blood_type_enc", "phone_enc", "email_enc", "address_enc", "rt_enc", "rw_enc",
      "hamlet_enc", "hamlet_bidx", "postal_code_enc", "residency_status_enc", "residency_status_bidx",
      "latitude", "longitude", "search_tokens", "created_by", "updated_by",
    ], residentRows, 150);
    console.log(`  ✓ ${RESIDENT_COUNT.toLocaleString("id-ID")} penduduk (${FAMILY_COUNT.toLocaleString("id-ID")} KK)`);

    // --------------------------------------------------------------- letters
    const letterRows: unknown[][] = [];
    let approvedSeq = 0;
    for (let i = 0; i < LETTER_COUNT; i++) {
      const created = daysAgo(180);
      const year = created.getFullYear();
      const ticket = `SRT-${year}-${pad(i + 1, 6)}`;
      const type = pick(LETTER_TYPES).value;
      const applicant = pick(residents);
      const roll = rnd();
      const status = roll < 0.42 ? "disetujui" : roll < 0.63 ? "diajukan" : roll < 0.82 ? "diproses" : "ditolak";
      let decidedAt: Date | null = null;
      let letterNumber: string | null = null;
      let rejection: string | null = null;
      if (status === "disetujui") {
        approvedSeq += 1;
        decidedAt = new Date(created.getTime() + int(1, 4) * 86400000);
        letterNumber = `470/${pad(approvedSeq, 4)}/DSM/${year}`;
      } else if (status === "ditolak") {
        decidedAt = new Date(created.getTime() + int(1, 3) * 86400000);
        rejection = pick(["Berkas persyaratan belum lengkap.", "Data pemohon tidak sesuai dengan dokumen kependudukan.", "Pemohon belum terdaftar sebagai warga desa."]);
      }
      const purpose = pick(LETTER_PURPOSES[type] ?? LETTER_PURPOSES.lainnya);
      const notes = chance(0.35) ? pick(["Mohon diproses secepatnya untuk keperluan mendesak.", "Berkas pendukung sudah diserahkan ke petugas loket.", "Pemohon meminta salinan digital dikirim melalui surel."]) : "";
      const decidedBy = status === "diajukan" || status === "diproses" ? null : pick([userIds.admin, userIds.super_admin]);
      letterRows.push([
        crypto.randomUUID(), ticket, blindIndex("letter_type", type),
        encryptText(applicant.name), encryptText(applicant.nik), blindIndex("letter_nik", applicant.nik),
        encryptText(applicant.address), encryptText(applicant.phone), encryptText(purpose),
        encryptText(notes), status, letterNumber ? encryptText(letterNumber) : null,
        rejection ? encryptText(rejection) : null, searchTokens(applicant.name, applicant.nik, ticket),
        created, decidedAt, decidedBy, userIds.petugas,
        created, decidedAt ?? created,
      ]);
    }
    await insertBatch(client, "letters", [
      "id", "ticket_code", "type_bidx", "applicant_name_enc", "applicant_nik_enc", "applicant_nik_bidx",
      "applicant_address_enc", "applicant_phone_enc", "purpose_enc", "notes_enc", "status",
      "letter_number_enc", "rejection_reason_enc", "search_tokens", "submitted_at", "decided_at",
      "decided_by", "created_by", "created_at", "updated_at",
    ], letterRows, 200);
    await client.query("SELECT setval('letter_number_seq', $1, true)", [approvedSeq + 1]);
    console.log(`  ✓ ${LETTER_COUNT.toLocaleString("id-ID")} surat`);

    // ---------------------------------------------------------- news + media
    const mediaIds: string[] = [];
    const coverFiles = ["cover-1.jpg", "cover-2.jpg", "cover-3.jpg", "cover-4.jpg"];
    for (let i = 0; i < coverFiles.length; i++) {
      const file = path.resolve(process.cwd(), "scripts/seed-assets", coverFiles[i]);
      if (!existsSync(file)) continue;
      const buffer = readFileSync(file);
      const detected = detectImage(buffer);
      const id = crypto.randomUUID();
      const stored = `${id}_${detected.ext}.enc`;
      await putEncryptedObject(stored, encryptBuffer(buffer));
      await client.query(
        `INSERT INTO media_files (id, stored_name, original_name_enc, mime_type, size_bytes, is_public, purpose, uploaded_by)
         VALUES ($1,$2,$3,$4,$5,$6,'news',$7)`,
        [id, stored, encryptText(coverFiles[i]), detected.mime, buffer.length, true, userIds.admin],
      );
      mediaIds.push(id);
    }

    const newsRows: unknown[][] = [];
    for (let i = 0; i < NEWS_SEED.length; i++) {
      const n = NEWS_SEED[i];
      const created = daysAgo(120);
      const published = i % 5 !== 4; // 80% terbit, sisanya draf
      newsRows.push([
        crypto.randomUUID(), encryptText(n.title), encryptText(n.excerpt), encryptText(makeNewsContent(n.title, n.category)),
        blindIndex("news_category", n.category), mediaIds[i] ?? null, published ? "published" : "draft", n.pinned,
        pick([userIds.admin, userIds.super_admin]),
        published ? new Date(created.getTime() + 3600000) : null,
        searchTokens(n.title, n.excerpt), created, created,
      ]);
    }
    await insertBatch(client, "news", [
      "id", "title_enc", "excerpt_enc", "content_enc", "category_bidx", "cover_media_id", "status",
      "is_pinned", "author_id", "published_at", "search_tokens", "created_at", "updated_at",
    ], newsRows, 50);
    console.log(`  ✓ ${NEWS_SEED.length} berita (${mediaIds.length} gambar terenkripsi)`);

    // ---------------------------------------------------------------- assets
    const assetTemplates: Record<string, { names: string[]; units: string[]; qty: [number, number] }> = {
      "Tanah": { names: ["Tanah Kas Desa Blok A", "Tanah Makam Umum", "Lapangan Olahraga Desa", "Tanah Bengkok Dusun"], units: ["Bidang", "Meter Persegi"], qty: [1, 12] },
      "Bangunan": { names: ["Balai Desa", "Posyandu Melati", "Ruang Baca Desa", "Gudang Desa", "Pos Ronda"], units: ["Unit", "Bangunan"], qty: [1, 3] },
      "Kendaraan": { names: ["Ambulans Desa", "Motor Operasional", "Sepeda Petugas", "Mobil Pick-up", "Gerobak Sampah"], units: ["Unit"], qty: [1, 2] },
      "Peralatan Kantor": { names: ["Laptop", "Printer", "Proyektor", "Scanner", "Mesin Fotokopi", "Kursi Kerja"], units: ["Unit", "Buah"], qty: [1, 8] },
      "Peralatan Kesehatan": { names: ["Timbangan Balita", "Tensimeter Digital", "Tempat Tidur Periksa", "Alat Ukur Tinggi Badan"], units: ["Unit", "Buah"], qty: [1, 6] },
      "Peralatan Olahraga": { names: ["Bola Voli", "Net Bulu Tangkis", "Raket", "Gawang Mini Soccer"], units: ["Buah", "Set"], qty: [2, 12] },
      "Furnitur": { names: ["Meja Rapat", "Lemari Arsip", "Kursi Tunggu", "Meja Pelayanan"], units: ["Buah", "Set"], qty: [2, 20] },
      "Elektronik": { names: ["Komputer Desktop", "Sound System", "Televisi Informasi", "Kipas Angin", "AC Ruang Pelayanan"], units: ["Unit", "Buah"], qty: [1, 6] },
      "Jalan & Irigasi": { names: ["Jalan Rabat Beton", "Saluran Irigasi", "Jembatan Desa", "Drainase Lingkungan"], units: ["Meter Persegi", "Kilometer", "Unit"], qty: [1, 5] },
      "Lainnya": { names: ["Tenda Kegiatan", "Kursi Lipat", "Perlengkapan Panggung", "Papan Informasi"], units: ["Set", "Buah", "Unit"], qty: [2, 15] },
    };
    const catCodes: Record<string, string> = { "Tanah": "TNH", "Bangunan": "BNG", "Kendaraan": "KND", "Peralatan Kantor": "PKT", "Peralatan Kesehatan": "PKS", "Peralatan Olahraga": "POR", "Furnitur": "FUR", "Elektronik": "ELK", "Jalan & Irigasi": "JLG", "Lainnya": "LAI" };
    const assetRows: unknown[][] = [];
    const historyRows: unknown[][] = [];
    for (let i = 0; i < ASSET_COUNT; i++) {
      const category = chance(0.8) ? pick(ASSET_CATEGORIES.slice(0, 9)) : "Lainnya";
      const tpl = assetTemplates[category];
      const code = `AST-${catCodes[category]}-${pad(i + 1, 4)}`;
      const name = `${pick(tpl.names)} ${pad(int(1, 30), 2)}`;
      const condRoll = rnd();
      const condition = condRoll < 0.7 ? "baik" : condRoll < 0.92 ? "rusak_ringan" : "rusak_berat";
      const quantity = int(tpl.qty[0], tpl.qty[1]);
      const unit = pick(tpl.units);
      const hamlet = pick(HAMLETS);
      const center = HAMLET_CENTERS[hamlet] ?? VILLAGE_CENTER;
      const lat = +(center.lat + (rnd() - 0.5) * 0.025).toFixed(6);
      const lng = +(center.lng + (rnd() - 0.5) * 0.025).toFixed(6);
      const location = pick([`Balai Desa Sukamaju`, `Kantor Dusun ${hamlet.replace("Dusun ", "")}`, `Lapangan ${hamlet.replace("Dusun ", "")}`, `Posyandu ${hamlet.replace("Dusun ", "")}`, `Gudang Desa`, `RW 0${int(1, 6)} ${hamlet.replace("Dusun ", "")}`]);
      const year = int(2008, 2025);
      const acquisition = `${pad(int(1, 28), 2)}-${pad(int(1, 12), 2)}-${year}`;
      const notes = chance(0.3) ? pick(["Kondisi terawat, pengecekan berkala setiap triwulan.", "Perlu penggantian suku cadang pada pemeriksaan berikutnya.", "Digunakan untuk kegiatan pelayanan masyarakat."]) : "";
      const id = crypto.randomUUID();
      const createdAt = daysAgo(365);
      assetRows.push([
        id, encryptText(code), blindIndex("asset_code", code), encryptText(name),
        blindIndex("asset_category", category), blindIndex("asset_condition", condition), quantity,
        encryptText(unit), encryptText(location), lat, lng, encryptText(acquisition), encryptText(notes),
        searchTokens(name, code), userIds.admin, userIds.admin, createdAt, createdAt,
      ]);
      const actorId = pick([userIds.admin, userIds.petugas, userIds.super_admin]);
      const actorName = actorId === userIds.admin ? "Rina Kartika" : actorId === userIds.petugas ? "Dedi Kurniawan" : "Suryana Wijaya";
      historyRows.push([
        id, encryptText(code), encryptText(name), "create",
        encryptText(JSON.stringify([
          { label: "Nama aset", oldValue: "", newValue: name },
          { label: "Kategori", oldValue: "", newValue: category },
          { label: "Jumlah", oldValue: "", newValue: `${quantity} ${unit}` },
          { label: "Kondisi", oldValue: "", newValue: condition === "baik" ? "Baik" : condition === "rusak_ringan" ? "Rusak Ringan" : "Rusak Berat" },
        ])),
        actorId, encryptText(actorName), createdAt,
      ]);
      if (i % 6 === 0) {
        const newCond = condition === "baik" ? "rusak_ringan" : "baik";
        const when = new Date(createdAt.getTime() + 30 * 86400000);
        historyRows.push([
          id, encryptText(code), encryptText(name), "update",
          encryptText(JSON.stringify([
            { label: "Kondisi", oldValue: condition === "baik" ? "Baik" : condition === "rusak_ringan" ? "Rusak Ringan" : "Rusak Berat", newValue: newCond === "baik" ? "Baik" : "Rusak Ringan" },
            { label: "Catatan", oldValue: notes || "—", newValue: "Pemeriksaan rutin triwulanan selesai dilakukan." },
          ])),
          userIds.petugas, encryptText("Dedi Kurniawan"), when,
        ]);
      }
    }
    await insertBatch(client, "assets", [
      "id", "code_enc", "code_bidx", "name_enc", "category_bidx", "condition_bidx", "quantity",
      "unit_enc", "location_name_enc", "latitude", "longitude", "acquisition_date_enc", "notes_enc",
      "search_tokens", "created_by", "updated_by", "created_at", "updated_at",
    ], assetRows, 200);
    await insertBatch(client, "asset_history", [
      "asset_id", "asset_code_enc", "asset_name_enc", "action", "changes_enc", "actor_id", "actor_name_enc", "created_at",
    ], historyRows, 200);
    console.log(`  ✓ ${ASSET_COUNT.toLocaleString("id-ID")} aset + ${historyRows.length.toLocaleString("id-ID")} riwayat`);

    await client.query("COMMIT");
    for (const name of oldMediaNames) await deleteEncryptedObject(name).catch(() => undefined);
    console.log(`Selesai dalam ${((Date.now() - started) / 1000).toFixed(1)} detik.`);
  } catch (err) {
    await client.query("ROLLBACK").catch(() => undefined);
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch((err) => {
  console.error("Seed gagal:", err);
  process.exit(1);
});
