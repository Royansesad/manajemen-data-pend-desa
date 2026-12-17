# Dokumentasi Keamanan

## Enkripsi data

- **Algoritma**: AES-256-GCM untuk semua teks pribadi dan berkas gambar.
- **Transport database**: bila `DATABASE_URL` meminta SSL (`sslmode=require`/`verify-*`), sertifikat server diverifikasi (`rejectUnauthorized: true`).
- **Kunci**: `APP_ENCRYPTION_KEY` 64 karakter hex. Kunci turunan per tujuan dibuat dengan HKDF-SHA256 dan disimpan di cache proses agar dekripsi tetap cepat.
- **Format teks**: `v1.<iv>.<tag>.<ciphertext>` (IV 12 byte acak per enkripsi, tag autentikasi 16 byte, base64url).
- **Format biner**: `v1 || iv(12) || tag(16) || ciphertext`.
- **Pencarian tanpa dekripsi**: blind index HMAC-SHA256 (`*_bidx`) untuk filter kesamaan, dan token trigram ter-HMAC (`search_tokens`) untuk pencarian potongan teks.
- **Dekripsi saat dibaca**: data didekripsi di server sebelum dikirim ke klien. Data pribadi tidak pernah dikirim ke klien dalam bentuk terenkripsi mentah.

## Kata sandi dan sesi

- Kata sandi di-hash dengan bcrypt (cost 11).
- Setiap pengguna dapat mengganti kata sandinya sendiri lewat menu **Ganti kata sandi** (`/dashboard/akun`) setelah memverifikasi kata sandi saat ini. Sesi di perangkat lain langsung diakhiri.
- Sesi memakai token acak 256-bit. Database hanya menyimpan hash SHA-256 token di `sessions`.
- Cookie `desa_session`: `httpOnly`, `sameSite=lax`, `secure` di produksi, berlaku 8 jam.
- Logout mencabut sesi di database (`revoked_at`).
- Perubahan peran, penonaktifan akun, dan reset kata sandi langsung berlaku karena izin diperiksa ulang di server.

## Perlindungan login

- Maksimal 5 percobaan gagal per kombinasi email dan alamat IP dalam 15 menit.
- Maksimal 25 percobaan gagal per alamat IP dalam 15 menit untuk menahan percobaan dari banyak email sekaligus.
- Pesan galat seragam untuk mencegah penebakan email terdaftar.
- Alamat IP disimpan sebagai hash, bukan teks asli.

## Otorisasi

- Izin diperiksa di server pada halaman (`requirePermission`) dan aksi (`requireActionPermission`).
- Peran: `super_admin`, `admin`, `petugas`, dengan pembagian izin di `lib/constants.ts`.
- Pengguna hanya dapat melihat/mengakses data sesuai izinnya. Menu yang tidak diizinkan tidak ditampilkan.
- Aksi yang sudah diputuskan (surat) tidak dapat diubah lagi. Keputusan surat dikunci per baris (`SELECT ... FOR UPDATE`) agar dua keputusan bersamaan tidak menimpa nomor surat.
- Perubahan dan penghapusan akun memakai kunci transaksi bersama sehingga Super Admin aktif terakhir tidak dapat dihapus/diturunkan oleh dua permintaan bersamaan.
- Gambar non-publik hanya dapat diakses pengguna yang login dan memiliki izin `news.view`.

## Header keamanan (`next.config.ts`)

- Content-Security-Policy ketat (tanpa `unsafe-eval` di produksi, `frame-ancestors 'none'`).
- `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`.
- `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` membatasi kamera, mikrofon, lokasi, pembayaran.
- `Strict-Transport-Security`, `Cross-Origin-Opener-Policy: same-origin`.
- `poweredByHeader: false`.

## Unggah berkas

- Hanya JPG, PNG, atau WebP; maksimal 5 MB; ukuran formulir aksi dibatasi 6 MB.
- Jenis berkas diperiksa dari isi berkas, bukan hanya ekstensi.
- Berkas dienkripsi di aplikasi lalu disimpan di Neon Object Storage, bucket `gambar` (kunci `media/...`). Database hanya menyimpan metadata.
- Berkas disajikan lewat rute yang mengambil objek dan mendekripsi di server.

## Jejak audit

- `activity_logs` mencatat login, logout, dan tindakan penting (aktor, aksi, entitas, waktu, hash IP).
- `asset_history` mencatat setiap perubahan aset beserta ringkasan perubahan.

## Daftar periksa produksi

- [ ] `NEXT_PUBLIC_DEMO_MODE=false`
- [ ] `APP_ENCRYPTION_KEY` disimpan aman dan dicadangkan
- [ ] HTTPS aktif di depan aplikasi
- [ ] Kata sandi akun demo diganti atau akun dihapus
- [ ] `.env.local` tidak masuk repositori
- [ ] Neon Object Storage diatur (`AWS_ENDPOINT_URL_S3`, `AWS_REGION`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `NEON_STORAGE_BUCKET=gambar`) dan bucket bersifat privat
- [ ] Backup database, bucket, dan kunci dilakukan terpisah
