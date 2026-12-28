# Keputusan final desain BLESS Industrial Hub

## Halaman pelanggan

1. Gunakan **logo asli BLESS** dari `/assets/logo-bless.png`. Jangan menggantinya dengan gambar logo generatif atau logo merk lain.
2. **Header floating glass/sticky**: hanya Home, pencarian selebar ruang yang tersedia, ikon keranjang, ikon profil. Tidak ada navigasi Produk di atas Home karena kategori sudah ada di konten.
3. **Pencarian**: riwayat dan saran tampil sebagai dropdown lebar mengikuti input, semi-transparan/blur, disimpan hanya di browser pengguna. Ada tombol hapus per item dan hapus semua.
4. **Banner**: penawaran citra BLESS pada tiga slide, berpindah otomatis sekitar lima detik, panah kiri/kanan dan dots. Tidak mengulang tombol ke katalog atau custom.
5. **Kategori alat**: Semua, Cutting Tools, Tool Holding, Measuring Tools, dengan Layanan Regrinding sebagai akses ke form jasa. Tidak memakai Ready/PO/Custom sebagai kategori karena Ready/PO adalah ketersediaan, bukan tipe alat.
6. **Kartu produk**: foto dan area konten membuka detail; tidak ada tombol Detail. Di bagian bawah hanya ikon keranjang (tambah) dan tombol **Beli** (ready) atau **PO** (pre-order). Tidak ada rating/ulasan/angka terjual atau wishlist.
7. **Custom**: hanya satu promosi “Ajukan Custom” di bawah daftar produk, menuju form spesifikasi, kuantitas, budget dan file desain; tidak muncul sebagai tombol duplikat di hero.
8. **Mitra + pembayaran**: di bawah custom. Hanya gunakan mitra yang memang dinyatakan perusahaan dan jangan menebak logo bank/nomor rekening.
9. **Profil pelanggan**: tamu yang klik profil diarahkan ke login fullscreen dengan email/password dan halaman daftar; setelah masuk terdapat menu profil di kiri dengan penanda aktif pada Pesanan, RFQ, Regrinding, Alamat, Pembayaran, Notifikasi, dan Pengaturan. Admin menggunakan **login penuh yang sama** melalui ikon profil; setelah autentikasi, server menentukan apakah pengguna diarahkan ke dashboard admin atau profil pelanggan. Checkout tanpa akun tetap diizinkan.
10. **Responsif**: desktop menampilkan lima kartu per baris; tablet empat/tiga; mobile dua; tidak ada horizontal overflow halaman.

## Alur transaksi yang dipertahankan

- Ready stock: pilih produk → checkout → informasi tagihan/ongkir → pembeli transfer → admin verifikasi → stok dialokasikan → proses dan kirim.
- PO: produk memiliki spesifikasi tetap namun stok tidak ada; tampil “PO · ±N hari kerja”; checkout/pembayaran lalu pengadaan supplier, bukan custom.
- Custom: RFQ → review spesifikasi/file → quotation → pembeli setujui desain final → Sales Order → pembayaran → pengerjaan/pengadaan → kirim.
- Regrinding: form jasa dan foto alat, tetap dalam mesin RFQ, dilacak melalui jenis layanan.
- Pengiriman: kurir reguler/cargo/ambil sendiri sesuai konfirmasi perusahaan; jangan menampilkan ongkir fiktif.
- Pembayaran: admin memverifikasi dana sebenarnya, stok tidak boleh dikurangi dua kali.

## Panel admin tanpa duplikasi

- **Dashboard** untuk hal yang perlu tindakan cepat (antrean), tanpa rekap angka penjualan historis.
- **Laporan** untuk agregat historis, produk terlaris, aktivitas dan ekspor.
- **Produk** untuk katalog, sedangkan **Stok** untuk inventaris dan mutasi.
- **RFQ** untuk negosiasi desain, sedangkan **Pesanan** untuk eksekusi Sales Order.

## Batasan yang disengaja

SMTP/API kurir tidak dapat digunakan tanpa konfigurasi akun pihak ketiga. Data katalog dan harga awal hanya contoh sampai perusahaan menyerahkan data resmi. Tidak menambahkan testimoni, rating palsu, logo bank yang belum dikonfirmasi, maupun fitur visual yang hanya merupakan tombol tanpa proses.
