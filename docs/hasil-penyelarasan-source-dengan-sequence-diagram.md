# Hasil Penyelarasan Source Code dengan Sequence Diagram

**Tanggal:** 20 Desember 2026  
**Arah:** source code diselaraskan ke tanggung jawab yang digambarkan diagram. Diagram dan Skenario Use Case tidak diubah.

## Ringkasan

Enam diagram prioritas diperiksa ulang terhadap source terkini dan diperbaiki pada jalur implementasi yang sebelumnya hanya diwakili helper passthrough atau SQL inline. Perubahan menjaga validasi pembayaran, verifikasi signature webhook, transaksi database, row lock, dan aturan bahwa sesi pengunjung ditahan melalui pembayaran berstatus `pending`.

PDF `Sequence_Diagram_Tim_1_Final(revisi).pdf` berisi 28 header Sequence Diagram. SD-UC04-07 / 4.E3 tetap diperiksa dari gambar yang sebelumnya diberikan pengguna, sehingga cakupan gabungan yang dapat dinilai berjumlah 29. Laporan ini tidak menyatakan 29 diagram telah diuji melalui runtime. Diagram dan skenario final tetap tidak diubah.

## Perubahan pada enam diagram prioritas

| Diagram | Penyesuaian source | Implementasi dan tanggung jawab sekarang | Status |
|---|---|---|---|
| SD-UC04-01 — Pemesanan dan Pembayaran Lapangan | Mengganti helper pasif `perbaruiStatusPembayaran()` backend dengan operasi status payment yang benar-benar menjalankan guarded update. Mengeluarkan penyimpanan booking idempotent ke `simpanPesanan()`. | Update dilakukan hanya untuk status yang diharapkan, menyimpan waktu bayar/referensi/respons gateway, dan dipanggil dari finalisasi payment yang sudah masuk jalur validasi. `simpanPesanan()` memeriksa booking yang telah ada, menggunakan savepoint untuk insert dan retry kode unik; tetap berjalan di transaksi pemanggil. | Selaras secara implementasi statis; alur webhook/Midtrans tetap harus dibuktikan lewat runtime terkontrol. |
| SD-UC04-03 — Pembatalan sebelum pembayaran terkonfirmasi | Mengaktifkan `perbaruiStatusPembayaran()` serta `lepasSesi()` pada jalur pembatalan. | Endpoint tetap memeriksa status Midtrans, menolak pembayaran yang sudah paid, dan hanya mengubah payment dari pending. Setelah perubahan terminal, `lepasSesi()` memeriksa bahwa payment tidak lagi pending; availability sesi tetap diturunkan dari status payment, tanpa update jadwal umum. | Selaras secara implementasi statis; tes database/gateway runtime belum dilakukan. |
| SD-UC04-07 / 4.E3 — Pembayaran timeout | Memanggil `periksaBatasWaktuPembayaran()` dari endpoint status. Menggunakan guarded `perbaruiStatusPembayaran()` pada polling/status route, webhook, serta sinkronisasi expired; lalu memeriksa pelepasan hold dengan `lepasSesi()`. | Status berubah hanya setelah status gateway diperiksa atau expiry database dikonfirmasi; kegagalan cek gateway tidak otomatis mengubah payment menjadi expired. Cabang pembayaran paid tetap menjalankan finalisasi dalam transaksi dan booking tidak digandakan. | Selaras secara implementasi statis; timeout dan callback Midtrans belum diuji secara runtime. |
| SD-UC04-04 — Unduh bukti pemesanan | Mengubah `siapkanBuktiPemesanan()` menjadi pembentuk Blob dan nama file; `unduhBuktiPemesanan()` memanggil persiapan lalu `kirimBerkasBukti()`, yang menjalankan download browser. | Rantai fungsi kini memiliki tanggung jawab nyata dan menghasilkan unduhan PNG di browser. Tidak menambah upload/backend. | Selaras secara implementasi; build frontend lolos, interaksi browser belum diuji manual. |
| SD-UC04-05 — Sesi tidak tersedia | `tampilkanPemberitahuanSesiTerisi()` kini membentuk objek pemberitahuan dan dipanggil dari cabang status slot tidak tersedia. | `handleCellClick()` memberikan alasan sesuai status member, menunggu pembayaran, atau booking; hasil fungsi masuk ke state modal React yang sudah ada. | Selaras secara implementasi; UI tidak diubah tampilannya. |
| SD-UC06-06 — Slot bentrok | `AdminJadwalPage` kini memanggil `tampilkanPemberitahuanSlotSedangDipesan()` ketika menerima konflik server. | Route tetap mengambil row lock, memeriksa booking aktif dan payment pending, lalu mengembalikan konflik. Halaman memetakan konflik ke pesan yang sudah ada; tampilan tidak diubah. | Selaras secara implementasi statis; tes route UC-06 khusus belum tersedia dalam suite. |

### Perlindungan pembayaran yang dipertahankan

- Webhook masih memanggil verifikasi signature Midtrans dan memeriksa nominal sebelum memproses hasil.
- Status paid tetap difinalisasi di dalam transaksi dengan row payment dikunci; booking dibuat dalam transaksi yang sama.
- Status terminal non-paid hanya dapat diubah dari pending. Respons webhook ketika status telah berubah mengikuti status yang tersimpan, tidak melaporkan update yang gagal sebagai sukses status baru.
- Pembatalan mengecek gateway sebelum menandai dibatalkan dan tetap menolak pembatalan yang sudah terkonfirmasi paid.
- `lepasSesi()` tidak mengosongkan atau menghapus record jadwal. Slot tersedia kembali berdasarkan status payment yang bukan pending.

## Fungsi yang sebelumnya hanya helper/passthrough dan kini aktif

| Fungsi | Kondisi sebelumnya | Kondisi sekarang |
|---|---|---|
| `periksaBatasWaktuPembayaran()` (server) | Dideklarasikan, tetapi endpoint status menghitung expiry inline. | Dipanggil endpoint status untuk menghitung sisa waktu dan memutuskan expiry; status gateway tetap diperiksa sebelum expiry diputuskan. |
| `perbaruiStatusPembayaran()` (server) | Passthrough status atau SQL update berulang inline. | Menulis status dengan syarat status saat ini cocok, menyimpan metadata gateway, dan dipanggil jalur finalisasi, polling, webhook, expiry, dan pembatalan yang relevan. |
| `simpanPesanan()` (server) | Passthrough; insert booking berada inline dalam finalisasi. | Menangani cek idempotensi, insert, fallback kode unik, dan mengembalikan row booking dalam transaksi pemanggil. |
| `lepasSesi()` (server) | Passthrough. | Memastikan payment terkait sudah tidak berstatus pending setelah transisi terminal. Slot tidak dimutasi langsung karena ketersediaan pengunjung berasal dari status payment. |
| `siapkanBuktiPemesanan()` (frontend) | Mengembalikan input tanpa membuat file. | Menghasilkan Blob PNG beserta nama file. |
| `kirimBerkasBukti()` (frontend) | Mengembalikan booking tanpa tindakan. | Mengirim Blob ke mekanisme download browser melalui `downloadBlob()`. |
| `tampilkanPemberitahuanSesiTerisi()` | Mengembalikan string dan tidak digunakan oleh modal. | Membentuk data title/message yang dipakai `handleCellClick()` untuk state modal. |
| `tampilkanPemberitahuanSlotSedangDipesan()` | Mengembalikan string tetapi jalur konflik tidak memanggilnya. | Dipanggil ketika UI menangkap respons konflik, lalu hasilnya ditampilkan oleh komponen yang sudah ada. |

Fungsi yang menjalankan kerja lintas lapisan tidak selalu harus menjadi satu method per lifeline. Contohnya, filter status notifikasi tetap dilakukan melalui query sinkronisasi server, sedangkan daftar kosong/detail yang sudah dimuat tetap menjadi tanggung jawab React. Fungsi passthrough yang hanya akan menduplikasi proses tersebut tidak dibuat aktif secara artifisial.

## Pemeriksaan seluruh 29 Sequence Diagram

Penilaian berikut memisahkan enam perubahan source dari alur lain yang sudah dipetakan pada laporan audit. “Sesuai secara statis” berarti tanggung jawabnya ditemukan pada source atau alur gabungan; bukan bukti pengujian runtime.

| No. | Sequence Diagram | Hasil pemeriksaan source saat ini |
|---:|---|---|
| 1 | SD-UC01-01 — Melihat Informasi Profil Lapangan | Sesuai secara statis; tidak berubah. |
| 2 | SD-UC02-01 — Melihat Informasi Fasilitas Lapangan | Sesuai secara statis; tidak berubah. |
| 3 | SD-UC03-01 — Menghubungi Administrator Melalui WhatsApp | Sesuai secara statis; tidak berubah. |
| 4 | SD-UC04-01 — Pemesanan dan Pembayaran Lapangan | Fungsi status dan simpan booking aktif; keseluruhan payment masih belum diuji runtime. |
| 5 | SD-UC04-02 — Mengganti Pilihan Tanggal atau Sesi | Sesuai pada hasil; pemuatan minggu dan state tanggal/sesi berjalan melalui halaman. Tidak ada endpoint per tanggal. |
| 6 | SD-UC04-03 — Membatalkan Pemesanan Sebelum Pembayaran Terkonfirmasi | Fungsi status dan pengecekan pelepasan hold aktif; gateway/runtime belum diuji. |
| 7 | SD-UC04-04 — Mengunduh Bukti Pemesanan | Rantai siapkan→download aktif; browser belum diuji manual. |
| 8 | SD-UC04-05 — Sesi Sudah Tidak Tersedia | Fungsi pemberitahuan aktif pada cabang modal. |
| 9 | SD-UC04-06 — Data Pemesan Tidak Valid | Validasi input tetap ada pada frontend/backend; tidak berubah. |
| 10 | SD-UC04-07 / 4.E3 — Pembayaran Tidak Terkonfirmasi Sampai Waktu Habis | Pemeriksaan batas waktu, transisi status aman, dan verifikasi hold aktif secara statis; diagram ini berasal dari gambar pengguna dan tidak terdapat sebagai header pada PDF. |
| 11 | SD-UC05-01 — Mengelola Data Member | Alur tambah, duplikat, transaksi, dan relasi jadwal masih didukung source; suite route member lulus. |
| 12 | SD-UC05-02 — Membatalkan Pengisian Data Member | Pembatalan form tetap berupa state UI; tidak mengirim perubahan member. |
| 13 | SD-UC05-03 — Menonaktifkan Member | Alur status dan relasi jadwal tetap ada; tidak diubah dalam pekerjaan ini. |
| 14 | SD-UC05-04 — Mencari Member | Search melalui API dan query tetap tersedia; tidak diubah. |
| 15 | SD-UC05-05 — Mengaktifkan Kembali Member | Aktivasi member tetap tersedia; tidak diubah. |
| 16 | SD-UC05-06 — Data Wajib Belum Lengkap | Validasi form/route tetap tersedia; tidak diubah. |
| 17 | SD-UC05-07 — Data Member Duplikat | Normalisasi dan konflik data tetap tersedia; tes route member terkait lulus. |
| 18 | SD-UC05-08 — Member Tidak Ditemukan | Penanganan hasil kosong/error tetap tersedia; tidak diubah. |
| 19 | SD-UC06-01 — Mengelola Jadwal Penyewaan Lapangan | Simpan slot, validasi, row lock, booking aktif, dan payment pending ada pada alur admin; tidak diubah. |
| 20 | SD-UC06-02 — Membatalkan Perubahan Jadwal | Batal form tetap membuang state lokal; tidak memerlukan penyimpanan backend. |
| 21 | SD-UC06-03 — Melihat Detail Pemesanan Pengunjung | Detail berasal dari response jadwal yang sudah dimuat lalu disajikan drawer; tidak ada GET detail terpisah. |
| 22 | SD-UC06-04 — Membatalkan Pemesanan Pengunjung | Request pembatalan server, status/catatan dan response tetap tersedia; tidak berubah. |
| 23 | SD-UC06-05 — Data Jadwal Belum Lengkap | Validasi member kosong pada form dan route tetap ada; tidak diubah. |
| 24 | SD-UC06-06 — Slot Bentrok dengan Pemesanan | Pemeriksaan konflik server dan pemanggilan fungsi pemberitahuan UI aktif; runtime khusus belum dilakukan. |
| 25 | SD-UC07-01 — Mencatat dan Memperbarui Status Pembayaran Member | Update status member melalui route tetap tersedia; tidak diubah. |
| 26 | SD-UC07-02 — Membatalkan Pembaruan Status Pembayaran | Batal edit tetap menutup state tanpa update status; tidak diubah. |
| 27 | SD-UC08-01 — Melihat Notifikasi Pengingat Pembayaran Member | Sinkronisasi dan query status unpaid/late berada di backend; helper predicate frontend tidak perlu memicu duplikasi. |
| 28 | SD-UC08-02 — Tidak Ada Member yang Perlu Diingatkan | Response kosong menghasilkan empty state; tidak diubah. |
| 29 | SD-UC08-03 — Notifikasi Hilang Setelah Lunas | Update pembayaran menghapus notifikasi terkait di backend; cakupan delete tetap per payment. |

Diagram 4.E3 perlu digabungkan ke PDF resmi untuk menjadikan berkas PDF itu sendiri berisi seluruh 29 diagram. Tidak ada PDF yang diedit dalam pekerjaan ini.

## File source yang diubah oleh pekerjaan ini

| File | Perubahan |
|---|---|
| `server/src/routes/public.ts` | Implementasi status payment, penyimpanan booking, pengecekan hold, dan pemanggilan pemeriksaan batas waktu. |
| `src/pages/public/PembayaranBerhasilPage.tsx` | Rantai pembuatan file dan download browser. |
| `src/pages/public/JadwalLapanganPage.tsx` | Pemanggilan fungsi pemberitahuan sesi tidak tersedia. |
| `src/pages/admin/AdminJadwalPage.tsx` | Pemanggilan fungsi pemberitahuan konflik pada respons server. |
| `server/src/routes/publicPayments.test.ts` | Empat tes unit baru untuk update payment guarded, status terminal, release hold, dan save booking di transaksi pemanggil. |

Keempat file source utama telah memiliki perubahan sebelum pekerjaan ini (terlihat dalam `git status` awal), jadi diff working tree juga memuat perubahan terdahulu yang tidak boleh dianggap seluruhnya berasal dari pekerjaan ini. Perubahan terdahulu dipertahankan. Tidak ada file diagram, skenario, database, `.env`, atau konfigurasi yang sengaja diubah.

## Build, tipe, dan tes

| Pemeriksaan | Hasil |
|---|---|
| Frontend TypeScript `npx tsc --noEmit` | Lulus. |
| Backend TypeScript `npx tsc -p tsconfig.json --noEmit` | Lulus. |
| Frontend production build | Lulus ke folder sementara `%TEMP%`; tidak menimpa `dist` proyek. |
| Backend TypeScript build | Lulus ke folder sementara `%TEMP%`; tidak menimpa `server/dist` proyek. |
| Tes backend terdaftar (`npm test`) | 19 lulus, 0 gagal. Route test memakai listener lokal dan mock; database development tidak disentuh. |
| Tes unit payment tambahan `publicPayments.test.ts` | 4 lulus, 0 gagal. Menggunakan query mock, bukan PostgreSQL runtime. |
| Tes bukti pemesanan/QR browser | Belum dilakukan di browser. |
| Alur Midtrans sandbox end-to-end dan timeout real | Belum dilakukan. |
| Uji database development atau data baru | Tidak dilakukan. |

## Batas verifikasi dan kesimpulan

- Kesesuaian nama dan tanggung jawab 29 alur telah direkonsiliasi secara statis menggunakan inventaris audit serta pemeriksaan source saat ini. Enam prioritas kini memiliki jalur pemanggilan aktif sesuai tanggung jawab yang ditunjukkan Sequence Diagram.
- Pada sejumlah pesan nonprioritas, satu tanggung jawab tetap tersebar pada query, route, payload yang sudah dimuat, atau state/JSX React. Itu dijelaskan sebagai pembagian tanggung jawab; tidak dibuat helper duplikat.
- Unit test menguji helper payment yang baru/diubah dengan mock. Tes ini tidak membuktikan SQL berperilaku benar terhadap PostgreSQL, integrasi Midtrans nyata, atau tampilan browser.
- Status: **29 diagram sesuai pada tingkat tanggung jawab berdasarkan pemeriksaan source statis; 0 diagram dinyatakan lulus runtime end-to-end.** UC-04, khususnya callback, timeout, cancel race, dan finalisasi booking, masih memerlukan uji integrasi terkontrol.
- Tidak ada commit atau push.
