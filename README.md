# BLESS Industrial Hub — bless final

Website katalog, pemesanan industri (Ready Stock dan Pre Order), pengajuan Custom/RFQ, dan panel administrasi PT Bless Berkarya Lestari.

## Menjalankan di Windows

1. Ekstrak seluruh ZIP `bless_final.zip`.
2. Buka folder **`bless-final`** di VS Code: pilih **File → Open Folder**. Pastikan `package.json` dan `server.js` terlihat langsung dalam Explorer.
3. Jika ada server BLESS lama, hentikan dahulu dengan **Ctrl+C** di terminal lamanya.
4. Pilih **Terminal → New Terminal**, lalu jalankan:

   ```powershell
   npm.cmd start
   ```

5. Buka **http://localhost:3000**. Bila tampilan lama masih muncul, tekan **Ctrl+Shift+R** di Chrome. Pastikan hanya satu proses BLESS menggunakan port 3000.

Node.js minimal **22.13.0** diperlukan. Tidak perlu XAMPP atau `npm install`: aplikasi memakai SQLite bawaan Node.js. Untuk pengujian:

```powershell
npm.cmd test
```

## Perilaku header dan navigasi (v6.7)

- **Website toko** (beranda, katalog, detail produk, keranjang, checkout, custom, dan pelacakan): **seluruh header** berisi logo BLESS, pencarian jika tersedia, keranjang, dan ikon profil mengikuti scroll secara **utuh**, bukan melayang terpisah.
- **Profil Pelanggan**: header biasa, tidak sticky. Ketika halaman digulir, logo BLESS, keranjang, dan ikon profil ikut bergerak ke atas dan keluar dari layar.
- **Area Admin**: header biasa, tidak sticky. Logo dan ikon admin juga ikut bergerak ke atas saat halaman digulir. Sidebar menu admin dan pelanggan tetap dapat digulir sendiri tanpa memindahkan posisi menu secara paksa. **Tombol Keluar admin dipisahkan dari daftar menu**, sehingga tidak perlu menggulir daftar hingga paling bawah untuk menemukannya.

## Akun dan halaman

Pengunjung memakai halaman utama tanpa wajib login. Ikon profil kanan atas menuju **satu halaman login** di `/login`, baik untuk pelanggan maupun admin. Role ditentukan dari database setelah email/password diverifikasi: **semua pengguna yang berhasil login, termasuk admin, dan pelanggan yang baru mendaftar langsung menuju beranda toko `/`**. Admin tetap dapat membuka dashboard `/admin` melalui ikon profil kanan atas. Daftar pelanggan tersedia di `/register`. Tombol **Keluar** mengakhiri sesi dan mengembalikan pengguna ke beranda toko.

**Akun admin awal ketika database baru dibuat:**
- Email: `admin@bless.example`
- Kata sandi: `BlessAdmin2026!`

Segera ganti kata sandi lewat Pengaturan. Jika menggunakan database dari versi lama, password yang telah diubah tetap berlaku. Kredensial akun awal bisa disesuaikan lewat `ADMIN_EMAIL` dan `ADMIN_PASSWORD` (contoh `.env.example`).

## Satu akun pelanggan dan riwayat satu tahun

Pada **database baru** yang pertama kali dibuat, sistem otomatis menyiapkan riwayat toko untuk periode sekitar **12 bulan** (per tanggal pertama kali aplikasi dijalankan): 171 transaksi pesanan, 48 permintaan RFQ, dokumen pengadaan supplier, status pembayaran/pengiriman, komplain, stok, dan laporan bulanan. Jumlah dapat berubah mengikuti bulan/tanggal pertama kali dijalankan. **Seluruh nama perusahaan, harga, dan riwayat awal tersebut adalah data fiktif untuk uji aplikasi**, bukan bukti transaksi PT Bless yang sebenarnya.

**Akun pelanggan untuk dicoba:**
- Email: `pelanggan@majuteknik.example`
- Kata sandi: `BlessPelanggan2026!`
- Nama: Nadia Prameswari (PT Maju Teknik Presisi, fiktif)
- Buka ikon profil di kanan atas, lalu login. Halaman **Pesanan Saya**, **Permintaan Custom**, **Pembayaran**, dan **Notifikasi** berisi contoh transaksi terhubung ke akun ini.

Akun admin tetap `admin@bless.example` / `BlessAdmin2026!` dan sekarang mempunyai antrean pembayaran, stok menipis, RFQ, pengadaan, serta **Laporan → Penjualan 12 Bulan**. Akun pelanggan lain **tidak dibuat**; pesanan dari perusahaan lain dicatat sebagai checkout tamu, sehingga kamu cukup memakai satu akun pelanggan untuk pengujian.

**Penting:** riwayat hanya diisi otomatis saat database SQLite **belum ada**. Database lama tidak diubah atau ditimpa. Jika ingin memulai ulang dengan data contoh, lakukan backup data terlebih dahulu, tutup server, jalankan `npm.cmd run reset`, lalu `npm.cmd start`. Reset menghapus seluruh transaksi di database lokal. Untuk mematikan pengisian data contoh pada database baru, set `BLESS_HISTORY_SEED=0` di `.env`.

## Penyelarasan halaman profil dan administrator (v5.2)

- **Profil pelanggan** dan **admin** sekarang memakai pola visual yang sama: header putih membulat, konten di kartu putih, sidebar abu-putih dengan identitas akun, dan menu aktif navy polos tanpa garis warna tambahan.
- Admin tidak lagi memakai sidebar tinggi yang menempel di tepi kiri layar. Isi menu admin tetap sama: Dashboard untuk pekerjaan aktif, Laporan untuk riwayat dan ekspor.
- Menu **Keluar** tersedia **langsung di bagian bawah sidebar** pelanggan **dan** admin, bukan tersembunyi dalam Pengaturan.
- Tidak ada perubahan email, kata sandi, akun, data transaksi, atau skema database akibat perubahan desain ini.
- Di layar HP, sidebar menu menjadi baris yang dapat digeser ke samping agar semua fitur tetap tersedia.

## Revisi visual sesuai keputusan terakhir

- Logo **asli BLESS dari berkas Figma** adalah satu-satunya tombol kembali ke beranda. Tidak ada ikon atau tulisan Home yang berulang di header.
- **Header toko** (beranda, katalog, detail, keranjang, checkout, custom, pelacakan) tetap terlihat sebagai satu kesatuan saat scroll. **Header profil dan admin** menghilang ke atas saat halaman di-scroll, tanpa ikon melayang terpisah. Pencarian hanya tersedia di beranda/katalog/detail/keranjang/checkout.
- Kolom pencarian memiliki **satu ikon** kaca pembesar di dalam satu bidang input; tetap mendukung saran produk dan riwayat pencarian lokal di browser.
- Banner industrial berganti sekitar setiap 5 detik, dengan panah kiri/kanan yang sejajar dan tanpa tautan promosi duplikat.
- Filter katalog hanya **Semua, Cutting Tools, Tool Holding, Measuring Tools**. Klik kategori tidak melakukan auto-scroll paksa; isi produk diperbarui di tempat. Tautan “Lihat Semua Produk” yang tertutup filter dan menimbulkan teks **“Li”** di sela tombol telah dihapus.
- Produk Ready Stock memakai tombol **Beli**; barang Pre Order memakai tombol **Pre Order**, sementara label ringkas di sudut kartu tetap `PO · ±14 hari kerja` atau mengikuti `lead_days` dari database. Ikon keranjang tetap di sebelah kiri tombol.
- Seluruh area kartu produk dapat membuka detail. Tidak ada bintang/rating, ulasan, jumlah terjual, dan wishlist yang ditampilkan.
- Di bawah produk ada satu bagian Ajukan Custom. Bagian bawah website sekarang ala toko retail: **brand dan mitra**, lalu **bank transfer**, **pilihan jasa pengiriman**, serta **layanan dan informasi** dalam kolom horizontal. Kartu WhatsApp putih dan hijau.
- Admin memakai desain yang konsisten dengan pelanggan: header terang, logo BLESS yang sama, sidebar kartu abu-putih dengan menu aktif navy polos, tabel/panel terang. **Dashboard** menampilkan KPI, grafik penjualan dan volume pesanan 12 bulan, transaksi terbaru, serta perhatian operasional tanpa tombol pintasan yang menduplikasi sidebar. **Laporan** menyimpan rincian transaksi historis, rekap lengkap, ekspor CSV, dan audit.
- Login/daftar adalah halaman penuh, satu alur untuk admin dan pelanggan. Password disimpan dengan hash.

**Tentang logo pihak ketiga:** folder `public/assets/identity` berisi *wordmark* SVG lokal untuk identifikasi brand/bank/kurir agar halaman tetap terbaca saat offline. Ini bukan file logo resmi atau bukti kemitraan/dukungan pembayaran. Sebelum digunakan secara komersial, gunakan aset logo yang sah dan konfirmasi layanan yang benar-benar disediakan BLESS. Tiga mitra resmi yang disebut profil publik PT adalah **Emuge Franken, Nawa, Schüssler**; **PH HORN** dan **SMW AUTOBLOK** hanya ditandai sebagai bagian portofolio publik, bukan mitra resmi yang telah diverifikasi. Bank/kurir dalam footer adalah contoh opsi, bukan jaminan integrasi—rekening, ongkir, dan pilihan kurir mengikuti konfirmasi admin.

## Fungsi aplikasi yang dipertahankan

**Pelanggan:** katalog dan detail, checkout tanpa login, keranjang, Pre Order, Custom RFQ/unggah file CAD, penawaran dan revisi desain, pelacakan transaksi, pembayaran via transfer manual, komplain, serta akun email/password.

**Admin:** Dashboard, Pesanan (tab Pesanan, Pre Order, dan RFQ / Custom di dalam halaman yang sama), Produk, Stok, Pembayaran, Komplain, Laporan, Notifikasi, Pengaturan. Tindakan admin dan transaksi dicatat di database SQLite.

Produk **Pre Order** merupakan katalog yang dipesan terlebih dahulu; pemesanan ke pemasok dicatat pada tab **Pesanan → Pre Order** admin. Nomor pesanan perusahaan pembeli merupakan referensi tersendiri. Kode internal `fulfillment='indent'` tetap dipakai demi kompatibilitas database lama; label singkat **PO** hanya ada pada badge produk yang tayang di katalog.

Alokasi stok barang Ready Stock dilakukan setelah pembayaran simulasi dinyatakan berhasil melalui alur checkout. Pada mode ini admin tidak perlu verifikasi manual. Produk custom baru dikerjakan setelah spesifikasi dan penawaran disetujui dan pembayaran dikonfirmasi sesuai ketentuan.


## Perbaikan formulir produk dan penamaan (v5.2)

- **Simpan Produk** dan **Kirim Penawaran RFQ** sudah diperbaiki: field tersembunyi bernama `id` sempat menutupi properti ID form di browser dan menyebabkan proses submit terhenti. Handler kini membaca atribut ID form secara eksplisit.
- Saat produk diubah ke jenis **Pre Order**, estimasi hari kosong/0 dinormalisasi menjadi **14 hari kerja**; admin bisa menggantinya dengan estimasi yang sesuai supplier.
- Gambar produk yang pernah diunggah tidak diganti secara tidak sengaja ketika produk diubah. Jika ada kesalahan simpan, pesannya muncul di dalam dialog edit.
- Tombol **×** di dialog panjang tetap tampak di bagian atas meskipun isi digulir; tombol simpan juga mudah dijangkau.
- Semua label menu, detail transaksi, keranjang, dan pengadaan menggunakan istilah **Pre Order**. Label **PO · ±14 hari kerja** hanya dipakai sebagai badge ringkas pada kartu produk.
- Untuk pemeriksaan setelah update, buka **Admin → Produk → Edit**, ubah harga/stok/jenis, klik **Simpan Produk**, lalu lihat kembali daftarnya. Detail dan data tersimpan akan mengikuti perubahan.

## Batas integrasi yang harus dikonfigurasi

- Pengiriman email otomatis membutuhkan penyedia email dan kredensial yang valid.
- Pembayaran melalui QRIS dan Virtual Account di proyek ini merupakan **simulasi**, bukan transaksi bank sungguhan. Tombol konfirmasi di sisi pelanggan memperbarui status secara otomatis di database; jangan gunakan kode/QRIS simulasi untuk mengirim uang asli.
- Ongkir dan resi dikonfirmasi admin; tarif kurir otomatis membutuhkan API penyedia logistik.
- Harga, produk, persediaan, estimasi Pre Order, rekening, serta daftar ekspedisi harus disetujui PT untuk penggunaan nyata.
- Sebelum hosting publik: pasang HTTPS, verifikasi email, pemulihan password, pembatasan percobaan login, kontrol upload file, backup, dan pengujian keamanan.

## Menjaga database lama

File data berada di `db/bless-store.sqlite` (dibuat ketika aplikasi pertama kali dijalankan), sedangkan skema di `db/schema.sql`. File SQLite aktif tidak disertakan dalam ZIP. Data awal fiktif dihasilkan ulang lewat `scripts/seed-history.js` saat database baru pertama kali dibuat.

Untuk migrasi, hentikan kedua server dahulu; **backup** file `db/bless-store.sqlite` beserta berkas `-wal`/`-shm` apabila ada, dan folder `uploads` dari versi lama. Salin file data dan uploads ke proyek baru, **jangan** mengganti `db/schema.sql`. Jangan menjalankan `npm.cmd run reset` jika ingin mempertahankan transaksi.

`.gitignore` mengecualikan database, `.env`, uploads, dan backups dari GitHub. Hosting Node.js dengan penyimpanan persisten diperlukan jika website ingin diakses secara online; GitHub saja tidak menjalankan server SQLite.

## Pengujian

`npm.cmd test` meliputi akses akun, role admin/pelanggan, pesanan, pembayaran, stok, RFQ, pengadaan, dan pemeriksaan struktur UI final. Tes API lulus di lingkungan ini; **screenshot otomatis dari localhost memang dibatasi**, tetapi interaksi formulir edit juga diuji melalui browser dengan respons API simulasi dan endpoint database diuji secara terpisah. Lakukan pemeriksaan visual terakhir di Chrome/Edge laptop setelah menjalankan proyek.

Sumber profil bisnis: https://www.blessberkaryalestari.co.id/p/about.html dan https://id.linkedin.com/company/bless-berkarya-lestari

## Perapian UI v5.3

- Login hanya memakai email dan kata sandi, baik untuk admin maupun pelanggan. Tombol Google dan integrasi OAuth tidak dipakai.
- Tombol WhatsApp mengarah ke nomor kontak resmi yang sama, kini berupa label pesan kecil dan ikon hijau berbentuk lingkaran.
- Pada **Edit Produk** dan **Tambah Produk**, judul serta tombol X berada dalam satu header yang tetap terlihat selama form digulir. Tombol X tanpa kotak/border.
- Tidak ada perubahan pada skema database, pengguna awal, atau kebijakan transaksi/stok.

## Penyesuaian login terbaru

- Login dan pendaftaran pelanggan menggunakan email serta kata sandi. Admin masuk melalui formulir yang sama dan diarahkan berdasarkan role di database.
- Tombol Google dan endpoint OAuth telah dinonaktifkan; tidak diperlukan konfigurasi kredensial Google.
- Data transaksi, akun pelanggan yang sudah menggunakan kata sandi, dan kredensial admin tidak diubah.

## Alur Komplain dan Sidebar Admin (revisi terbaru)

Pada desktop, sidebar Admin tetap terlihat di kiri ketika daftar panjang digulir. Jika jumlah menu lebih tinggi dari layar, sidebar mempunyai scroll sendiri sehingga tombol Keluar tetap bisa dicapai. Pada ponsel, menu admin ditampilkan sebagai baris yang dapat digeser.

**Alur komplain yang berlaku:**

1. Setelah pesanan dikirim, pelanggan dapat mengajukan komplain pada **Lacak Pesanan → Riwayat/Komplain** dengan nomor pesanan dan email.
2. Admin membuka **Komplain → Tanggapi**, memeriksa isi dan lampiran, lalu dapat **Kirim Tanggapan (Tetap Ditinjau)** untuk klarifikasi kepada pelanggan.
3. Pelanggan melihat jawaban di **Lacak Pesanan** dan dapat **Kirim Tindak Lanjut** selama kasus belum selesai. Seluruh pesan dicatat kronologis di database.
4. Ketika persoalan telah ditangani, admin memilih **Kirim & Selesaikan** dan mengonfirmasi penutupan.
5. Setelah status **Selesai**, tombol berubah menjadi **Lihat Riwayat**. Pelanggan dan admin tetap dapat membaca pesan terdahulu, tetapi sistem memblokir tanggapan ulang termasuk dari API. Jika ada masalah berbeda setelahnya, pelanggan dapat mengajukan komplain baru untuk pesanan yang memenuhi syarat.

Riwayat komplain lama tetap tersimpan. Saat memperbarui database dari versi sebelumnya, balasan admin lama akan tercatat pada tabel `complaint_messages` satu kali tanpa duplikasi.

**Cara memindahkan data yang sudah digunakan:** hentikan server dan cadangkan `db/bless-store.sqlite` serta folder `uploads`, lalu pindahkan ke proyek revisi ini sebelum server baru dijalankan. Jangan menjalankan `npm run reset` bila ingin mempertahankan data. Kode mengaktifkan migrasi tabel baru otomatis.

**Batasan:** notifikasi email eksternal membutuhkan konfigurasi layanan pengiriman email. Integrasi pembayaran bank, kurir otomatis, dan kebijakan pengembalian barang nyata masih membutuhkan layanan/ketentuan resmi perusahaan. Pengujian yang disertakan memakai data sintetis, bukan data produksi PT Bless.

Dari **Profil Pelanggan → Pesanan Saya → Lihat pesanan**, tautan sekarang membuka transaksi yang dipilih langsung di **Lacak Pesanan**, termasuk status, komplain dan tindak lanjut. Hal yang sama berlaku untuk tombol **Periksa RFQ** pada riwayat custom/regrinding.

## Pembaruan Dashboard & RFQ terakhir

- **Dashboard Admin:** grafik 12 bulan **Tren Penjualan** (hanya transaksi yang telah dibayar, tidak menghitung refund) dan **Volume Pesanan** (pesanan masuk), empat KPI, transaksi terbaru, serta stok menipis/pekerjaan aktif. Grafik dihitung dari database. Tombol **Akses Pekerjaan** dihilangkan agar tidak menjadi salinan sidebar. Laporan tetap untuk rincian, riwayat dan ekspor.
- **Sidebar Admin:** hanya satu menu **Pesanan**. Di bagian atas kontennya tersedia tiga tab **Pesanan**, **Pre Order**, serta **RFQ / Custom**; tidak ada submenu yang mengulang fungsi di sidebar.
- **Navigasi admin:** saat memilih menu, area konten utama diperbarui tanpa membangun ulang sidebar. Posisi scroll sidebar tetap dan tidak ada animasi atau pemaksaan menu aktif ke tengah layar. Konten kembali ke bagian atas secara langsung, tanpa efek scroll halus. Sidebar desktop tetap sticky dan dapat di-scroll sendiri.
- **RFQ masuk / revisi / jawaban pelanggan:** berwarna oranye (**perlu tindakan admin**). **Penawaran terkirim / klarifikasi** berwarna biru (**menunggu pelanggan**). **Disetujui / ditolak** ditutup, tidak ada tombol Tinjau/Tawar.
- **Penawaran terkirim:** terkunci; menunggu pelanggan **Setujui, Minta Revisi, Tolak**. Revisi baru boleh ditawarkan setelah pelanggan meminta revisi atau quotation kedaluwarsa. Riwayat semua versi penawaran dan desain tetap tersimpan.
- **RFQ disetujui:** menciptakan Sales Order satu kali; transaksi pembayaran dan pengiriman selanjutnya dikelola di **Pesanan**. Tidak ada penawaran ulang pada RFQ tertutup.

Kode memiliki pengujian untuk aturan RFQ (termasuk menolak aksi berulang/penawaran kedaluwarsa), grafik dashboard 12 bulan, tab Pesanan terpadu, kestabilan scroll sidebar, serta transaksi lain.

## Penyelarasan tabel RFQ dan navigasi v5.7

Kolom **Status** menggantikan “Giliran saat ini”. Badge status membedakan aksi admin (oranye), menunggu pelanggan (biru), dan transaksi yang sudah ditutup (hijau/abu). Ukuran kartu ringkasan, badge tabel, dan tombol tindakan diatur seragam. Pesanan, Pre Order, serta RFQ/Custom menggunakan tab di area konten; sidebar hanya memiliki satu menu Pesanan. Ketika menu dipilih, sidebar tidak dirender ulang sehingga posisi scroll-nya tidak berubah.


## Pembaruan v6.4 — navigasi, transaksi, dan tampilan

- **Pelanggan:** setelah login **atau mendaftar** langsung menuju beranda untuk melihat katalog. Profil diakses lewat ikon akun, bukan menjadi halaman awal wajib.
- **Checkout:** pembeli yang login melihat dialog konfirmasi **nama penerima, nomor telepon, perusahaan, alamat** sebelum lanjut membayar; data yang disimpan otomatis tampil kembali di **Profil → Alamat & Profil**. Nomor rekening pribadi **tidak wajib** untuk checkout. Pembeli tamu tetap mengisi kontak checkout di formulir.
- **Pembatalan otomatis:** pesanan yang belum dibayar dalam 24 jam sejak dibuat berstatus **Dibatalkan oleh sistem**, tidak bisa lagi dibayar, dan alasan pembatalan tampil di detail pesanan. Pengujian expiry juga membandingkan dengan waktu `created_at` agar tenggat lama yang diperpanjang tidak menghidupkan ulang pesanan.
- **Navigasi:** penanda menu aktif pelanggan dan admin **navy polos** tanpa garis oranye. Sidebar desktop keduanya tetap terlihat dengan scroll internal.
- **Header pelanggan:** logo BLESS, latar header, dan kolom pencarian berada di posisi normal halaman (tidak mengikuti scroll). **Hanya ikon keranjang dan profil** yang mengambang tanpa kotak/latar belakang. Pada akun dan RFQ tidak ditampilkan kotak pencarian.
- **Header admin:** logo BLESS dapat diklik untuk kembali ke toko. Header lainnya tidak sticky dan tautan **Lihat Toko** dihapus; **hanya ikon profil** yang melayang saat halaman di-scroll.
- **Ikon:** Produk memakai ikon label produk, Stok memakai inventaris, dan Pengaturan memakai ikon gerigi.
- **Transisi:** perubahan warna menu dibuat singkat dan halus; sidebar tidak dilompatkan ke posisi menu terpilih.

**Untuk demo bank:** QR/nomor Virtual Account pada website ini *tidak terhubung* dengan BCA, BRI, BNI, Mandiri, ataupun QRIS resmi. Status "dibayar" adalah **simulasi data**, bukan konfirmasi bahwa dana masuk ke rekening asli. Sebelum digunakan untuk penjualan nyata, aktifkan payment gateway/QRIS tersertifikasi beserta webhook validasi server dan kebijakan expired pembayaran.
