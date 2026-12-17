# Materi Presentasi — Sistem Informasi Desa Sukamaju

Dokumen ini berisi isi slide (bisa disalin ke PowerPoint/Google Slides) dan daftar tanya jawab yang mungkin muncul.

## Slide 1 — Judul

**Sistem Informasi Desa Sukamaju**
Manajemen data penduduk, surat, berita, dan aset desa dengan data terenkripsi.

## Slide 2 — Masalah

- Data kependudukan tersebar di berkas manual dan mudah hilang.
- NIK, alamat, dan dokumen pribadi warga tersimpan tanpa perlindungan.
- Pelayanan surat lambat dan sulit dilacak statusnya.
- Informasi desa tidak tersampaikan ke warga.
- Aset desa tidak tercatat lokasi dan riwayatnya.

## Slide 3 — Solusi

Satu aplikasi web untuk:
- Pendataan warga dan peta sebaran.
- Pelayanan surat dengan PDF resmi.
- Portal berita desa.
- Pendataan aset dengan peta dan riwayat.
- Hak akses berjenjang.

Semua data pribadi dan gambar **terenkripsi AES-256-GCM**. Data pribadi di database, gambar di object storage.

## Slide 4 — Arsitektur

- **Frontend & server**: Next.js 16 App Router, React 19, TypeScript, Tailwind CSS v4.
- **Database**: Neon PostgreSQL serverless.
- **Peta**: Leaflet + OpenStreetMap, data lewat API terautentikasi.
- **PDF**: dibuat langsung di server dari data terdekripsi.
- **Penyimpanan gambar**: Neon Object Storage bucket `gambar` (ciphertext terenkripsi), metadata di tabel `media_files`, bukan folder publik.

## Slide 5 — Keamanan Data

- Enkripsi AES-256-GCM untuk semua kolom pribadi dan gambar.
- Blind index HMAC-SHA256 dan token trigram ter-HMAC agar pencarian tetap cepat tanpa dekripsi penuh.
- Kata sandi bcrypt, sesi acak 256-bit yang hanya disimpan hash-nya.
- Rate limit login 5 percobaan per 15 menit.
- Izin diperiksa di server untuk setiap halaman dan aksi.
- CSP, HSTS, X-Frame-Options, dan header keamanan lain.

## Slide 6 — Demo Fitur

1. Masuk sebagai Petugas: tambah pengajuan surat dan simpan draf berita.
2. Masuk sebagai Admin: setujui surat lalu unduh PDF; publikasikan berita.
3. Masuk sebagai Super Admin: tambah pengguna dan lihat data penduduk.
4. Tampilkan peta 25.000 penduduk dan pencarian data.
5. Tampilkan portal publik `/berita`.

## Slide 7 — Data dan Skala

Data dummy yang diuji:
- 25.000 penduduk, 6.500 KK
- 3.000 surat
- 24 berita dan 4 gambar terenkripsi
- 1.800 aset dan 2.100 riwayat

Hasil benchmark (termasuk latensi jaringan dari Indonesia ke Neon):
- Daftar penduduk: ~100 ms
- Pencarian nama: ~100 ms
- Filter gabungan: ~140 ms
- Peta 25.000 titik: ~1,5–4,3 detik
- Dashboard lengkap: ~0,4–0,7 detik
- PDF surat dan gambar: < 1 detik

## Slide 8 — Peran dan Hak Akses

- **Super Admin**: semua fitur, termasuk pengguna.
- **Admin**: semua data, menyetujui surat, mempublikasikan berita, melihat pengguna.
- **Petugas**: pendataan penduduk, pengajuan surat, draf berita, aset.

## Slide 9 — Penutup

- Aplikasi berjalan, terbangun, dan lolos `lint`, `typecheck`, serta `build`.
- Dokumentasi tersedia di folder `docs/`.
- Data dummy siap diuji; tidak ada data pribadi warga sungguhan.

## Tanya Jawab

**Apakah data benar-benar terenkripsi?**
Ya. NIK, nama, alamat, isi surat, berita, aset, gambar, dan log audit dienkripsi sebelum disimpan. Database hanya menyimpan bentuk terenkripsi dan indeks pencarian berupa hash.

**Kenapa ada kolom blind index?**
Agar pencarian dan filter bisa dilakukan di SQL tanpa mendekripsi semua baris. Blind index hanya cocok untuk nilai yang sama persis, sedangkan pencarian potongan teks memakai token trigram ter-HMAC.

**Bagaimana jika kunci enkripsi hilang?**
Data tidak dapat dipulihkan. Karena itu kunci harus dicadangkan terpisah dari backup database.

**Apakah aplikasi tetap lancar dengan puluhan ribu data?**
Ya. Benchmark pada 25.000 penduduk menunjukkan daftar, cari, dan filter di bawah 200 ms. Peta 25.000 titik memakai payload ringan dan pengelompokan marker; detail warga dimuat saat titik diklik.

**Bagaimana gambar disimpan?**
Gambar dienkripsi lalu disimpan di Neon Object Storage bucket `gambar` dengan nama `media/[uuid]_png.enc`. Tabel `media_files` hanya menyimpan metadata. Rute `/api/media/[id]` mengambil objek dan mendekripsi gambar saat ditampilkan.

**Apakah petugas bisa mempublikasikan berita?**
Tidak. Petugas hanya dapat membuat dan mengubah draf. Publikasi dan penghapusan berita hanya untuk admin dan super admin.

**Apakah surat yang sudah disetujui bisa diubah?**
Tidak. Sistem menolak perubahan pada surat yang sudah disetujui atau ditolak.

**Bagaimana PDF surat dibuat?**
PDF dibuat di server dengan `pdf-lib` dari data surat yang sudah didekripsi, memuat kop surat desa, nomor surat, data pemohon, keperluan, dan tanda tangan kepala desa.

**Apakah data penduduk memakai data asli?**
Tidak. Semua data adalah data karangan yang dibuat oleh skrip seed.

**Apa yang perlu disiapkan untuk produksi?**
Database Neon dengan `DATABASE_URL` dan `APP_ENCRYPTION_KEY`, Neon Object Storage (`AWS_ENDPOINT_URL_S3`, `AWS_REGION`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, bucket `gambar`), HTTPS, `NEXT_PUBLIC_DEMO_MODE=false`, penggantian kata sandi akun demo, serta backup database, bucket, dan kunci.
