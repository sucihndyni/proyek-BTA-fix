# Laporan Penyelarasan Source Code dengan Sequence Diagram Final

## Ringkasan

Audit dilakukan terhadap 28 diagram UC-01 sampai UC-08 beserta alternatif dan pengecualiannya. Alur utama aplikasi umumnya sudah tersedia di komponen React, service HTTP, route backend, SQL, dan Midtrans. Beberapa pesan diagram memakai nama helper yang tidak menjadi pemanggilan aktif; untuk alur yang sama, kerja nyata berlangsung di handler, request service, SQL route, atau render JSX.

Dua perbaikan kecil diterapkan pada UC-05 dan UC-06. UC-05 kini memakai `periksaKeunikanData()` pada jalur simpan, membandingkan nomor kontak dengan normalisasi digit yang sama seperti pemeriksaan awal, memetakan konflik unique database ke HTTP 409, dan menjalankan INSERT melalui `simpanMember()` yang kini benar-benar menyimpan melalui client transaksi. UC-06 kini memakai `periksaBentrok()` untuk menggabungkan hasil pemeriksaan booking aktif dan pembayaran pending sebelum route menolak perubahan.

Tidak ditemukan pemblokir kritis yang tersisa pada pemeriksaan statis dan build. UC-04 memiliki perbedaan urutan internal saat hold dan charge Midtrans; urutan itu dipertahankan karena proses aktual menahan row jadwal dalam transaksi sebelum charge, kemudian menyimpan hold pending setelah charge berhasil. Memindahkan penyimpanan hold ke sebelum gateway memerlukan perubahan kompensasi saat charge gagal dan tidak dilakukan tanpa kebutuhan yang lebih jelas.

## Acuan dan batas pemeriksaan

- `D:\Suci\RPLBO KEL 1\Laporan-Fix\Sequence_Diagram_Tim_1_Final.pdf`
- `D:\Suci\RPLBO KEL 1\Laporan-Fix\Skenario_Use_Case_Tim_1_Final.pdf`
- `C:\Users\suci2\Downloads\Rangkuman_Fungsi_Sequence_Diagram_Revisi_v4.pdf`
- Laporan audit, laporan perbaikan UC-05.01, dan laporan runtime UC-05.01 di `docs/`.
- Source halaman publik/admin, service frontend, route backend, Midtrans service, dan `database/schema.sql`.

Skenario use case dan urutan diagram UC-05.01 dibaca dan dibandingkan. Build dibuat ke direktori sementara di luar repository supaya output `dist/` yang telah berubah sebelumnya tidak tertimpa. Tidak ada diagram, skenario, schema, `.env`, atau data database yang diubah dalam pekerjaan ini. Workspace mempunyai perubahan yang telah ada sebelum audit ini; perubahan tersebut dipertahankan.

## Daftar temuan per diagram

Prioritas: **Kritis** berarti alur utama gagal; **Tinggi** berarti proses penting tidak sesuai; **Sedang** berarti hasil berjalan tetapi terdapat perbedaan proses/komunikasi yang perlu dipahami; **Rendah** berarti pemetaan helper/nama/penyajian berbeda tanpa dampak pada hasil bisnis.

| No. | Diagram | Ketidaksesuaian atau kondisi | File/lokasi implementasi | Perbaikan atau rekomendasi | Prioritas |
|---:|---|---|---|---|---|
| 1 | SD-UC01-01 Profil Lapangan | Data profil benar ditampilkan, tetapi diambil bersama bootstrap, bukan request khusus ke lifeline profil. | `src/App.tsx`, `src/services/publicApi.ts:fetchPublicBootstrap/ambilProfil`, `server/src/routes/public.ts:/bootstrap`, `src/pages/public/ProfilLapanganPage.tsx` | Tidak perlu perubahan kode; bootstrap memasok data yang dibutuhkan. Diagram menggambarkan pemisahan objek lebih rinci daripada request runtime. | Rendah |
| 2 | SD-UC02-01 Fasilitas Lapangan | Fasilitas juga diambil bersama bootstrap, bukan request tersendiri. | `src/services/publicApi.ts:ambilFasilitas`, `server/src/routes/public.ts:/bootstrap`, `src/pages/public/FasilitasLapanganPage.tsx` | Tidak perlu perubahan kode; data dan tampilan tersedia. | Rendah |
| 3 | SD-UC03-01 Hubungi Administrator melalui WhatsApp | Tautan divalidasi, diambil, dan dibuka melalui fungsi service aktif. | `src/services/publicApi.ts:periksaTautan/ambilTautan/arahkanKeWhatsApp/hubungiAdministrator`; `BerandaPage.tsx`, `JadwalLapanganPage.tsx` | Sudah sesuai secara perilaku; tidak diubah. | — |
| 4 | SD-UC04-01 Pemesanan dan Pembayaran Lapangan | Label `mintaPembayaranQRIS()` tidak ada sebagai operasi aktif. Route memanggil Midtrans `createMidtransQrisCharge()`. Jadwal dikunci dalam transaksi sebelum charge; row pembayaran pending persisten ditulis setelah charge berhasil. Konfirmasi dapat datang melalui webhook atau polling. | `src/services/publicApi.ts:createQrisPayment/fetchPaymentStatus`, `server/src/routes/public.ts:POST /pembayaran`, `/midtrans/webhook`, `GET /pembayaran/:orderId/status`, `finalizePaidTransaction`, `server/src/services/midtrans.ts` | Tidak perlu mengubah alur gateway yang sudah berfungsi. Diagram perlu dibaca sebagai proses QRIS Midtrans, dengan pembaruan/finalisasi nyata di handler dan `finalizePaidTransaction()`. Hold database dan charge eksternal tidak membentuk satu transaksi atomik; urutan ini dipertahankan untuk menghindari perubahan bisnis/kompensasi gateway yang tidak diminta. | Sedang |
| 5 | SD-UC04-02 Ganti Pilihan Tanggal atau Sesi | Tanggal dipilih dari jadwal mingguan yang telah dimuat; klik slot dan ringkasan dikelola state React, bukan request ulang untuk setiap tanggal. | `src/pages/public/JadwalLapanganPage.tsx`, `src/services/publicApi.ts:fetchPublicSchedule/ambilJadwalTanggal/pilihSesi` | Tidak perlu perubahan; data UI tetap sesuai hasil jadwal server. | Rendah |
| 6 | SD-UC04-03 Batalkan sebelum pembayaran terkonfirmasi | Pembatalan memeriksa status Midtrans dan memperbarui pembayaran; ketersediaan slot diturunkan dari status pembayaran, bukan fungsi pelepas terpisah. | `src/pages/public/PembayaranQrisPage.tsx`, `server/src/routes/public.ts:POST /pembayaran/:orderId/batalkan` | Tidak perlu perubahan; pembatalan dan pembukaan slot ditangani route/query status. | Rendah |
| 7 | SD-UC04-04 Unduh Bukti Pemesanan | Bukti PNG disiapkan dan diunduh di browser, bukan dikirim ke server. Helper `kirimBerkasBukti()` bukan upload aktif. | `src/pages/public/PembayaranBerhasilPage.tsx:unduhBuktiPemesanan/siapkanBuktiPemesanan/kirimBerkasBukti` | Tidak perlu perubahan kode; tidak ada kebutuhan penyimpanan bukti di backend pada alur ini. | Rendah |
| 8 | SD-UC04-05 Sesi Tidak Tersedia | Konflik aktual berasal dari validasi server dan ditampilkan sebagai modal dengan tombol untuk kembali memilih sesi. Helper bernama `tampilkanPemberitahuanSesiTerisi()` bukan pemilik modal. | `src/pages/public/DataPemesanPage.tsx`, `server/src/routes/public.ts:POST /pembayaran` | Tidak perlu perubahan; konflik race tetap dicek backend sebelum charge. | Rendah |
| 9 | SD-UC04-06 Data Pemesan Tidak Valid | Validasi lokal dan server nyata; teks error dirender komponen, bukan helper pesan di route. | `src/pages/public/DataPemesanPage.tsx`, `src/services/publicApi.ts:validasiDataPemesan`, `server/src/routes/public.ts` | Sudah sesuai secara perilaku; tidak diubah. | Rendah |
| 10 | SD-UC05-01 Tambah/Mengelola Data Member | Sebelumnya ekspor UI `simpanDataMember` rusak. Perbaikan sebelumnya memulihkan ekspor; audit ini memindahkan INSERT aktual ke `simpanMember()` server dan route memanggilnya. | `src/pages/admin/AdminDataMemberPage.tsx:handleSubmitForm`, `src/services/adminApi.ts:simpanDataMember/createAdminMember`, `server/src/routes/admin.ts:POST /members/simpanMember` | Diterapkan: `simpanMember()` sekarang melakukan INSERT dengan client transaksi; route tetap mengelola validasi, relasi jadwal, tagihan, notifikasi, commit/rollback, dan respons. | — |
| 11 | SD-UC05-A1 Batalkan Pengisian | Batal menutup form dan mengembalikan daftar yang sudah ada di state; tidak mengirim GET baru seperti pesan helper di diagram. | `src/pages/admin/AdminDataMemberPage.tsx:closeForm`; `src/services/adminApi.ts:batalkanPengisian` | Tidak perlu request ulang karena tidak ada data tersimpan dan daftar lama tetap tersedia. Helper passthrough tidak menjadi pemanggilan aktif. | Rendah |
| 12 | SD-UC05-A2 Nonaktifkan Member | Status diubah backend; pembayaran tetap disimpan; jadwal member dilepas; daftar mengurutkan nonaktif di akhir. | `AdminDataMemberPage.tsx:handleConfirmToggleStatus`, `server/src/routes/admin.ts:PATCH /members/:id/status`, GET `/members` | Sudah sesuai secara perilaku; tidak diubah. | — |
| 13 | SD-UC05-A3 Cari Member | Search melakukan request/filter dan hasil dirender. Pemberitahuan kosong memakai empty state UI, bukan fungsi helper bernama di diagram. | `AdminDataMemberPage.tsx:loadMembers`, `src/services/adminApi.ts:cariDataMember`, `server/src/routes/admin.ts:GET /members` | Tidak perlu perubahan fungsional. | Rendah |
| 14 | SD-UC05-A4 Aktifkan Kembali Member | PATCH status dan reload daftar aktif bekerja; riwayat pembayaran tidak dihapus. Dialog berada di JSX langsung. | `AdminDataMemberPage.tsx:handleConfirmToggleStatus`, `src/services/adminApi.ts:aktifkanMember`, route PATCH status | Sudah sesuai secara perilaku; tidak diubah. | Rendah |
| 15 | SD-UC05-E1 Data Wajib Belum Lengkap | Form berhenti sebelum request dan menandai field; backend mengulang validasi. | `AdminDataMemberPage.tsx:handleSubmitForm`, `server/src/routes/admin.ts:periksaKelengkapanData/POST /members` | Sudah sesuai; tidak diubah. | — |
| 16 | SD-UC05-E2 Data Member Duplikat | Pemeriksaan awal menormalkan kontak menjadi digit, sedangkan query POST sebelumnya membandingkan string mentah; jika format berbeda, konflik bisa salah ditangani. | `server/src/routes/admin.ts:GET /members/duplicate-check`, `periksaKeunikanData`, `POST /members`; `src/services/adminApi.ts:requestJson` | Diterapkan: POST kini menyamakan normalisasi nama/kontak, menggunakan `periksaKeunikanData()`, menampilkan field duplikat yang benar, dan mengembalikan 409 untuk unique constraint nama/kontak saat terjadi race. | Sedang |
| 17 | SD-UC05-E3 Member Tidak Ditemukan | Hasil kosong dan tombol menampilkan semua member dirender langsung oleh UI; helper nama diagram bukan handler aktif. | `AdminDataMemberPage.tsx`, `src/services/adminApi.ts:lihatSemuaMember`, route GET `/members` | Tidak perlu perubahan; hasil search dan pengembalian seluruh daftar berfungsi. | Rendah |
| 18 | SD-UC06-01 Mengelola Jadwal | Route memeriksa booking aktif dan pembayaran pending sebelum UPDATE, tetapi helper `periksaBentrok()` sebelumnya tidak dipakai. | `AdminJadwalPage.tsx:handleSaveMemberSlot`, `src/services/adminApi.ts:simpanSlot`, `server/src/routes/admin.ts:PUT /jadwal/:idJadwal` | Diterapkan: hasil kedua query kini diteruskan ke `periksaBentrok()`; penolakan konflik dan transaksi DB tidak berubah. | Sedang |
| 19 | SD-UC06-A1 Batalkan Perubahan Jadwal | Batal menutup drawer/state; tidak melakukan fetch jadwal karena DB belum berubah. | `AdminJadwalPage.tsx:closeDrawer`, `src/services/adminApi.ts:batalkanPerubahan` | Tidak perlu GET; data minggu yang sudah tampil tetap benar. | Rendah |
| 20 | SD-UC06-A2 Lihat Detail Pemesanan Pengunjung | Detail pemesan sudah termuat dalam respons jadwal mingguan; klik slot tidak mengirim request detail terpisah. Menutup drawer tidak memuat ulang. | `server/src/routes/admin.ts:GET /jadwal`, `AdminJadwalPage.tsx` drawer detail | Tidak perlu request tambahan karena data nama/kontak sudah tersedia; tidak diubah. | Rendah |
| 21 | SD-UC06-A3 Batalkan Pemesanan Pengunjung | Catatan pembatalan opsional; route menyimpan status/waktu/catatan dan reload jadwal. | `AdminJadwalPage.tsx:handleConfirmCancelVisit`, `src/services/adminApi.ts:batalkanPesanan`, `server/src/routes/admin.ts:POST /pemesanan/:id/batalkan` | Sesuai; tidak diubah. | — |
| 22 | SD-UC06-E1 Data Jadwal Belum Lengkap | UI mencegah submit tanpa member; backend menerima validasi status/ID dan menolak input invalid. | `AdminJadwalPage.tsx:handleSaveMemberSlot`, `server/src/routes/admin.ts:PUT /jadwal/:idJadwal` | Sesuai secara perilaku; tidak diubah. | — |
| 23 | SD-UC06-E2 Slot Bentrok | Konflik menghasilkan HTTP 409 dan UI menampilkan pesan; tidak ada reload pada konflik karena DB tidak berubah. Slot pending pengunjung tetap menjadi sumber status jadwal. | `server/src/routes/admin.ts:PUT /jadwal/:idJadwal`, `AdminJadwalPage.tsx:handleSaveMemberSlot` | Tidak perlu reload saat konflik. Batal menutup form dan jadwal berikutnya dimuat/ditampilkan oleh halaman. | Rendah |
| 24 | SD-UC07-01 Perbarui Status Pembayaran Member | Frontend mengirim PUT, route menyimpan status/bukti/catatan dalam transaksi, menyesuaikan notifikasi, lalu UI memuat ulang. Toast aktual dipersonalisasi. | `AdminPembayaranMemberPage.tsx:handleSaveStatus`, `src/services/adminApi.ts:simpanStatusPembayaran`, `server/src/routes/admin.ts:PUT /pembayaran-member/:id` | Sudah sesuai secara perilaku; helper teks toast generik tidak menjadi operasi DB. | — |
| 25 | SD-UC07-A1 Batalkan Pembaruan Status | Batal hanya menutup drawer sebelum request; DB belum berubah, jadi tidak perlu request memulihkan status. | `AdminPembayaranMemberPage.tsx:closeDrawer`, `src/services/adminApi.ts:batalkanPembaruan` | Sesuai; tidak diubah. | Rendah |
| 26 | SD-UC08-01 Lihat Notifikasi | GET notifikasi menjalankan `syncMissingNotifications()` lalu mengambil notifikasi dari invoice belum/terlambat membayar. UI mengarahkan admin ke pembayaran terkait. | `server/src/routes/admin.ts:syncMissingNotifications/GET /notifikasi`, `AdminNotifikasiPage.tsx` | Sudah sesuai secara perilaku. Helper `simpanNotifikasi()`/`periksaStatusPembayaran()` passthrough bukan operasi aktif. | — |
| 27 | SD-UC08-A1 Tidak Ada Notifikasi | Empty state ditampilkan langsung oleh komponen bila hasil GET kosong. | `AdminNotifikasiPage.tsx` | Sudah sesuai secara hasil; helper teks di diagram tidak mengendalikan JSX. | Rendah |
| 28 | SD-UC08-A2 Notifikasi Hilang Setelah Lunas | Saat satu invoice lunas, notifikasi dengan ID pembayaran member itu yang dihapus; invoice lain tetap ada. | `server/src/routes/admin.ts:PUT /pembayaran-member/:id`, `AdminPembayaranMemberPage.tsx` | Sudah sesuai; tidak diubah. | — |

## Perubahan source

| Berkas | Perubahan dalam pekerjaan ini |
|---|---|
| `server/src/routes/admin.ts` | Normalisasi nama/kontak pada pengecekan duplikat POST; pemakaian `periksaKeunikanData()` di jalur aktif; respons 409 untuk constraint unik member; `simpanMember()` menjalankan INSERT real dan dipanggil route; `periksaBentrok()` menjadi keputusan konflik aktif. Berkas ini sudah berstatus modified sebelum pekerjaan audit ini; perubahan sebelumnya dipertahankan. |
| `tests/adminApi.test.ts` | Tes kontrak POST `simpanDataMember`, respons duplikat, normalisasi uniqueness, pemeriksaan bentrok, dan INSERT melalui `simpanMember()`. |
| `docs/laporan-penyelarasan-source-code-sequence-diagram-final.md` | Laporan baru audit, implementasi, pengujian dan batas verifikasi. |

Tidak ada perubahan pada `src/services/adminApi.ts`, source UC lain, database, schema, konfigurasi, file `.env`, diagram, atau skenario dalam pekerjaan audit ini. Source UC-05 sebelumnya sudah memiliki perbaikan ekspor `simpanDataMember` dari pekerjaan terdahulu.

## Pemeriksaan dan pengujian

| Pemeriksaan | Hasil |
|---|---|
| `npx tsc -p tsconfig.json --noEmit --pretty false` | Lolos |
| `npx tsc -p server/tsconfig.json --noEmit --pretty false` | Lolos |
| Build frontend Vite ke direktori temporary | Lolos; tidak menimpa `dist/` repository |
| Build backend TypeScript ke direktori temporary | Lolos; tidak menimpa `server/dist/` repository |
| Tes penyelarasan `npx tsx --test tests/adminApi.test.ts` | 5/5 lolos |
| Test server yang tersedia `npm test --prefix server` | 12/12 lolos |
| HTTP runtime | Frontend 200; API health OK; PostgreSQL connected |

Tes penyelarasan service menggunakan fetch mock dan fake query client; tes tersebut tidak membuat data PostgreSQL. Test yang tersedia tidak menjalankan seluruh alur administrator terhadap database development. Tidak ada pengujian lintas semua 28 diagram melalui browser atau Midtrans live/sandbox pada pekerjaan ini.

## Sisa batas verifikasi dan keputusan

- UC-04 membutuhkan callback Midtrans yang terdaftar pada dashboard untuk membuktikan webhook end-to-end; konfigurasi eksternal itu tidak dapat dibuktikan oleh source. Polling/status endpoint dan fungsi finalisasi sudah ada.
- Skenario UI admin yang memerlukan sesi login dan data runtime tidak disimulasikan dalam pekerjaan ini. Test HTTP session yang tersedia memakai server test dengan query mock.
- Pada UC-01/02 dan sejumlah alternatif, diagram memisahkan helper/objek yang implementasi gabungkan ke bootstrap, handler React, atau respons jadwal yang sudah dimuat. Tidak ada perubahan kode yang diperlukan untuk memaksa request tambahan.
- Banyak helper passthrough yang tidak dipanggil tetap ada di source lama. Proses bisnis pada diagram berjalan melalui handler/API/SQL aktif yang dirujuk di tabel; helper pasif itu tidak diperlakukan sebagai bukti implementasi.
- Sequence Diagram, skenario Use Case, atau aturan bisnis eksternal tidak diubah. Jika tuntutan “sesuai” berarti nama pemanggilan dan tiap lifeline harus identik secara literal, diagram saat ini masih memiliki beberapa label yang tidak mewakili panggilan runtime satu-ke-satu; tugas ini mempertahankan diagram sesuai instruksi.

## Kesimpulan

Alur bisnis UC-01 sampai UC-08 secara umum terimplementasi melalui jalur runtime yang ada. Dua penyelarasan source dengan dampak nyata pada UC-05 dan UC-06 telah dilakukan, dan pemeriksaan TypeScript, build sementara, serta tes otomatis yang tersedia semuanya lolos. Tidak ada klaim bahwa semua alur alternatif sudah diuji secara fungsional. Implementasi dinilai **sesuai secara perilaku dengan beberapa perbedaan pemetaan fungsi/lifeline**, bukan identik secara literal pada setiap pesan diagram.
