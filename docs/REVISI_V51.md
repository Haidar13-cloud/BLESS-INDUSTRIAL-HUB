# BLESS Industrial Hub v5.1 — Konsistensi Halaman Profil

## Yang berubah
- Kedua role memakai elemen antarmuka yang sejalan: header putih, sidebar akun, area konten berbatas tipis, dan penanda aktif navy/oranye.
- Tombol **Keluar** tersedia pada sidebar pelanggan di semua tab profil.
- Tombol **Keluar** tetap tersedia di sidebar admin.
- Pengaturan Akun pelanggan tidak lagi memiliki tombol Keluar kedua.
- Sidebar dan konten admin tidak lagi memenuhi seluruh tepi kiri layar; tampil dalam struktur kartu yang sama seperti profil pelanggan.

## Yang tidak berubah
- Login terpadu `/login` dan arah role berdasarkan database, tanpa memilih role secara manual.
- Akun awal, email, password, 171 transaksi awal, 48 RFQ, harga, stok, dan skema database.
- Semua proses katalog, Pre Order, RFQ, pembayaran, pengiriman, laporan, dan admin.

## Cara menggunakan
1. Hentikan server sebelumnya dengan **Ctrl+C**.
2. Ekstrak folder `bless-final` dari ZIP baru.
3. Jika ingin mempertahankan riwayat lokal yang telah diubah, cadangkan database dan `uploads` dari proyek lama, lalu migrasikan saat server kedua proyek **mati**.
4. Jalankan `npm.cmd start` dari folder yang berisi `package.json`.
5. Buka `http://localhost:3000` dan perbarui browser dengan **Ctrl+Shift+R**.

**Catatan:** dua gambar preview dibuat dari hasil render markup dan stylesheet versi ini untuk pemeriksaan tampilan. Pengujian browser ke alamat lokal terbatasi lingkungan, sedangkan pengujian otomatis login, data, dan elemen halaman berjalan terpisah.
