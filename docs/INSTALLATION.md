# Dokumentasi Instalasi

## 1. Kebutuhan sistem

- Node.js 20.12+ dan npm
- Database Neon PostgreSQL (tanpa server, endpoint pooler) atau PostgreSQL 14+
- Sistem operasi apa pun yang dapat menjalankan Node.js

## 2. Ambil kode dan pasang dependensi

```bash
npm install
```

## 3. Siapkan database

1. Buat proyek di Neon dan salin connection string endpoint **pooler** dengan `sslmode=verify-full` (`sslmode=require` tetap didukung dan diperlakukan sama).
2. Salin template environment:

```bash
cp .env.example .env.local
```

3. Isi `.env.local`:

| Variabel | Wajib | Keterangan |
| --- | --- | --- |
| `DATABASE_URL` | Ya | Connection string PostgreSQL/Neon |
| `APP_ENCRYPTION_KEY` | Ya | 64 karakter hex (32 byte). Buat dengan `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` |
| `SESSION_COOKIE_NAME` | Tidak | Default `desa_session` |
| `NEXT_PUBLIC_APP_NAME` | Tidak | Nama tampilan aplikasi |
| `NEXT_PUBLIC_DEMO_MODE` | Tidak | `true` menampilkan tombol akun demo di halaman masuk. Pakai `false` untuk produksi. |

Kunci `APP_ENCRYPTION_KEY` tidak boleh berubah setelah data disimpan. Simpan cadangan kunci di tempat aman. Tanpa kunci, data terenkripsi tidak dapat dipulihkan.

## 4. Buat tabel

```bash
npm run db:setup
```

Perintah ini menjalankan `db/schema.sql`: membuat tabel, sequence nomor surat dan kode aset, serta indeks. Aman dijalankan ulang (`IF NOT EXISTS`). Jalankan ulang perintah ini pada database yang sudah ada agar sequence kode aset tersedia.

Struktur tabel juga dapat dibuat manual dari `db/schema.sql` lewat SQL editor Neon.

## 5. Isi data dummy

```bash
npm run db:seed
```

Seed mengosongkan semua tabel lalu mengisi:

- 3 akun pengguna (super admin, admin, petugas)
- 25.000 penduduk dummy dan 6.500 KK
- 3.000 surat (berbagai status)
- 24 berita (draf dan terbit)
- 4 gambar sampul berita terenkripsi
- 1.800 aset dan 2.100 riwayat perubahan

Proses seed memerlukan waktu sekitar 2–3 menit karena setiap baris dienkripsi sebelum disimpan. Semua data penduduk adalah data karangan.

## 6. Jalankan aplikasi

Mode pengembangan:

```bash
npm run dev -- --hostname 127.0.0.1 --port 3000
```

Mode produksi:

```bash
npm run build
npm run start
```

Buka `http://127.0.0.1:3000`.

## 7. Pemeriksaan dan benchmark

```bash
npm run lint
npm run typecheck
npm run db:benchmark
```

Contoh hasil `db:benchmark` pada mesin pengembangan (termasuk latensi jaringan ke Neon dari Indonesia):

| Operasi | Waktu |
| --- | --- |
| Penduduk: daftar halaman 1 (dari 25.000) | ~100 ms |
| Penduduk: cari "Ahmad" | ~100 ms |
| Penduduk: filter gender + dusun + usia | ~140 ms |
| Penduduk: halaman 500 | ~120 ms |
| Penduduk: ringkasan statistik | ~50 ms |
| Penduduk: analisis kelompok | ~3,3 detik |
| Penduduk: titik peta 25.000 | ~1,5–4,3 detik |
| Surat: daftar / filter status | ~65–80 ms |
| Berita publik: daftar | ~70 ms |
| Aset: daftar / cari | ~65 ms |
| Aset: titik peta 1.800 | ~0,6–1,4 detik |
| Dashboard: agregasi lengkap | ~0,4–0,7 detik |

Waktu dapat berubah sesuai lokasi mesin dan kondisi jaringan.

## 8. Catatan produksi

- Jalankan di belakang HTTPS agar cookie sesi bertanda `Secure` terkirim.
- Setel `NEXT_PUBLIC_DEMO_MODE=false`.
- Ganti kata sandi ketiga akun demo atau hapus akun yang tidak dipakai.
- Jangan pernah meng-commit `.env.local`.
- Cadangkan `APP_ENCRYPTION_KEY` dan database secara terpisah.
