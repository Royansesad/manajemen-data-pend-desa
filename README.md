# Sistem Informasi Desa Sukamaju

Aplikasi manajemen data desa/kelurahan berbasis Next.js 16 (App Router, React 19, TypeScript, Tailwind CSS v4) dengan database Neon PostgreSQL. Semua data pribadi dan gambar disimpan terenkripsi dan didekripsi di server saat dibaca.

## Fitur utama

- **Dashboard** statistik penduduk, surat, berita, dan aset.
- **Data penduduk** 25.000 dummy: daftar, pencarian, filter, tambah/ubah/hapus, detail, analisis kelompok, dan peta sebaran 25.000 titik.
- **Surat** pengajuan, proses, persetujuan/penolakan, nomor surat otomatis, dan unduh PDF.
- **Berita** admin dan portal publik `/berita` dengan gambar sampul terenkripsi.
- **Aset desa** dengan peta lokasi, riwayat perubahan, dan pencarian.
- **Pengguna & hak akses**: `super_admin`, `admin`, `petugas`.
- **Keamanan**: AES-256-GCM, blind index HMAC-SHA256, bcrypt, sesi database, rate limit login, CSP, dan header keamanan.

## Prasyarat

- Node.js 20.12 atau lebih baru
- Database Neon PostgreSQL (atau PostgreSQL biasa)

## Menjalankan cepat

```bash
npm install
cp .env.example .env.local   # lalu isi DATABASE_URL dan APP_ENCRYPTION_KEY
npm run db:setup             # buat tabel dan indeks
npm run db:seed              # isi data dummy (25.000 penduduk, dll.)
npm run dev -- --hostname 127.0.0.1 --port 3000
```

Buka `http://127.0.0.1:3000`.

## Akun demo

| Peran | Email | Kata sandi |
| --- | --- | --- |
| Super Admin | `superadmin@desa.id` | `SuperAdmin#2026` |
| Admin | `admin@desa.id` | `AdminDesa#2026` |
| Petugas | `petugas@desa.id` | `PetugasDesa#2026` |

Akun ini dibuat oleh `npm run db:seed` untuk data dummy. Ganti kata sandi sebelum dipakai di produksi.

## Perintah

| Perintah | Fungsi |
| --- | --- |
| `npm run dev` | Server pengembangan |
| `npm run build` | Build produksi |
| `npm run start` | Server produksi |
| `npm run lint` | Pemeriksaan ESLint |
| `npm run typecheck` | Pemeriksaan TypeScript |
| `npm run db:setup` | Jalankan `db/schema.sql` |
| `npm run db:seed` | Isi ulang data dummy (mengosongkan semua tabel) |
| `npm run db:benchmark` | Uji kecepatan baca data terenkripsi |

## Dokumentasi

- [docs/INSTALLATION.md](docs/INSTALLATION.md) — instalasi dan konfigurasi
- [docs/FEATURES.md](docs/FEATURES.md) — penjelasan fitur dan peran
- [docs/DATABASE.md](docs/DATABASE.md) — struktur tabel dan data dummy
- [docs/SECURITY.md](docs/SECURITY.md) — enkripsi, sesi, dan hak akses
- [docs/PRESENTATION.md](docs/PRESENTATION.md) — materi presentasi dan tanya jawab
- [docs/DEMO_VIDEO.md](docs/DEMO_VIDEO.md) — skrip video demonstrasi
