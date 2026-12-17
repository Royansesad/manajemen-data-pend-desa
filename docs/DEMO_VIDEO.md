# Skrip Video Demonstrasi

Video demonstrasi belum direkam. Gunakan skrip ini untuk merekam layar dengan OBS Studio, ScreenToGif, atau perekam layar bawaan Windows (Win + Alt + R). Target durasi 5–7 menit.

## Persiapan sebelum merekam

1. Jalankan `npm run dev -- --hostname 127.0.0.1 --port 3000`.
2. Pastikan `.env.local` berisi `NEXT_PUBLIC_DEMO_MODE=true` agar tombol akun demo tampil.
3. Buka browser dalam mode layar penuh pada `http://127.0.0.1:3000/login`.
4. Tutup tab dan notifikasi lain.

## Segmen 1 — Pembukaan (~30 detik)

- Tampilkan halaman masuk.
- Narasi: "Sistem Informasi Desa Sukamaju adalah aplikasi manajemen data desa dengan enkripsi penuh untuk data pribadi warga dan gambar."

## Segmen 2 — Login dan Dashboard (~45 detik)

- Klik akun demo **Super Admin**, lalu tombol masuk.
- Tampilkan dashboard: kartu statistik 25.000 penduduk, grafik kelompok umur, surat per status, aktivitas terbaru.
- Sorot menu samping dan indikator peran.

## Segmen 3 — Data Penduduk (~60 detik)

- Buka **Data Penduduk**.
- Tampilkan total 25.000 data dan paginasi.
- Cari `Ahmad`, pilih filter gender dan usia anak, tunjukkan hasil terfilter.
- Buka detail salah satu penduduk: tunjukkan NIK termask dan data lengkap.
- Buka **Analisis Kelompok**: tunjukkan rekap pendidikan, dusun, pekerjaan.

## Segmen 4 — Peta Penduduk (~45 detik)

- Buka **Peta Penduduk**. Tunggu hingga muncul "25.000 penduduk ditampilkan" dan cluster.
- Klik salah satu cluster atau titik, tunjukkan popup detail yang dimuat.
- Ubah filter gender/dusun, klik **Terapkan Filter**.

## Segmen 5 — Surat dan PDF (~75 detik)

- Buka **Surat → Ajukan Surat**, isi data pemohon, pilih jenis surat, tulis keperluan, kirim.
- Tunjukkan halaman detail dengan status Diajukan dan kode tiket.
- Keluar, lalu masuk sebagai **Admin** (`admin@desa.id`).
- Buka surat tadi, klik **Setujui**, tunjukkan nomor surat otomatis.
- Klik **Unduh PDF**, tunjukkan PDF berisi kop surat dan data pemohon.

## Segmen 6 — Berita dan Gambar (~60 detik)

- Masuk sebagai **Petugas**: buat berita dengan gambar sampul (JPG/PNG), simpan sebagai draf. Tunjukkan pesan bahwa petugas hanya bisa menyimpan draf.
- Masuk sebagai **Admin**: buka berita draf, ubah status menjadi **Publikasikan**, simpan.
- Buka `/berita` di tab baru, tunjukkan berita tampil dengan gambar sampul.
- Buka detail berita untuk menunjukkan halaman publik.

## Segmen 7 — Aset (~45 detik)

- Buka **Aset → Tambah Aset**, isi identitas, pilih lokasi dengan klik peta, simpan.
- Tunjukkan halaman detail dan riwayat perubahan.
- Buka **Peta Aset**, tunjukkan titik aset baru.

## Segmen 8 — Pengguna dan Hak Akses (~45 detik)

- Masuk sebagai **Super Admin**, buka **Pengguna**, tambah pengguna baru dengan peran Petugas.
- Tunjukkan bahwa menu **Pengguna** tidak muncul saat masuk sebagai Petugas, dan membuka `/dashboard/pengguna` dialihkan ke dashboard dengan pesan akses ditolak.

## Segmen 9 — Keamanan dan Penutup (~30 detik)

- Tampilkan sekilas potongan `db/schema.sql` atau hasil query yang menunjukkan kolom `nik_enc` berisi teks `v1....` dan metadata `media_files` tanpa isi gambar (gambar ada di Neon Object Storage bucket `gambar`).
- Tampilkan hasil `npm run db:benchmark`.
- Narasi penutup: "Semua data pribadi dan gambar terenkripsi AES-256-GCM, aplikasi siap dijalankan dengan dokumentasi lengkap di folder docs."

## Tips rekaman

- Gunakan resolusi 1920×1080.
- Perbesar browser ke 100% agar tabel dan peta terbaca.
- Tunggu peta selesai memuat sebelum bergerak ke segmen berikutnya.
- Jangan menampilkan berkas `.env.local` saat merekam.
