# Dokumentasi Fitur

## Peran dan hak akses

| Izin | Super Admin | Admin | Petugas |
| --- | :-: | :-: | :-: |
| Lihat penduduk | Ya | Ya | Ya |
| Tambah / ubah penduduk | Ya | Ya | Ya |
| Hapus penduduk | Ya | Ya | Tidak |
| Lihat surat | Ya | Ya | Ya |
| Ajukan surat | Ya | Ya | Ya |
| Proses surat (diajukan → diproses) | Ya | Ya | Ya |
| Setujui / tolak surat | Ya | Ya | Tidak |
| Lihat berita admin | Ya | Ya | Ya |
| Tulis / ubah berita | Ya | Ya | Ya (hanya draf) |
| Publikasikan / hapus berita | Ya | Ya | Tidak |
| Lihat aset | Ya | Ya | Ya |
| Tambah / ubah aset | Ya | Ya | Ya |
| Hapus aset | Ya | Ya | Tidak |
| Lihat pengguna | Ya | Ya | Tidak |
| Kelola pengguna | Ya | Tidak | Tidak |

Hak akses diperiksa di server pada setiap halaman dan setiap aksi. Menu yang tidak diizinkan tidak ditampilkan, dan akses langsung ke URL yang terlarang dialihkan ke `/dashboard?akses=ditolak`.

## Halaman

### Publik

- `/login` — halaman masuk. Menampilkan tombol akun demo jika `NEXT_PUBLIC_DEMO_MODE=true`.
- `/berita` — portal berita desa: daftar berita terbit, pencarian, filter kategori, berita tersemat.
- `/berita/[id]` — detail berita dengan gambar sampul dan berita terkait.

### Ruang kerja (`/dashboard`)

- **Dashboard** — ringkasan jumlah penduduk, KK, surat per status, aset, grafik kelompok umur dan dusun, aktivitas terbaru, serta surat terbaru.
- **Data Penduduk** (`/dashboard/penduduk`) — daftar 25.000 penduduk dengan pencarian nama/NIK/KK, filter gender, dusun, usia, dan pekerjaan; paginasi; tambah, detail, ubah, hapus.
  - **Analisis Kelompok** (`/dashboard/penduduk/kelompok`) — rekap gender, agama, pendidikan, status perkawinan, dusun, status tinggal, usia, dan pekerjaan.
  - **Peta Penduduk** (`/dashboard/peta-penduduk`) — peta Leaflet dengan 25.000 titik, pengelompokan marker, filter gender dan dusun, serta popup detail yang dimuat saat titik diklik.
- **Surat** (`/dashboard/surat`) — daftar pengajuan dengan filter status dan jenis, pencarian; form pengajuan baru; halaman detail dengan aksi proses, setujui, tolak; unduh PDF untuk surat disetujui.
- **Berita** (`/dashboard/berita`) — daftar berita, tambah, ubah, hapus, unggah/ganti/hapus gambar sampul, atur status draf/terbit dan sematan.
- **Aset** (`/dashboard/aset`) — daftar aset dengan pencarian, filter kategori dan kondisi; form tambah/ubah dengan pemilih lokasi di peta; halaman detail berisi riwayat perubahan; **Peta Aset** (`/dashboard/aset/peta`).
- **Pengguna** (`/dashboard/pengguna`) — khusus super admin: daftar, tambah, ubah peran, aktif/nonaktifkan, reset kata sandi.

## Alur kerja utama

### Pengajuan surat

1. Petugas mengisi form **Surat → Ajukan Surat**. Sistem membuat kode tiket dan status `diajukan`.
2. Petugas atau admin menekan **Proses** untuk status `diproses`.
3. Admin atau super admin menekan **Setujui** (nomor surat otomatis `470/NNNN/DSM/TAHUN`) atau **Tolak** dengan alasan minimal 5 karakter.
4. Surat `disetujui` dapat diunduh sebagai PDF yang dibuat langsung dari data terdekripsi. Surat yang sudah diputuskan tidak dapat diubah.

### Berita dan gambar

1. Petugas menulis berita dan hanya dapat menyimpannya sebagai draf.
2. Admin dapat mempublikasikan, menyematkan, dan menghapus berita.
3. Gambar sampul (JPG/PNG/WebP, maksimal 5 MB) dienkripsi lalu disimpan di Neon Object Storage bucket `gambar` dengan kunci `media/[uuid]_[ekstensi].enc`. Metadata disimpan di `media_files`.
4. Portal publik menampilkan gambar lewat `/api/media/[id]` yang mengambil objek dari object storage dan mendekripsi di server. Mengganti atau menghapus gambar akan menghapus media lama yang tidak terpakai beserta objeknya.

### Aset

- Setiap penambahan, perubahan, dan penghapusan aset dicatat di `asset_history` beserta aktor dan ringkasan perubahan.
- Koordinat aset dipilih lewat klik peta atau input angka.

## Catatan pengujian

- `npm run db:benchmark` menguji 14 operasi baca pada data dummy besar.
- Halaman, API peta, detail penduduk, unduh PDF, gambar terdekripsi, dan proteksi rute per peran telah diuji lewat HTTP terhadap server lokal.
- Tampilan peta dan formulir telah diperiksa di browser pada pengembangan sebelumnya. Uji ulang alur formulir secara manual sebelum rilis.
