# Dokumentasi Database

Database adalah **PostgreSQL (Neon)** yang diakses dari aplikasi dengan driver `pg` (raw `Pool`, tanpa ORM/migration framework, lihat `lib/db.ts`). Skema lengkap ada di `db/schema.sql` dan dijalankan dengan `npm run db:setup`.

Skema terdiri dari **10 tabel** dan **2 sequence** di skema `public`. Tidak ada `CREATE EXTENSION` — `gen_random_uuid()` adalah fungsi bawaan PostgreSQL modern.

## Prinsip penyimpanan

- Data teks pribadi disimpan di kolom `*_enc` dengan format `v1.<iv>.<tag>.<ciphertext>` (AES-256-GCM, IV 12 byte, tag 16 byte, base64url).
- Gambar disimpan terenkripsi di Neon Object Storage, bucket `gambar` (kunci `media/[uuid]_[ekstensi].enc`) dengan format biner `v1 || iv(12) || tag(16) || ciphertext`. Tabel `media_files` hanya menyimpan metadata (nama berkas, tipe, ukuran, status publik); bytes gambar **tidak** ada di PostgreSQL.
- Kolom `*_bidx` berisi blind index HMAC-SHA256 dari nilai yang dinormalisasi (dan namespace per field) untuk filter kesamaan persis tanpa mendekripsi data. Kolom yang merupakan identitas dibuat `UNIQUE` (email pengguna, NIK, kode aset, token sesi).
- Kolom `search_tokens text[]` berisi token trigram ter-HMAC untuk pencarian potongan teks minimal 3 karakter (semua kata dalam query wajib cocok), dengan indeks GIN.
- Koordinat, tahun lahir, quantity, status, peran, dan timestamp disimpan terbuka untuk pengurutan dan agregasi (`birth_year` smallint terpisah dari `birth_date_enc` yang terenkripsi; `latitude`/`longitude` double precision).
- Primary key umumnya `uuid DEFAULT gen_random_uuid()`, kecuali `login_attempts`, `asset_history`, dan `activity_logs` yang memakai `bigserial`.
- Kolom waktu `timestamptz` dengan `DEFAULT now()`. Skema **tidak** memasang trigger — `updated_at` diperbarui secara eksplisit oleh kode aplikasi.
- Nilai kategori/jenis/kondisi (mis. jenis surat, kategori berita, kondisi aset) tidak disimpan sebagai teks biasa, melainkan hanya sebagai `*_bidx`. Daftar nilai aslinya ada di `lib/constants.ts` (`LETTER_TYPES`, `NEWS_CATEGORIES`, `ASSET_CATEGORIES`, `ASSET_CONDITIONS`, dsb).

## Tabel

| Tabel | PK | Isi | Kolom terenkripsi |
| --- | --- | --- | --- |
| `users` | `uuid` | Akun pengguna | `name_enc`, `email_enc` (+ `email_bidx`, `password_hash` bcrypt) |
| `sessions` | `uuid` | Sesi aktif (hash token SHA-256) | — |
| `login_attempts` | `bigserial` | Catatan percobaan login untuk rate limit | — |
| `media_files` | `uuid` | Metadata gambar sampul berita (isi gambar di object storage) | `original_name_enc` |
| `residents` | `uuid` | Data penduduk | `nik_enc`, `name_enc`, `family_card_enc`, `gender_enc`, `birth_place_enc`, `birth_date_enc`, `religion_enc`, `marital_status_enc`, `education_enc`, `occupation_enc`, `blood_type_enc`, `phone_enc`, `email_enc`, `address_enc`, `rt_enc`, `rw_enc`, `hamlet_enc`, `postal_code_enc`, `residency_status_enc` |
| `letters` | `uuid` | Pengajuan surat | `applicant_name_enc`, `applicant_nik_enc`, `applicant_address_enc`, `applicant_phone_enc`, `purpose_enc`, `notes_enc`, `letter_number_enc`, `rejection_reason_enc` |
| `news` | `uuid` | Berita desa | `title_enc`, `excerpt_enc`, `content_enc` |
| `assets` | `uuid` | Aset desa | `code_enc`, `name_enc`, `unit_enc`, `location_name_enc`, `acquisition_date_enc`, `notes_enc` |
| `asset_history` | `bigserial` | Riwayat perubahan aset | `asset_code_enc`, `asset_name_enc`, `changes_enc`, `actor_name_enc` |
| `activity_logs` | `bigserial` | Jejak audit aktivitas pengguna | `actor_name_enc`, `detail_enc` |

## Struktur per tabel

Kolom yang tidak disebutkan di bawah adalah `created_at`/`updated_at` (`timestamptz DEFAULT now()`) bila ada. `→ users` berarti foreign key ke `users(id)`.

### `users`
`id`, `name_enc`, `email_enc`, `email_bidx` **UNIQUE**, `password_hash` (bcrypt), `role` CHECK (`super_admin`/`admin`/`petugas`), `is_active` (default `true`), `last_login_at` (nullable).

### `sessions`
`id`, `user_id` → users **ON DELETE CASCADE**, `token_hash` (hash SHA-256 token) **UNIQUE**, `expires_at`, `ip_hash` (nullable), `revoked_at` (nullable). Sesi kedaluwarsa/revoked dibersihkan oleh aplikasi.

### `login_attempts`
`id` bigserial, `identifier` (email/IP yang dicoba), `success` (default `false`).

### `media_files`
`id`, `stored_name`, `original_name_enc` (nullable), `mime_type`, `size_bytes`, `is_public` (default `false`), `purpose` (default `'news'`), `uploaded_by` → users (`SET NULL`).

### `residents`
Ter-enkripsi: `nik_enc` (+ `nik_bidx` **UNIQUE**), `name_enc`, `family_card_enc` (+ `family_card_bidx`), `gender_enc` (+ `_bidx`), `birth_place_enc`, `birth_date_enc`, `religion_enc` (+ `_bidx`), `marital_status_enc` (+ `_bidx`), `education_enc` (+ `_bidx`), `occupation_enc` (+ `_bidx`), `blood_type_enc`, `phone_enc`, `email_enc`, `address_enc`, `rt_enc`, `rw_enc`, `hamlet_enc` (+ `_bidx`), `postal_code_enc`, `residency_status_enc` (+ `_bidx`).
Terbuka: `birth_year` (smallint, CHECK 1900–2100), `latitude`/`longitude` (CHECK −90…90 / −180…180), `search_tokens text[]`, `created_by`/`updated_by` → users (`SET NULL`).
Catatan: `family_card_bidx` **tidak** unik — satu KK berisi banyak penduduk; tidak ada tabel KK terpisah, pengelompokan dilakukan lewat kolom ini.

### `letters`
`id`, `ticket_code` **UNIQUE** (kode pelacakan untuk warga), `type_bidx`, `applicant_name_enc`, `applicant_nik_enc` (+ `applicant_nik_bidx`), `applicant_address_enc`, `applicant_phone_enc`, `purpose_enc`, `notes_enc`, `status` CHECK (`diajukan`/`diproses`/`disetujui`/`ditolak`, default `diajukan`), `letter_number_enc` + `rejection_reason_enc` (nullable, diisi saat keputusan), `search_tokens`, `submitted_at`, `decided_at` (nullable), `decided_by` + `created_by` → users (`SET NULL`).

### `news`
`id`, `title_enc`, `excerpt_enc`, `content_enc`, `category_bidx`, `cover_media_id` → `media_files` (`SET NULL`, nullable), `status` CHECK (`draft`/`published`, default `draft`), `is_pinned` (default `false`), `author_id` → users (`SET NULL`), `published_at` (nullable), `search_tokens`.

### `assets`
`id`, `code_enc` (+ `code_bidx` **UNIQUE**), `name_enc`, `category_bidx`, `condition_bidx`, `quantity` (integer, CHECK > 0), `unit_enc`, `location_name_enc`, `latitude`/`longitude` (CHECK sama seperti residents), `acquisition_date_enc`, `notes_enc`, `search_tokens`, `created_by`/`updated_by` → users (`SET NULL`).

### `asset_history`
`id` bigserial, `asset_id` → `assets` (**SET NULL**), snapshot `asset_code_enc` + `asset_name_enc`, `action` CHECK (`create`/`update`/`delete`), `changes_enc`, `actor_id` → users (`SET NULL`), `actor_name_enc` (snapshot). Karena `SET NULL` + snapshot terenkripsi, riwayat tetap terbaca setelah aset atau akun aktor dihapus.

### `activity_logs`
`id` bigserial, `user_id` → users (`SET NULL`), `actor_name_enc` (snapshot), `action`, `entity`, `entity_id` (teks generik — **bukan FK**, merujuk entitas apa pun dalam bentuk teks), `detail_enc` (nullable), `ip_hash` (nullable).

## Relasi antar-tabel

- `users` adalah hub utama. Semua FK dari tabel lain ke `users` memakai `ON DELETE SET NULL` (data bisnis tetap ada setelah akun dihapus), **kecuali** `sessions.user_id` yang memakai `ON DELETE CASCADE`.
- `media_files` 1—N `news` lewat `news.cover_media_id` (`SET NULL`).
- `assets` 1—N `asset_history` lewat `asset_history.asset_id` (`SET NULL`).
- Relasi logis **tanpa FK**: `letters.applicant_nik_bidx` ↔ `residents.nik_bidx` (pemohon adalah penduduk), dan pengelompokan KK lewat `residents.family_card_bidx`.

## Sequence

| Sequence | Kegunaan |
| --- | --- |
| `letter_number_seq` | Nomor surat berurutan (`nextval` saat surat disetujui, `lib/actions/letters.ts`) |
| `asset_code_seq` | Urutan kode aset otomatis (`nextval` saat aset dibuat, `lib/actions/assets.ts`); pada `db/schema.sql` nilainya diselaraskan dengan jumlah aset |

## Indeks penting

- Unik: `users.email_bidx`, `residents.nik_bidx`, `assets.code_bidx`, `letters.ticket_code`, `sessions.token_hash`.
- Filter/lookup: `sessions(user_id)`, `sessions(expires_at)`, `login_attempts(identifier, created_at DESC)`, `media_files(purpose, created_at DESC)`, `residents(family_card_bidx, gender_bidx, occupation_bidx, hamlet_bidx, religion_bidx, education_bidx, birth_year)`, `letters(status, created_at DESC)`, `letters(type_bidx)`, `letters(applicant_nik_bidx)`, `news(status, published_at DESC, created_at DESC)`, `news(category_bidx)`, `assets(category_bidx)`, `assets(condition_bidx)`, `asset_history(asset_id, created_at DESC)`.
- Pencarian: GIN pada `search_tokens` di `residents`, `letters`, `news`, `assets`.
- Urutan: `(created_at DESC, id DESC)` di `residents`, `letters`, `assets`; `(created_at DESC)` di `asset_history` dan `activity_logs`.

## Ekspor ke SQLite

Seluruh isi database dapat diekspor ke satu berkas SQLite untuk diunduh/diperiksa offline:

```bash
npm run db:export-sqlite            # -> exports/desa-sukamaju-neon.sqlite
node scripts/export-sqlite.mjs exports/backup.sqlite   # path output bebas
```

Script (`scripts/export-sqlite.mjs`, memakai `pg` + `node:sqlite` bawaan Node) melakukan introspeksi skema sumber, lalu:

- **Pemetaan tipe**: `uuid`/`text`/`timestamptz` → `TEXT` (timestamp sebagai teks ISO-8601), `boolean` → `INTEGER` (1/0), `smallint`/`integer`/`bigint` → `INTEGER`, `double precision` → `REAL`, array `text[]` (`search_tokens`) → `TEXT` berisi JSON array.
- Primary key, `UNIQUE`, `NOT NULL`, dan foreign key (termasuk aturan `ON DELETE`) dipertahankan.
- **Tidak ikut terekspor**: indeks sekunder (termasuk GIN — tidak ada padanan di SQLite) dan constraint `CHECK`. Nilai sequence disimpan di tabel `_sequences`; metadata ekspor dan jumlah baris per tabel ada di `_export_meta`.
- Baris diambil per batch sebagai payload JSON agregasi server-side dengan koneksi paralel + retry, agar ekspor tetap berjalan baik di jalur jaringan yang lambat per koneksi. Setelah selesai script menjalankan `PRAGMA integrity_check` dan `foreign_key_check`.
- Isi gambar di Neon Object Storage **tidak** ikut (sama seperti di PostgreSQL, hanya metadata `media_files` yang ada), dan semua kolom `*_enc` tetap dalam bentuk ciphertext seperti di sumber.

> **Peringatan:** berkas hasil ekspor memuat `password_hash`, `token_hash`, dan ciphertext data pribadi. Perlakukan sebagai data sensitif — jangan di-commit atau dibagikan. Direktori `exports/` sudah masuk `.gitignore`.

## Data dummy (hasil `npm run db:seed`)

Jumlah berikut adalah hasil seed, bukan jaminan isi database aktif (data produksi/uji manual dapat berbeda):

| Data | Jumlah |
| --- | --- |
| Pengguna | 3 |
| Penduduk | 25.000 |
| Kartu Keluarga unik | 6.500 |
| Surat | 3.000 (diajukan, diproses, disetujui, ditolak) |
| Berita | 24 (draf dan terbit) |
| Media gambar sampul | 4 |
| Aset | 1.800 |
| Riwayat aset | 2.100 |

Seluruh nama, NIK, alamat, dan nomor telepon penduduk adalah data karangan. Seed menjalankan `TRUNCATE` pada semua tabel sehingga data lama akan hilang.
