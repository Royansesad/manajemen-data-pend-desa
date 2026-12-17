# Dokumentasi Database

Skema lengkap ada di `db/schema.sql` dan dijalankan dengan `npm run db:setup`.

## Prinsip penyimpanan

- Data teks pribadi disimpan di kolom `*_enc` dengan format `v1.<iv>.<tag>.<ciphertext>` (AES-256-GCM, IV 12 byte, tag 16 byte, base64url).
- Gambar disimpan terenkripsi di Neon Object Storage, bucket `gambar` (kunci `media/[uuid]_[ekstensi].enc`) dengan format biner `v1 || iv(12) || tag(16) || ciphertext`. Tabel `media_files` hanya menyimpan metadata (nama berkas, tipe, ukuran, status publik).
- Kolom `*_bidx` berisi blind index HMAC-SHA256 untuk filter kesamaan persis tanpa mendekripsi data.
- Kolom `search_tokens text[]` berisi token trigram ter-HMAC untuk pencarian potongan teks minimal 3 karakter, dengan indeks GIN.
- Koordinat, tanggal, status, peran, jumlah, dan tahun lahir disimpan terbuka untuk pengurutan dan agregasi.

## Tabel

| Tabel | Isi | Kolom terenkripsi |
| --- | --- | --- |
| `users` | Akun pengguna | `name_enc`, `email_enc` (+ `email_bidx`, `password_hash` bcrypt) |
| `sessions` | Sesi aktif (hash token SHA-256) | — |
| `login_attempts` | Catatan percobaan login untuk rate limit | — |
| `media_files` | Metadata gambar sampul berita (isi gambar di object storage) | `original_name_enc` |
| `residents` | Data penduduk | `nik_enc`, `name_enc`, `family_card_enc`, `gender_enc`, `birth_place_enc`, `birth_date_enc`, `religion_enc`, `marital_status_enc`, `education_enc`, `occupation_enc`, `blood_type_enc`, `phone_enc`, `email_enc`, `address_enc`, `rt_enc`, `rw_enc`, `hamlet_enc`, `postal_code_enc`, `residency_status_enc` |
| `letters` | Pengajuan surat | `applicant_name_enc`, `applicant_nik_enc`, `applicant_address_enc`, `applicant_phone_enc`, `purpose_enc`, `notes_enc`, `letter_number_enc`, `rejection_reason_enc` |
| `news` | Berita desa | `title_enc`, `excerpt_enc`, `content_enc` |
| `assets` | Aset desa | `code_enc`, `name_enc`, `unit_enc`, `location_name_enc`, `acquisition_date_enc`, `notes_enc` |
| `asset_history` | Riwayat perubahan aset | `asset_code_enc`, `asset_name_enc`, `changes_enc`, `actor_name_enc` |
| `activity_logs` | Jejak audit aktivitas pengguna | `actor_name_enc`, `detail_enc` |

Sequence `letter_number_seq` menghasilkan nomor surat berurutan.

## Indeks penting

- Unik: `users.email_bidx`, `residents.nik_bidx`, `assets.code_bidx`, `letters.ticket_code`, `sessions.token_hash`.
- Filter: `gender_bidx`, `occupation_bidx`, `hamlet_bidx`, `family_card_bidx`, `birth_year`, `status`, `category_bidx`, `condition_bidx`.
- Pencarian: GIN pada `search_tokens` di `residents`, `letters`, `news`, `assets`.
- Urutan: `created_at DESC, id DESC` di tabel utama.

## Data dummy (hasil `npm run db:seed`)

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
