# Audit Penamaan Fungsi terhadap Sequence Diagram Final BTA

Tanggal pemeriksaan: 21 Desember 2026

## Ruang lingkup dan batas bukti

Audit ini bersifat baca-saja terhadap source. Satu-satunya artefak yang dibuat adalah laporan ini. Source, PDF, skenario, database, konfigurasi, dan data tidak diubah.

Acuan utama nama pesan adalah `Sequence_Diagram_Tim_1_Final(revisi).pdf`; daftar fungsi tambahan berasal dari `Rangkuman_Fungsi_Sequence_Diagram_Revisi_v4.pdf`. Cakupan 29 diagram sesuai inventaris terdahulu: 28 diagram tersedia di PDF final dan SD-UC04-07/UC04.E3 berasal dari gambar yang diberikan pengguna. PDF skenario final serta pemetaan terdahulu dipakai untuk memahami konteks proses, bukan sebagai pengganti pemeriksaan source terbaru.

Berkas pemetaan yang ditemukan ialah `docs/pemetaan-fungsi-source-code-per-skenario-pengujian.md` (bukan nama persis alternatif yang disebut pengguna). Dokumen tersebut memetakan seluruh 29 skenario secara terpisah, lengkap dengan pesan sequence, implementasi aktual, lokasi, dan status pemanggilan. `docs/hasil-penyelarasan-final-110-fungsi.md` serta `docs/audit-kesesuaian-source-use-case-specification.md` dipakai sebagai indeks awal; lokasi dan pemanggilan kandidat rename diperiksa ulang pada source.

**Batas penting:** Rangkuman v4 memuat 110 nama unik, sedangkan diagram mengulang beberapa pesan di beberapa diagram. Angka 110 adalah jumlah nama unik, bukan jumlah seluruh kemunculan pesan. Karena PDF dan gambar UC04.E3 dibaca bersama dengan pemetaan 29 skenario, tabel pemetaan lengkap disertakan sebagai lampiran di bagian akhir.

## Ringkasan hasil

| Kategori | Jumlah nama unik | Catatan |
|---|---:|---|
| NAMA SAMA | 43 | Nama persis ada dan alur statis terdahulu menemukan pemanggilan/tanggung jawab relevan. Ini bukan klaim runtime. |
| PERLU DIGANTI KE BAHASA INDONESIA | 2 | Dua fungsi backend berbahasa Inggris adalah pelaksana langsung tanggung jawab pesan Indonesia dan punya callsite nyata. Rekomendasi rename perlu mencakup semua import, pemanggilan, dan tes. |
| NAMA BERBEDA TETAPI SUDAH SETARA | 35 | Dari 37 nama berbeda pada inventaris lama, dua dipisahkan ke kategori rename karena keduanya punya deklarasi bernama dan pemanggilan langsung. Sisanya berupa wrapper, operasi route/SQL, atau implementasi React yang sudah melaksanakan tanggung jawab. |
| TIDAK DITEMUKAN | 0 | Tidak ada tanggung jawab utama yang dinyatakan hilang pada audit 110 fungsi; beberapa pesan tampilan berupa React dan ditangani terpisah. |
| PERLU PEMERIKSAAN LEBIH LANJUT | 1 | Efek rekonsiliasi expired payment di endpoint baca jadwal publik tidak tercermin sebagai fungsi terpisah dalam diagram. Ini isu batas tanggung jawab, bukan sekadar bahasa nama. |
| TIDAK DIPERLUKAN SEBAGAI FUNGSI TERPISAH (dipetakan dalam kelompok nama berbeda/setara) | 29 | Pesan tampilan/interaksi direpresentasikan oleh JSX, state, atau event handler. Tidak perlu membuat metode baru hanya untuk nama diagram. |
| **Total fungsi unik** | **110** | Kategori saling lepas setelah dua rekomendasi rename dipisahkan dari kelompok setara. |

Angka kategori mengikuti rekonsiliasi tabel 110 nama pada audit sebelumnya: 43 nama sama, 37 nama berbeda/setara, 29 representasi yang tidak membutuhkan fungsi terpisah, dan 1 tanggung jawab/efek samping perlu diperiksa. Dua dari 37 nama berbeda/setara dipisahkan menjadi rekomendasi rename, sehingga jumlah akhir adalah 43 + 35 + 2 + 29 + 1 = 110. Angka 29 dihitung sebagai kelompok tersendiri untuk total, bukan digandakan di dalam 35.

## Fungsi yang direkomendasikan untuk rename

Tabel ini hanya memuat fungsi yang (a) mempunyai deklarasi bernama berbahasa Inggris, (b) dipanggil dalam alur yang dimaksud, dan (c) tanggung jawab intinya sama dengan pesan Indonesia. Nama baru ditulis persis mengikuti Sequence Diagram. Audit tidak menerapkan rename.

| No. | Use Case | Skenario | Nama Fungsi di Sequence Diagram | Nama Fungsi Saat Ini | Lokasi Deklarasi | Lokasi Pemanggilan | Rekomendasi Nama Baru | Alasan |
|---:|---|---|---|---|---|---|---|---|
| 1 | UC-04 | Pemesanan utama, permintaan charge QRIS (SD-UC04-01; pesan yang sama berada dalam alur pembayaran terkait) | `mintaPembayaranQRIS()` | `createMidtransQrisCharge()` | `server/src/services/midtrans.ts:118` | `server/src/routes/public.ts:743`; route POST pembayaran memanggil service ini setelah pemeriksaan payload dan sesi | `mintaPembayaranQRIS` | Service membuat charge QRIS Midtrans dan menghasilkan detail QRIS. Nama aktual Inggris, sedangkan pesan diagram mengungkap tanggung jawab berbahasa Indonesia. Rename perlu menyesuaikan import, pemanggilan, dan tes service; bukan menambah fungsi duplikat. Orkestrasi validasi/lock/insert tetap tanggung jawab route. |
| 2 | UC-04 | Callback konfirmasi pembayaran (SD-UC04-01 dan jalur callback pembayaran) | `verifikasiKonfirmasiPembayaran()` | `verifyMidtransSignature()` | `server/src/services/midtrans.ts:236` | `server/src/routes/public.ts:830`; pemanggilan terjadi setelah route menerima callback Midtrans | `verifikasiKonfirmasiPembayaran` | Service memvalidasi signature callback sebelum status pembayaran diproses. Nama aktual Inggris dan tanggung jawab keamanan cocok. Rename perlu memperbarui import/callsite dan tes service. Jangan menyamakan fungsi ini dengan keseluruhan penerimaan callback atau perubahan status pembayaran. |

Nomor diagram/pesan di atas merujuk inventaris final. Nomor urut pesan persis pada diagram UC04 dapat berbeda antar skenario; sebelum implementasi rename, cocokkan penempatan tiap nama terhadap halaman PDF/gambar final agar tidak menyiratkan fungsi tersebut berjalan di skenario yang tidak memanggilnya.

### Kandidat yang sengaja tidak direkomendasikan rename

- `fetchPublicSchedule()` adalah helper Inggris internal, tetapi fungsi publik `lihatJadwalLapangan()`/`ambilJadwalMingguan()` dan wrapper terkait sudah menjadi batas panggilan Indonesia yang digunakan halaman. Rename helper tidak diperlukan untuk memenuhi nama pesan pada lifeline.
- `syncMissingNotifications()` menjalankan rangkaian pemilihan, insert, dan sinkronisasi saat endpoint notifikasi/dashboard dimuat. Menamainya hanya `simpanNotifikasi()` atau `identifikasiMemberPerluDiingatkan()` akan mempersempit nama untuk proses yang lebih luas; tidak ada alasan membuat fungsi baru hanya demi nama.
- Handler React seperti `handleSubmit`, `handleConfirmCancel`, `openSlotDrawer`, `closeDrawer`, `loadMembers`, `loadPayments`, dan `loadNotifikasi` terlibat pada aksi UI. Pesan diagram yang menyatakan tampilan/aksi sering direpresentasikan oleh React state, JSX, atau service Indonesia yang dipanggil handler. Tidak semua handler internal harus dinamai sama dengan pesan konseptual.
- `createQrisPayment()` adalah service frontend untuk mengirim request ke backend, bukan service Midtrans yang membuat charge; menamainya `mintaPembayaranQRIS()` akan menyatukan dua tanggung jawab/lapisan yang berbeda.
- Pesan `terimaKonfirmasiPembayaran()` ditangani oleh route callback Express, sedangkan `verifyMidtransSignature()` hanya memeriksa signature. Tidak ada nama handler route yang dapat diganti secara langsung tanpa memperkenalkan fungsi bernama baru; rekomendasi tersebut membutuhkan keputusan desain dan bukan kandidat rename langsung dalam tabel.

## Perbedaan nama yang tidak otomatis menuntut perubahan

Inventaris 110 fungsi menunjukkan banyak nama diagram sudah tersedia sebagai adapter/passthrough Indonesia, sementara kerja konkret berlangsung pada helper internal, route, SQL inline, React state/JSX, atau event handler. Contoh yang terlihat pada source:

- `tahanSesi()` dan `buatQRIS()` tersedia sebagai helper route/service (misalnya `server/src/routes/public.ts:128,132` dan `src/services/publicApi.ts:106,112`). Keduanya adalah adapter data; penguncian sesi dan pembuatan charge nyata tetap dilakukan di transaksi route dan service Midtrans.
- `ambilDaftarMember()`, `cariMember()`, `simpanJadwal()`, `lihatDetailPemesanan()`, `tutupDetailPemesanan()`, `ambilDataPembayaran()`, `periksaStatusPembayaran()`, dan `simpanNotifikasi()` ditemukan pada sejumlah modul sebagai adapter/helper. Deklarasi semata bukan bukti proses; route/SQL atau halaman yang menggunakannya menentukan proses aktual.
- `syncMissingNotifications()` pada `server/src/routes/admin.ts:497` dipanggil oleh route GET sekitar baris 661, 750, dan 766. Nama ini tidak sama dengan pesan diagram per langkah karena satu proses internal merangkum beberapa tanggung jawab. Keputusan sebelumnya tetap berlaku: sinkronisasi ketika dashboard/notifikasi dimuat, tanpa scheduler latar belakang.
- Di UC-06, detail pemesanan dikirim bersama payload jadwal dan drawer React menampilkan data. Tidak perlu menambah empat fungsi terpisah hanya untuk meniru `lihatDetailPemesanan()`, `ambilDetailPemesan()`, `tampilkanDetailPemesanan()`, dan `tutupDetailPemesanan()` jika alur yang ada memang menjalankan tanggung jawab tersebut.

## Diagram dan cakupan yang diperiksa

| Use Case | Diagram yang dicakup |
|---|---|
| UC-01 | SD-UC01-01 |
| UC-02 | SD-UC02-01 |
| UC-03 | SD-UC03-01 |
| UC-04 | SD-UC04-01, SD-UC04-02, SD-UC04-03, SD-UC04-04, SD-UC04-05, SD-UC04-06, SD-UC04-07 / UC04.E3 (gambar pengguna) |
| UC-05 | SD-UC05-01 sampai SD-UC05-08 |
| UC-06 | SD-UC06-01 sampai SD-UC06-06 |
| UC-07 | SD-UC07-01 sampai SD-UC07-02 |
| UC-08 | SD-UC08-01 sampai SD-UC08-03 |

Total 29. Lampiran pemetaan di bawah mengulang seluruh 29 skenario dari laporan pemetaan terdahulu agar nama pesan, fungsi aktual, file/baris, dan pemanggilan tersedia dalam satu berkas. Status di lampiran adalah bukti statis; hanya status runtime yang secara eksplisit dicatat dalam laporan runtime yang boleh dianggap bukti eksekusi.

## Rekomendasi akhir

1. Prioritaskan klarifikasi penempatan pesan `mintaPembayaranQRIS()` dan `verifikasiKonfirmasiPembayaran()` di diagram UC-04, lalu rename dua deklarasi/service jika persetujuan implementasi diberikan. Rename harus mempertahankan batas tanggung jawab route, transaksi, verifikasi callback, dan Midtrans.
2. Pertahankan helper bahasa Inggris yang tidak tampil sebagai pesan sequence atau yang sudah berada di belakang API Indonesia; jangan lakukan rename massal berdasarkan pencarian kata.
3. Pertahankan render JSX/state/event handler sebagai representasi tanggung jawab UI apabila diagram tidak mensyaratkan pemanggilan metode terpisah.
4. Periksa kembali nomor baris sebelum pengerjaan kode karena baris dapat bergeser setelah perubahan source. Tidak ada perubahan kode pada audit ini.

## Lampiran — pemetaan seluruh skenario pengujian terhadap pesan dan source

# Pemetaan Fungsi Source Code per Skenario Pengujian BTA

## Ruang lingkup dan cara membaca

Pemetaan membaca Skenario/Use Case Specification final, Sequence Diagram final, Rangkuman Fungsi v4, source terbaru pada `src/` dan `server/src/`, serta laporan audit sebelumnya. Daftar operasional skenario pengujian di proyek diperoleh dari `docs/matriks-pengujian-runtime-29-sequence.md` dan hasil aktual dari `docs/hasil-pengujian-runtime-29-sequence.md`. Pencarian `docs/` tidak menemukan berkas skenario pengujian lain yang terpisah; PDF Skenario Use Case menjadi acuan skenario bisnis.

PDF Sequence Diagram final dipakai bersama gambar SD-UC04-07/UC04.E3 yang diberikan pengguna dan tercatat pada audit terdahulu: 28 diagram di PDF + 1 gambar = 29 referensi. Pemetaan ini memuat 29 skenario: 8 utama, 13 alternatif, dan 8 error/pengecualian.

Status pada tabel menjelaskan hubungan source secara statis. Label `statis; runtime belum diuji` bukan bukti bahwa alur telah berhasil ketika web digunakan. Jika disebut “SQL inline”, itu berarti route mengeksekusi query langsung; tidak ada repository function tersendiri. Nama Sequence Diagram dan nama source sengaja dicatat terpisah.

**Bukti runtime yang sudah tersedia:** UC-01, UC-02, UC-03 lulus untuk aktivitas yang dicatat. UC-04-06 baru memiliki bukti backend parsial berupa POST payload kosong → HTTP 400; validasi UI belum diuji. Skenario UC-04 lain dan UC-05–UC-08 belum diuji runtime/terhalang. Detail batas dan perlindungan data ada pada laporan runtime.

## UC-01 — Profil Lapangan

### UC-01 utama — Melihat Informasi Profil Lapangan (SD-UC01-01)

| No. | Urutan proses | Aktor/objek | Fungsi pada Sequence Diagram | Fungsi aktual pada source code | File dan baris | Status pemanggilan |
|---:|---|---|---|---|---|---|
| 1 | Membuka halaman profil | Pengunjung / React | `lihatProfilLapangan()` | `lihatProfilLapangan()` memilih data bootstrap; route aplikasi merender halaman profil. | `src/App.tsx:85`, `:152` | DIPANGGIL LANGSUNG — statis; runtime terbukti halaman profil dirender. |
| 2 | Mengambil data profil | Halaman / service / backend | `ambilProfil()` | `ambilProfil()` mengambil profil dari bootstrap yang dilayani `GET /api/public/bootstrap`; route membaca profil/fasilitas/layanan dari DB. | `src/services/publicApi.ts:16`; `server/src/routes/public.ts:512-545`; pemanggil `src/App.tsx:91` | DIPANGGIL LANGSUNG — statis dan runtime GET 200. |
| 3 | Menampilkan profil | React | `tampilkanProfilLapangan()` | Komponen `ProfilLapanganPage` merender data hasil bootstrap. | `src/pages/public/ProfilLapanganPage.tsx:9,85` | DIPANGGIL LANGSUNG — statis; runtime H1 “Profil Lapangan” terbukti. |

**Analisis:** urutan tampil halaman → ambil data → render cocok secara statis dengan skenario utama. Tidak ada mutasi DB. Jalur error API/fallback tersedia, tetapi hasil gagal pemuatan bukan bagian runtime yang dilaporkan.

## UC-02 — Fasilitas Lapangan

### UC-02 utama — Melihat Informasi Fasilitas Lapangan (SD-UC02-01)

| No. | Urutan proses | Aktor/objek | Fungsi pada Sequence Diagram | Fungsi aktual pada source code | File dan baris | Status pemanggilan |
|---:|---|---|---|---|---|---|
| 1 | Membuka menu fasilitas | Pengunjung / React | `lihatFasilitasLapangan()` | Route `App` memilih halaman; wrapper halaman mengonsumsi fasilitas bootstrap. | `src/App.tsx:98,111`; `src/pages/public/FasilitasLapanganPage.tsx:77` | DIPANGGIL LANGSUNG — statis; runtime halaman dirender. |
| 2 | Mengambil fasilitas | Service / backend | `ambilFasilitas()` | Service mengambil fasilitas melalui `GET /api/public/bootstrap`; route melakukan SELECT fasilitas aktif. | `src/services/publicApi.ts:22,31`; `server/src/routes/public.ts:512-545` | DIPANGGIL MELALUI FUNGSI LAIN — statis; runtime GET 200. |
| 3 | Menampilkan fasilitas | React | `tampilkanFasilitasLapangan()` | React merender item dari respons bootstrap. | `src/App.tsx:108,155`; `src/pages/public/FasilitasLapanganPage.tsx:22,80` | DIPANGGIL LANGSUNG — statis; runtime H1/fasilitas terbukti. |

**Analisis:** alur baca dan render cocok. Tidak ada fungsi write. Cabang API gagal belum dibuktikan runtime.

## UC-03 — Hubungi Administrator via WhatsApp

### UC-03 utama — Menghubungi Administrator (SD-UC03-01)

| No. | Urutan proses | Aktor/objek | Fungsi pada Sequence Diagram | Fungsi aktual pada source code | File dan baris | Status pemanggilan |
|---:|---|---|---|---|---|---|
| 1 | Klik CTA WhatsApp | Pengunjung / Beranda | `hubungiAdministrator()` | Handler CTA memanggil `hubungiAdministrator(kontak)`. | `src/pages/public/BerandaPage.tsx:159`; fungsi `src/services/publicApi.ts:48` | DIPANGGIL LANGSUNG — statis dan klik CTA terbukti runtime. |
| 2 | Validasi dan mengambil tautan | Service / API bootstrap | `periksaTautan()`, `ambilTautan()` | Validasi URL dan fallback pada service; data kontak berasal dari bootstrap. | `src/services/publicApi.ts:34,38`; `server/src/routes/public.ts:75,82` | DIPANGGIL MELALUI FUNGSI LAIN — statis; host `wa.me` terbukti runtime. |
| 3 | Membuka WhatsApp | Browser eksternal | `arahkanKeWhatsApp()` | `window.open` membuka URL WhatsApp; pesan diketik/dikirim di luar BTA. | `src/services/publicApi.ts:44-49` | DIPANGGIL MELALUI FUNGSI LAIN — navigasi ke host `api.whatsapp.com` terbukti runtime; pesan tidak dikirim. |

**Analisis:** implementasi BTA menyelesaikan navigasi, bukan pengiriman pesan atau balasan administrator. Ini sesuai batas sistem dalam skenario. Runtime membuktikan link terbuka tanpa mengirim pesan.

## UC-04 — Pemesanan dan Pembayaran Lapangan

### UC-04 utama — Pengunjung Melakukan Pemesanan dan Pembayaran (SD-UC04-01)

| No. | Urutan proses | Aktor/objek | Fungsi pada Sequence Diagram | Fungsi aktual pada source code | File dan baris | Status pemanggilan |
|---:|---|---|---|---|---|---|
| 1 | Memuat kalender/jadwal | Pengunjung / jadwal | `lihatJadwalLapangan()`, `ambilJadwalMingguan()` | `JadwalLapanganPage` memanggil alias `lihatJadwalLapangan` → `fetchPublicSchedule`; endpoint `GET /api/public/jadwal` query jadwal, booking, pending. Endpoint juga memanggil rekonsiliasi expiry (catatan tambahan di bawah). | `src/pages/public/JadwalLapanganPage.tsx:34,87-99`; `src/services/publicApi.ts:62,146`; `server/src/routes/public.ts:548-559` | DIPANGGIL LANGSUNG — statis; runtime pemesanan belum diuji. |
| 2 | Memilih sesi dan membuka ringkasan | Pengunjung / React | `pilihSesi()`, `tandaiSesiDipilih()`, `tampilkanRingkasanSlot()` | `handleCellClick` memanggil `pilihSesi()`; state sesi lalu dipakai JSX ringkasan. | `src/pages/public/JadwalLapanganPage.tsx:101-121`; `src/services/publicApi.ts:172-183` | DIPANGGIL LANGSUNG / render melalui state — statis; runtime belum diuji. |
| 3 | Lanjut ke form | Pengunjung / React | `pesanSekarang()`, `tampilkanFormDataPemesan()` | Handler tombol menavigasi dengan selected slot; `DataPemesanPage` merender form. Tidak ada callsite khusus `pesanSekarang()` yang menjadi operasi backend. | `src/pages/public/JadwalLapanganPage.tsx:60` (helper); `src/pages/public/DataPemesanPage.tsx:28,91`; route App | DIPANGGIL MELALUI FUNGSI LAIN — statis; runtime belum diuji. |
| 4 | Validasi dan kirim data pemesan | Pemesan / service | `validasiDataPemesan()`, `kirimDataPemesan()` | Submit menjalankan validasi lalu `kirimDataPemesan()` → `createQrisPayment()` → POST `/api/public/pembayaran`. | `src/pages/public/DataPemesanPage.tsx:43,51-57`; `src/services/publicApi.ts:212,235` | DIPANGGIL LANGSUNG — statis; runtime belum diuji untuk input valid. |
| 5 | Validasi server, kunci slot, cek bentrok, charge | Route / Midtrans / DB | `periksaKetersediaanSesi()`, `tahanSesi()`, `mintaPembayaranQRIS()` | Route POST memvalidasi payload; BEGIN + `SELECT ... FOR UPDATE`, cek booking/pending; memanggil `createMidtransQrisCharge()`, INSERT payment pending/expiry, COMMIT. | `server/src/routes/public.ts:659-800`; `server/src/services/midtrans.ts:118` | DIPANGGIL LANGSUNG/MELALUI FUNGSI LAIN — statis; Midtrans sukses runtime belum diuji. |
| 6 | Tampilkan QRIS dan pantau hasil | Browser / payment route | `tampilkanQRIS()`, `periksaBatasWaktuPembayaran()` | Payment page merender QR; `perbaruiStatusPembayaran()` poll GET `/api/public/pembayaran/:orderId/status`; backend cek gateway/status. | `src/pages/public/PembayaranQrisPage.tsx:97-160`; `src/services/publicApi.ts:271,309`; `server/src/routes/public.ts:952-1074` | DIPANGGIL LANGSUNG — statis; runtime belum diuji. |
| 7 | Callback diverifikasi dan pesanan disimpan | Midtrans / server / DB | `terimaKonfirmasiPembayaran()`, `verifikasiKonfirmasiPembayaran()`, `perbaruiStatusPembayaran()`, `simpanPesanan()` | Webhook route menerima payload, `verifyMidtransSignature()`, update payment/status, lalu finalisasi booking dan insert pesanan dalam transaksi. | `server/src/routes/public.ts:803-949`; `server/src/services/midtrans.ts:236`; `server/src/routes/public.ts:304` | DIPANGGIL MELALUI ROUTE — statis; webhook runtime belum diuji. |
| 8 | Tampilkan hasil berhasil | Browser | `tampilkanPembayaranBerhasil()` | Browser menavigasi ke halaman sukses dan komponen merender data hasil; receipt dapat diunduh terpisah. | `src/pages/public/PembayaranBerhasilPage.tsx:228-269` | DIPANGGIL MELALUI NAVIGASI/RENDER — statis; runtime belum diuji. |

**Analisis:** alur utama secara statis lengkap sampai callback/polling, pembayaran dan pesanan tersimpan; tidak ada bukti runtime untuk payment valid. Fungsi tambahan yang tidak tergambar ialah rekonsiliasi expired payment yang dapat berjalan saat GET jadwal, GET admin jadwal, POST baru, dan PUT jadwal. Pengujian jadwal publik ditahan karena efek ini dapat mengubah transaksi lama.

### UC-04 alternatif A1 — Mengganti Pilihan Tanggal atau Sesi (SD-UC04-02)

| No. | Urutan proses | Aktor/objek | Fungsi pada Sequence Diagram | Fungsi aktual pada source code | File dan baris | Status pemanggilan |
|---:|---|---|---|---|---|---|
| 1 | Pilih tanggal lain | Pengunjung / date picker | `pilihTanggal()` | `handleSelectCalendarDate` memperbarui tanggal/state minggu. Wrapper bernama `pilihTanggal()` tidak menjadi handler UI aktif. | `src/pages/public/JadwalLapanganPage.tsx:148`; helper `src/services/publicApi.ts:165` | DIPANGGIL MELALUI FUNGSI LAIN — statis; runtime belum diuji. |
| 2 | Ambil ulang dan tampilkan jadwal | Halaman / API / route | `ambilJadwalTanggal()`, `perbaruiJadwal()`, `tampilkanJadwal()` | Perubahan state memicu `fetchPublicSchedule`/GET `/api/public/jadwal`; React merender respons. Tidak ada route tanggal terpisah; endpoint menerima weekStart. | `JadwalLapanganPage.tsx:87-99,148`; `publicApi.ts:62`; `public.ts:548` | DIPANGGIL MELALUI FUNGSI LAIN — statis; runtime belum diuji. |
| 3 | Pilih sesi pengganti | Pengunjung / React | `pilihSesi()`, `tandaiSesiDipilih()` | Handler cell memanggil pemilih sesi dan mengubah selected slot; ringkasan dirender dari state. | `JadwalLapanganPage.tsx:101-121`; `publicApi.ts:172-183` | DIPANGGIL LANGSUNG — statis; runtime belum diuji. |

**Analisis:** perpindahan tanggal dilakukan lewat state kalender dan fetch mingguan, bukan fungsi/endpoint `ambilJadwalTanggal()` tersendiri. Tidak ada data write sampai submit booking. Runtime belum diuji karena GET jadwal punya side effect expiry.

### UC-04 alternatif A2 — Membatalkan Pemesanan Sebelum Pembayaran Terkonfirmasi (SD-UC04-03)

| No. | Urutan proses | Aktor/objek | Fungsi pada Sequence Diagram | Fungsi aktual pada source code | File dan baris | Status pemanggilan |
|---:|---|---|---|---|---|---|
| 1 | Minta konfirmasi pembatalan | Pengunjung / QRIS page | `tampilkanKonfirmasiPembatalan()` | React state menampilkan modal konfirmasi; tidak menyentuh server sebelum konfirmasi. | `src/pages/public/PembayaranQrisPage.tsx:177,423-452` | DIPANGGIL LANGSUNG melalui event/state — statis; runtime belum diuji. |
| 2 | Konfirmasi pembatalan | Pengunjung / service | `konfirmasiPembatalan()`, `batalkanPemesanan()` | `handleConfirmCancel` memanggil `cancelQrisPayment(orderId)`; helper `batalkanPemesanan()` meneruskan API cancel. | `PembayaranQrisPage.tsx:177`; `src/services/publicApi.ts:315,334` | DIPANGGIL MELALUI FUNGSI LAIN — statis; runtime belum diuji. |
| 3 | Batalkan transaksi dan lepas slot | Backend / DB | `perbaruiStatusPembayaran()`, `lepasSesi()` | POST `/api/public/pembayaran/:orderId/batalkan` mengunci payment, validasi status, cancel gateway jika relevan, update status dan release slot dalam transaksi. | `server/src/routes/public.ts:1094-1200` | DIPANGGIL LANGSUNG/MELALUI ROUTE — statis; runtime belum diuji. |
| 4 | Kembali ke jadwal dan tampilkan hasil | Browser / UI | `tampilkanPemberitahuanSesiTerisi()` (atau hasil pembatalan) | UI mengubah state/navigasi; tidak ada fungsi bernama notifikasi pembatalan terpisah yang diperlukan. | `PembayaranQrisPage.tsx:177-205` | DIPANGGIL MELALUI FUNGSI LAIN — statis; runtime belum diuji. |

**Analisis:** cancel membutuhkan order milik test dan belum diuji runtime. Backend memeriksa status agar payment yang sudah terkonfirmasi tidak dibatalkan secara salah.

### UC-04 alternatif A3 — Mengunduh Bukti Pemesanan (SD-UC04-04)

| No. | Urutan proses | Aktor/objek | Fungsi pada Sequence Diagram | Fungsi aktual pada source code | File dan baris | Status pemanggilan |
|---:|---|---|---|---|---|---|
| 1 | Klik unduh setelah pembayaran sukses | Pengunjung / halaman sukses | `unduhBuktiPemesanan()` | Handler download membaca detail booking/payment yang diteruskan ke halaman. | `src/pages/public/PembayaranBerhasilPage.tsx:173,239` | DIPANGGIL LANGSUNG — statis; runtime belum diuji. |
| 2 | Siapkan bukti | Browser / canvas | `siapkanBuktiPemesanan()` | Fungsi menyiapkan gambar/receipt dari data booking dan menghasilkan Blob. | `PembayaranBerhasilPage.tsx:185` (dipanggil dalam handler sekitar `:244`) | DIPANGGIL MELALUI FUNGSI LAIN — statis; runtime belum diuji. |
| 3 | Kirim berkas ke browser | Browser | `kirimBerkasBukti()` | Membuat object URL/download link dan memicu unduhan; tidak ada endpoint write. | `PembayaranBerhasilPage.tsx:208`, call sekitar `:250` | DIPANGGIL MELALUI FUNGSI LAIN — statis; runtime belum diuji. |
| 4 | Tampilkan notifikasi download berhasil | UI | `tampilkanNotifikasiUnduhBerhasil()` | Handler mengatur toast/state secara langsung; helper display bernama tidak menjadi callsite aktif. | `PembayaranBerhasilPage.tsx:214,239-260` | TIDAK DITEMUKAN PEMANGGILANNYA — hasil toast memakai state/handler lain; runtime belum diuji. |

**Analisis:** fungsi proof menyiapkan dan mengirim berkas di browser, bukan membuat bukti di backend. Hanya order paid yang valid dapat menjadi input; runtime belum dilakukan karena tidak ada order test paid.

### UC-04 error E1 — Sesi Sudah Tidak Tersedia / konflik hold (SD-UC04-05)

| No. | Urutan proses | Aktor/objek | Fungsi pada Sequence Diagram | Fungsi aktual pada source code | File dan baris | Status pemanggilan |
|---:|---|---|---|---|---|---|
| 1 | Kirim data untuk sesi yang dipilih | Pengunjung / API | `kirimDataPemesan()` | Submit mengirim POST `/api/public/pembayaran`. | `DataPemesanPage.tsx:51-57`; `publicApi.ts:235` | DIPANGGIL LANGSUNG — statis; uji konflik runtime belum dilakukan. |
| 2 | Cek sesi secara atomik | Route / DB | `periksaKetersediaanSesi()` | Route memulai transaksi, lock row jadwal, cek booking aktif dan pending payment untuk tanggal/sesi. | `server/src/routes/public.ts:683-727` | DIPANGGIL LANGSUNG — statis; runtime konflik belum diuji. |
| 3 | Tolak bentrok | Backend → UI | `tampilkanPemberitahuanSesiTerisi()` | Route rollback dan mengirim HTTP 409; form menampilkan pesan error dari response. | `public.ts:712-728`; `src/pages/public/DataPemesanPage.tsx:64-76` | DIPANGGIL MELALUI RESPONSE — statis; runtime belum diuji. |

**Analisis:** backend membedakan invalid payload 400 dari konflik 409 dan melakukan pemeriksaan dalam transaksi. Belum diuji dengan booking/hold fixture terisolasi; tidak memakai slot existing untuk uji.

### UC-04 error E2 — Data Pemesan Tidak Valid (SD-UC04-06)

| No. | Urutan proses | Aktor/objek | Fungsi pada Sequence Diagram | Fungsi aktual pada source code | File dan baris | Status pemanggilan |
|---:|---|---|---|---|---|---|
| 1 | Validasi field nama/WhatsApp di form | Pengunjung / React | `validasiDataPemesan()`, `tampilkanPesanDataTidakValid()` | Handler `DataPemesanPage` memanggil `validasiDataPemesan`; inline errors muncul dari React state/JSX. | `src/pages/public/DataPemesanPage.tsx:43,35,91-147`; `src/services/publicApi.ts:212` | DIPANGGIL LANGSUNG — statis; validasi UI belum diuji runtime. |
| 2 | Submit invalid ditolak di server bila request sampai | API / route | `validasiDataPemesan()` | POST route mengecek slot, tanggal, nama dan WhatsApp sebelum transaksi; invalid memberi HTTP 400. | `server/src/routes/public.ts:659-669` | DIPANGGIL LANGSUNG — HTTP 400 payload `{}` terbukti runtime; kasus field UI spesifik belum diuji. |
| 3 | Tampilkan kesalahan dan jangan membuat payment | UI / DB | `tampilkanPesanDataTidakValid()` | UI mempertahankan form dan menampilkan error; server tidak memasuki transaksi/charge untuk payload invalid. | `DataPemesanPage.tsx:64-76`; `public.ts:661-669` | DIPANGGIL MELALUI FUNGSI LAIN — statis; request `{}` tidak membuat transaksi menurut laporan runtime. |

**Analisis:** urutan validasi client lalu server sesuai. Runtime hanya membuktikan backend payload kosong → 400; UI validation dan database no-write untuk semua kasus invalid belum dibuktikan.

### UC-04 error E3 — Pembayaran Tidak Terkonfirmasi Sampai Waktu Habis (SD-UC04-07)

| No. | Urutan proses | Aktor/objek | Fungsi pada Sequence Diagram | Fungsi aktual pada source code | File dan baris | Status pemanggilan |
|---:|---|---|---|---|---|---|
| 1 | Tampilkan countdown dan polling | Pemesan / QRIS page | `periksaBatasWaktuPembayaran()` | UI mengatur timer countdown dan poll backend pada interval; service `perbaruiStatusPembayaran()` meminta status order. | `PembayaranQrisPage.tsx:97-160`; `src/services/publicApi.ts:293,309` | DIPANGGIL LANGSUNG — statis; timeout runtime belum diuji. |
| 2 | Periksa expiry dan gateway status | Route / Midtrans | `periksaBatasWaktuPembayaran()` | GET status payment menghitung sisa waktu, mengecek status Midtrans, mengunci payment bila perlu. | `server/src/routes/public.ts:952-1074`; helper `:187` dan call `:1000` | DIPANGGIL LANGSUNG — statis; gateway timeout belum diuji. |
| 3 | Update status dan release hold | DB / route | `perbaruiStatusPembayaran()`, `lepasSesi()` | Route memperbarui expired/failed/canceled dan release dalam transaksi; jika gateway sudah paid, jalur finalisasi dijaga. | `server/src/routes/public.ts:1030-1074`, `:176` | DIPANGGIL MELALUI ROUTE — statis; runtime belum diuji. |
| 4 | Tampilkan waktu habis | UI | `tampilkanPemberitahuanWaktuHabis()` | Komponen merender kondisi expired dari `paymentStatus`/state; helper display bernama bukan handler terpisah. | `PembayaranQrisPage.tsx:37,171-175` | TIDAK DITEMUKAN PEMANGGILANNYA — render dilakukan oleh kondisi React; runtime belum diuji. |

**Analisis:** alur expiry ada secara statis. Tes harus memverifikasi gateway paid-late tidak berubah menjadi expired dan slot dilepas hanya untuk non-paid. Belum membuat payment sandbox atau menunggu timeout.

## UC-05 — Kelola Data Member

### UC-05 utama — Tambah Member (SD-UC05-01)

| No. | Urutan proses | Aktor/objek | Fungsi pada Sequence Diagram | Fungsi aktual pada source code | File dan baris | Status pemanggilan |
|---:|---|---|---|---|---|---|
| 1 | Buka/isi form member | Admin / React | `tambahMember()`, `tampilkanFormDataMember()` | UI membuka form dan mengatur state; daftar member dimuat melalui loader. | `src/pages/admin/AdminDataMemberPage.tsx:67,119,334`; `src/services/adminApi.ts:259,263` | DIPANGGIL MELALUI FUNGSI LAIN — statis; runtime admin belum diuji. |
| 2 | Precheck input dan duplikasi | Form / service | `periksaKelengkapanData()`, `periksaKeunikanData()` | Frontend memeriksa kelengkapan/formats dan `cekDuplikatDataMember()` debounce; server memvalidasi ulang via `periksaKelengkapanData` + normalized SQL duplicate query/helper. | `AdminDataMemberPage.tsx:151,230-245,334`; `adminApi.ts:144`; `server/src/routes/admin.ts:189,199,903-947` | DIPANGGIL LANGSUNG — statis; runtime belum diuji. |
| 3 | Simpan member | Admin → API → route | `simpanDataMember()`, `simpanMember()` | `handleSubmitForm` memanggil service → POST `/api/admin/members`; server transaction checks/locks slots and calls SQL helper `simpanMember()`. | `AdminDataMemberPage.tsx:366-394`; `adminApi.ts:243,263`; `admin.ts:892-1042`, `:283,1006` | DIPANGGIL LANGSUNG/MELALUI FUNGSI LAIN — statis; runtime belum diuji. |
| 4 | Simpan relasi, tagihan, reminder dan refresh | Route / DB / UI | `ubahStatusSlot()`, `tampilkanNotifikasiBerhasil()`, `tampilkanDaftarMember()` | Route updates slot rows, inserts payment_member and notification, commits; frontend reloads member list and displays toast. SQL executes inline. | `admin.ts:1015-1042`; `AdminDataMemberPage.tsx:394-420` | DIPANGGIL MELALUI FUNGSI LAIN — statis; no runtime write. |

**Analisis:** transaction path is statically linked and handles slot conflict/rollback. Blank schedule is accepted; iuran client amount is calculated/overridden server-side from schedule days. Runtime create is not performed.

### UC-05 alternatif A1 — Membatalkan Pengisian Member (SD-UC05-02)

| No. | Urutan proses | Aktor/objek | Fungsi pada Sequence Diagram | Fungsi aktual pada source code | File dan baris | Status pemanggilan |
|---:|---|---|---|---|---|---|
| 1 | Admin membatalkan form draft | Admin / React | `batalkanPengisian()` | Cancel button resets/closes form state inline; helper `adminApi.ts:187` tidak menjadi callsite aktif. No create service request. | `AdminDataMemberPage.tsx` (form cancel handlers); `adminApi.ts:187` | TIDAK DITEMUKAN PEMANGGILANNYA — tanggung jawab dilakukan inline; runtime admin belum diuji. |
| 2 | Kembali ke daftar | React | `lihatDataMember()`, `tampilkanDaftarMember()` | Existing list remains/reloads through `loadMembers` and GET `/api/admin/members`; UI renders response. | `AdminDataMemberPage.tsx:119-138`; `adminApi.ts:139,157,177`; `admin.ts:812` | DIPANGGIL LANGSUNG — statis; runtime belum diuji. |

**Analisis:** draft cancellation is client state and should not call POST; no persistence step is expected. Runtime no-write behavior remains unverified.

### UC-05 alternatif A2 — Menonaktifkan Member (SD-UC05-03)

| No. | Urutan proses | Aktor/objek | Fungsi pada Sequence Diagram | Fungsi aktual pada source code | File dan baris | Status pemanggilan |
|---:|---|---|---|---|---|---|
| 1 | Pilih tindakan dan konfirmasi | Admin / React | `tampilkanPilihanTindakan()`, `tampilkanKonfirmasiNonaktif()` | Row action sets status target and renders confirmation dialog. | `AdminDataMemberPage.tsx:424` and dialog JSX; `adminApi.ts:191,195` | DIPANGGIL MELALUI STATE/JSX — statis; runtime belum diuji. |
| 2 | Konfirmasi nonaktif | Admin / service | `nonaktifkanMember()`, `ubahStatusMember()` | Confirmation handler calls `nonaktifkanMember(id)` service which sends PATCH status nonaktif. | `AdminDataMemberPage.tsx:424-431`; `adminApi.ts:313` | DIPANGGIL LANGSUNG — statis; runtime belum diuji. |
| 3 | Update member dan lepas jadwal | Route / DB | `ubahStatusMember()`, `lepasJadwalMember()` | PATCH route starts transaction, updates one member, clears member schedule relation/status; does not delete dues/payment history. | `server/src/routes/admin.ts:1244-1279` | DIPANGGIL MELALUI ROUTE/SQL — statis; runtime belum diuji. |
| 4 | Refresh daftar dan hasil | UI | `tampilkanNotifikasiBerhasil()`, `tampilkanDaftarMember()` | Handler reloads list and shows toast. | `AdminDataMemberPage.tsx:440` | DIPANGGIL MELALUI FUNGSI LAIN — statis; runtime belum diuji. |

**Analisis:** status update and release are in the same transaction; history is preserved. This matches the specified outcome statically, not runtime-proven.

### UC-05 alternatif A3 — Mencari Member (SD-UC05-04)

| No. | Urutan proses | Aktor/objek | Fungsi pada Sequence Diagram | Fungsi aktual pada source code | File dan baris | Status pemanggilan |
|---:|---|---|---|---|---|---|
| 1 | Masukkan kata pencarian | Admin / React | `cariMember()` | Debounced query calls `cariDataMember(query)` when query nonempty. | `AdminDataMemberPage.tsx:119-138`; `src/services/adminApi.ts:165,169` | DIPANGGIL LANGSUNG — statis; runtime admin belum diuji. |
| 2 | Cari data di backend | Service / route / DB | `cariDataMember()` | Service GET `/api/admin/members?q=...`; route filters records with parameterized SQL. | `adminApi.ts:139,169`; `server/src/routes/admin.ts:812-889` | DIPANGGIL LANGSUNG — statis; runtime belum diuji. |
| 3 | Tampilkan hasil | React | `tampilkanDataMember()` | React renders returned list/filtered state; no separate backend method is required. | `AdminDataMemberPage.tsx:119-145` and table JSX | DIPANGGIL MELALUI FUNGSI LAIN — statis; runtime belum diuji. |

**Analisis:** search is read-only and returns matching data. Privacy-sensitive admin runtime was not tested.

### UC-05 alternatif A4 — Mengaktifkan Kembali Member (SD-UC05-05)

| No. | Urutan proses | Aktor/objek | Fungsi pada Sequence Diagram | Fungsi aktual pada source code | File dan baris | Status pemanggilan |
|---:|---|---|---|---|---|---|
| 1 | Pilih aktifkan dan konfirmasi | Admin / React | `tampilkanKonfirmasiAktifkan()` | UI uses target state/dialog; no dedicated sequence-name method. | `AdminDataMemberPage.tsx:424-430` | DIPANGGIL MELALUI STATE/JSX — statis; runtime belum diuji. |
| 2 | Aktifkan member | Admin / service | `aktifkanMember()`, `ubahStatusMember()` | Handler calls `aktifkanMember(id)` → PATCH `/api/admin/members/:id/status` with aktif. | `AdminDataMemberPage.tsx:430`; `adminApi.ts:317,286` | DIPANGGIL LANGSUNG — statis; runtime belum diuji. |
| 3 | Simpan dan refresh | Route / DB / UI | `tampilkanNotifikasiBerhasil()` | Server updates status in transaction; UI reloads list and shows toast. | `server/src/routes/admin.ts:1244-1283`; `AdminDataMemberPage.tsx:440` | DIPANGGIL MELALUI FUNGSI LAIN — statis; runtime belum diuji. |

**Analisis:** activation does not restore old slot assignments in the observed PATCH route; scenario only requires activation. Whether schedules should be restored is not stated and must not be assumed.

### UC-05 error E1 — Data Wajib Belum Lengkap (SD-UC05-06)

| No. | Urutan proses | Aktor/objek | Fungsi pada Sequence Diagram | Fungsi aktual pada source code | File dan baris | Status pemanggilan |
|---:|---|---|---|---|---|---|
| 1 | Validasi form client | Admin / React | `periksaKelengkapanData()`, `tampilkanPesanDataWajibBelumLengkap()` | `isFormComplete`/`isFeeValid` state gates submit and renders field errors; these names aren't the invoked helper in component. | `AdminDataMemberPage.tsx:230-245,334-366` | DIPANGGIL MELALUI FUNGSI LAIN — statis; runtime belum diuji. |
| 2 | Server validates mandatory fields | API / route | `periksaKelengkapanData()` | POST members calls server validator before transaction/insert and responds 400 for invalid required data. | `server/src/routes/admin.ts:189,892-915` | DIPANGGIL LANGSUNG — statis; runtime belum diuji. |
| 3 | Tampilkan error tanpa write | UI / DB | `tampilkanPesanDataWajibBelumLengkap()` | UI renders validation/response error; route exits before DB transaction on initial incomplete payload. | `AdminDataMemberPage.tsx:334-365`; `admin.ts:903-915` | DIPANGGIL MELALUI RESPONSE/JSX — statis; runtime belum diuji. |

**Analisis:** mandatory inputs on source include name, type, responsible name, contact, joining date, and numeric dues value (blank UI serializes to zero); schedule selection is optional in current route. This distinction should be compared against final spec before changing requiredness.

### UC-05 error E2 — Data Member Duplikat (SD-UC05-07)

| No. | Urutan proses | Aktor/objek | Fungsi pada Sequence Diagram | Fungsi aktual pada source code | File dan baris | Status pemanggilan |
|---:|---|---|---|---|---|---|
| 1 | Precheck nama/kontak | Form / service | `periksaKeunikanData()` | Debounced `cekDuplikatDataMember()` calls GET `/api/admin/members/duplicate-check`; frontend shows duplicate flags. | `AdminDataMemberPage.tsx:151`; `adminApi.ts:144`; `admin.ts:788` | DIPANGGIL LANGSUNG — statis; runtime belum diuji. |
| 2 | Backend enforces uniqueness | Route / DB | `periksaKeunikanData()` | POST transaction normalizes name/phone, SELECTs duplicate candidates and calls helper; duplicate returns HTTP 409. | `server/src/routes/admin.ts:199,927-947` | DIPANGGIL LANGSUNG — statis; runtime belum diuji. |
| 3 | Show duplicate notice; no insert | UI / DB | `tampilkanPeringatanDataDuplikat()` | Frontend maps 409/duplicate fields to field errors/toast; route rolls back before member/tagihan/notification insert. | `AdminDataMemberPage.tsx:334-394`; `admin.ts:933-947` | DIPANGGIL MELALUI RESPONSE — statis; runtime belum diuji. |

**Analisis:** backend normalization is authoritative even if precheck races. No test was made using existing personal data; runtime scenario remains untested.

### UC-05 error E3 — Member Tidak Ditemukan (SD-UC05-08)

| No. | Urutan proses | Aktor/objek | Fungsi pada Sequence Diagram | Fungsi aktual pada source code | File dan baris | Status pemanggilan |
|---:|---|---|---|---|---|---|
| 1 | Cari term yang tidak ada | Admin / React | `cariDataMember()` | Debounced search calls members GET with query. | `AdminDataMemberPage.tsx:119-138`; `adminApi.ts:169` | DIPANGGIL LANGSUNG — statis; runtime belum diuji. |
| 2 | Return empty list | Route / DB | `cariDataMember()` | `/api/admin/members` returns filtered result; no matching rows is normal empty response. | `server/src/routes/admin.ts:812-889` | DIPANGGIL MELALUI FUNGSI LAIN — statis; runtime belum diuji. |
| 3 | Show not-found message | React | `tampilkanPemberitahuanMemberTidakDitemukan()` | UI empty state renders from list/query state; no separate display API. | `AdminDataMemberPage.tsx` (empty/result JSX); `adminApi.ts:217` helper | DIPANGGIL MELALUI STATE/JSX — statis; runtime belum diuji. |

**Analisis:** read-only path exists; no DB writes. Exact UI text/empty state has not been verified at runtime.

## UC-06 — Kelola Jadwal Penyewaan

### UC-06 utama — Mengelola Jadwal Penyewaan Lapangan (SD-UC06-01)

| No. | Urutan proses | Aktor/objek | Fungsi pada Sequence Diagram | Fungsi aktual pada source code | File dan baris | Status pemanggilan |
|---:|---|---|---|---|---|---|
| 1 | Memuat jadwal mingguan | Admin / service / route | `lihatJadwalPenyewaan()`, `ambilJadwalMingguan()` | `loadJadwal` calls `lihatJadwalPenyewaan` → GET `/api/admin/jadwal`; response includes slots, bookings and member info. | `AdminJadwalPage.tsx:77-94`; `adminApi.ts:321,327`; `admin.ts:1286-1442` | DIPANGGIL LANGSUNG — statis; runtime belum diuji. Catatan: GET admin turut memanggil expiry sync. |
| 2 | Pilih slot dan isi draft | Admin / React | `pilihSlot()`, `tampilkanFormTambahSlot()` | `openSlotDrawer(slot)` sets selected slot/draft; form is JSX drawer. | `AdminJadwalPage.tsx:104-116,348,482` | DIPANGGIL MELALUI EVENT/STATE — statis; runtime belum diuji. |
| 3 | Validasi dan simpan slot | UI / API / route | `periksaKelengkapanData()`, `periksaBentrok()`, `simpanSlot()`, `simpanJadwal()` | `handleSaveMemberSlot` validates selected member; service PUT `/api/admin/jadwal/:id`; route locks slot, checks active booking and pending payment, then inline UPDATE. | `AdminJadwalPage.tsx:124-153`; `adminApi.ts:402,422`; `admin.ts:1447-1518` | DIPANGGIL LANGSUNG/MELALUI FUNGSI LAIN — statis; runtime belum diuji. |
| 4 | Refresh jadwal dan tampilkan hasil | UI | `tampilkanJadwalMingguan()`, `tampilkanNotifikasiBerhasil()` | On success handler reloads GET and renders calendar/toast. | `AdminJadwalPage.tsx:150-153`; `admin.ts:1357-1442` | DIPANGGIL MELALUI FUNGSI LAIN — statis; runtime belum diuji. |

**Analisis:** add/update path checks conflicts and locks before SQL update. GET has extra expiry synchronization. No admin runtime session was available.

### UC-06 alternatif A1 — Membatalkan Perubahan Jadwal (SD-UC06-02)

| No. | Urutan proses | Aktor/objek | Fungsi pada Sequence Diagram | Fungsi aktual pada source code | File dan baris | Status pemanggilan |
|---:|---|---|---|---|---|---|
| 1 | Mengubah draft lalu memilih Batal/tutup | Admin / React | `batalkanPerubahan()` | `closeDrawer` resets selected/draft state; no PUT is sent. | `AdminJadwalPage.tsx:116`, cancel controls `:386,405,706`; `adminApi.ts:436` helper | DIPANGGIL MELALUI EVENT/STATE — statis; runtime belum diuji. |
| 2 | Kembali ke kalender unchanged | React | `tampilkanJadwalMingguan()` | Existing calendar state remains; if reopened, `loadJadwal` GETs server current data. | `AdminJadwalPage.tsx:77-94` | DIPANGGIL MELALUI FUNGSI LAIN — statis; runtime belum diuji. |

**Analisis:** cancellation of an unsaved draft should cause no write. Runtime/network no-PUT assertion remains untested.

### UC-06 alternatif A2 — Melihat Detail Pemesanan Pengunjung (SD-UC06-03)

| No. | Urutan proses | Aktor/objek | Fungsi pada Sequence Diagram | Fungsi aktual pada source code | File dan baris | Status pemanggilan |
|---:|---|---|---|---|---|---|
| 1 | Ambil jadwal beserta booking | Admin / route / DB | `ambilDetailPemesan()` | GET `/api/admin/jadwal` query joins booking/payment and includes customer data in schedule payload. | `server/src/routes/admin.ts:1286-1442`, booking SELECT around `:1318-1325` | DIPANGGIL MELALUI FUNGSI LAIN — statis; runtime belum diuji. |
| 2 | Klik slot booking dan buka drawer | Admin / React | `lihatDetailPemesanan()` | `openSlotDrawer(slot)` sets selected slot; no dedicated detail endpoint. | `src/pages/admin/AdminJadwalPage.tsx:104,348` | DIPANGGIL LANGSUNG — statis; runtime belum diuji. |
| 3 | Tampilkan detail | React | `tampilkanDetailPemesanan()` | Drawer JSX renders fields already in GET response. | `AdminJadwalPage.tsx:383-630` (detail drawer) | DIPANGGIL MELALUI RENDER/STATE — statis; runtime belum diuji. |
| 4 | Tutup drawer | Admin / React | `tutupDetailPemesanan()` | `closeDrawer()` clears selected slot. | `AdminJadwalPage.tsx:116`; service helper `adminApi.ts:309` tidak menjadi handler UI | DIPANGGIL MELALUI FUNGSI LAIN — statis; runtime belum diuji. |

**Analisis:** detail exists through weekly response and UI drawer; separate GET detail function is unnecessary. No existing visitor PII was opened during runtime tests.

### UC-06 alternatif A3 — Membatalkan Pemesanan Pengunjung (SD-UC06-04)

| No. | Urutan proses | Aktor/objek | Fungsi pada Sequence Diagram | Fungsi aktual pada source code | File dan baris | Status pemanggilan |
|---:|---|---|---|---|---|---|
| 1 | Masukkan catatan opsional dan konfirmasi | Admin / React | `tampilkanKonfirmasiPembatalan()`, `konfirmasiPembatalan()` | Drawer cancel form validates/keeps draft; handler only sends on submit. Note may be blank; route applies default text. | `AdminJadwalPage.tsx:204,725`; `adminApi.ts:383,387` | DIPANGGIL LANGSUNG/MELALUI STATE — statis; runtime belum diuji. |
| 2 | Kirim pembatalan | Service / route | `batalkanPesanan()` | Service POST `/api/admin/pemesanan/:idpesanan/batalkan`. | `AdminJadwalPage.tsx:211`; `adminApi.ts:446,457`; `admin.ts:1530` | DIPANGGIL LANGSUNG — statis; runtime belum diuji. |
| 3 | Catat cancel dan update slot/booking | Route / DB | `catatPembatalan()` | Route transaction updates booking status, note and related schedule state via inline SQL. | `server/src/routes/admin.ts:1530-1560` | DIPANGGIL MELALUI ROUTE/SQL — statis; runtime belum diuji. |
| 4 | Refresh kalender dan hasil | UI | `tampilkanNotifikasiBerhasil()` | Handler closes drawer, reloads weekly schedule and shows toast. | `AdminJadwalPage.tsx:216-217` | DIPANGGIL MELALUI FUNGSI LAIN — statis; runtime belum diuji. |

**Analisis:** route supports blank note/default. Cancellation must only be runtime-tested on booking created for the test; no such test was performed.

### UC-06 error E1 — Data Jadwal Belum Lengkap (SD-UC06-05)

| No. | Urutan proses | Aktor/objek | Fungsi pada Sequence Diagram | Fungsi aktual pada source code | File dan baris | Status pemanggilan |
|---:|---|---|---|---|---|---|
| 1 | Validasi draft slot | Admin / React | `periksaKelengkapanData()` | `handleSaveMemberSlot` checks chosen member/slot fields before request; field errors use component state. | `AdminJadwalPage.tsx:124-153` | DIPANGGIL MELALUI EVENT HANDLER — statis; runtime belum diuji. |
| 2 | Backend validates payload | API / route | `periksaKelengkapanData()` | PUT route rejects invalid id/status/member with HTTP 400 before DB transaction. | `server/src/routes/admin.ts:1447-1457` | DIPANGGIL LANGSUNG — statis; runtime belum diuji. |
| 3 | Show validation error, preserve DB | UI / DB | `tampilkanPesanDataWajibBelumLengkap()` | UI shows response/inline error; route returns before UPDATE for invalid payload. | `AdminJadwalPage.tsx:124-155`; `admin.ts:1450-1457` | DIPANGGIL MELALUI RESPONSE/JSX — statis; runtime belum diuji. |

**Analisis:** required fields depend on requested status; an empty member id is rejected for status `terisi_member`. Browser validation not tested.

### UC-06 error E2 — Slot Bentrok dengan Pemesanan (SD-UC06-06)

| No. | Urutan proses | Aktor/objek | Fungsi pada Sequence Diagram | Fungsi aktual pada source code | File dan baris | Status pemanggilan |
|---:|---|---|---|---|---|---|
| 1 | Admin mulai mengubah slot | Admin / React | `pilihSlot()`, `tampilkanFormTambahSlot()` | `openSlotDrawer()` initializes draft; UI submits only after admin confirmation. | `AdminJadwalPage.tsx:104,124` | DIPANGGIL MELALUI EVENT/STATE — statis; runtime belum diuji. |
| 2 | Saat save, lock and recheck booking/hold | Route / DB | `periksaBentrok()` | PUT locks schedule row `FOR UPDATE`, queries active visitor booking and pending payment, calls conflict helper. | `server/src/routes/admin.ts:1460-1494` | DIPANGGIL LANGSUNG — statis; conflict runtime belum diuji. |
| 3 | Return 409 and preserve slot | Route → UI | `tampilkanPemberitahuanSlotSedangDipesan()` | On conflict route rolls back and returns 409; frontend maps conflict response to toast/notice and does not reload as successful save. | `admin.ts:1490-1500`; `AdminJadwalPage.tsx:145-160` | DIPANGGIL MELALUI RESPONSE — statis; runtime belum diuji. |

**Analisis:** both active booking and pending payment are checked; transaction rollback is statically evident. Do not test against existing booked slots; use isolated fixture only.

## UC-07 — Pembayaran Member

### UC-07 utama — Mencatat/Memperbarui Status Pembayaran (SD-UC07-01)

| No. | Urutan proses | Aktor/objek | Fungsi pada Sequence Diagram | Fungsi aktual pada source code | File dan baris | Status pemanggilan |
|---:|---|---|---|---|---|---|
| 1 | Memuat daftar pembayaran member | Admin / service / route | `lihatPembayaranMember()`, `ambilDaftarPembayaran()` | `loadPayments` calls `lihatPembayaranMember()` → GET `/api/admin/pembayaran-member`; route selects payment/member data. | `AdminPembayaranMemberPage.tsx:165-187`; `adminApi.ts:464,477`; `admin.ts:1684-1791` | DIPANGGIL LANGSUNG — statis; runtime belum diuji. |
| 2 | Pilih dan ubah draft status | Admin / React | `pilihMember()`, `ambilDataPembayaran()`, `tampilkanInformasiPembayaran()` | `openDrawer` stores selected payment/details in local state and JSX. | `AdminPembayaranMemberPage.tsx:203-218` | DIPANGGIL MELALUI EVENT/STATE — statis; runtime belum diuji. |
| 3 | Validate proof/data and submit status | Admin / service | `simpanStatusPembayaran()` | Handler may upload proof then service PUT `/api/admin/pembayaran-member/:id`. | `AdminPembayaranMemberPage.tsx:220-305`; `adminApi.ts:489-515` | DIPANGGIL LANGSUNG — statis; runtime belum diuji. |
| 4 | Validate and persist payment; clean reminder if paid | Route / DB | `ubahStatusPembayaran()`, `hapusDataNotifikasi()` | Route validates status/date, begins transaction, updates the target payment and deletes only its notification on paid; commits/rolls back. | `server/src/routes/admin.ts:1796-1888`, delete around `:1855` | DIPANGGIL MELALUI ROUTE/SQL — statis; runtime belum diuji. |
| 5 | Refresh list/status | React | `tampilkanStatusPembayaran()`, `tampilkanPemberitahuanBerhasil()` | UI reloads payment list and shows result state/toast. | `AdminPembayaranMemberPage.tsx:296-305` | DIPANGGIL MELALUI FUNGSI LAIN — statis; runtime belum diuji. |

**Analisis:** source transaction updates the target id and, for paid, removes only its reminder. Payment proof upload is another endpoint and occurs before payment status PUT when required. Runtime admin payment flow not tested.

### UC-07 alternatif — Pembatalan Update Status (SD-UC07-02)

| No. | Urutan proses | Aktor/objek | Fungsi pada Sequence Diagram | Fungsi aktual pada source code | File dan baris | Status pemanggilan |
|---:|---|---|---|---|---|---|
| 1 | Admin mengubah draft pembayaran lalu Batal | Admin / React | `batalkanPembaruan()` | Drawer close/reset handler clears local draft; it does not call PUT. | `AdminPembayaranMemberPage.tsx:203-218`; helper `adminApi.ts:517` | DIPANGGIL MELALUI EVENT/STATE — statis; runtime belum diuji. |
| 2 | Tampilkan daftar dengan nilai tersimpan | React / route | `ambilStatusPembayaran()`, `tampilkanStatusPembayaran()` | Existing list state remains or is refetched via GET payments; backend DB unchanged because no update request. | `AdminPembayaranMemberPage.tsx:165-187`; `adminApi.ts:464-477`; `admin.ts:1684` | DIPANGGIL MELALUI FUNGSI LAIN — statis; runtime belum diuji. |

**Analisis:** cancel is an unsaved draft operation. No PUT is expected. Runtime network assertion has not been done.

## UC-08 — Notifikasi Pengingat Pembayaran Member

### UC-08 utama — Melihat Notifikasi Pengingat (SD-UC08-01)

| No. | Urutan proses | Aktor/objek | Fungsi pada Sequence Diagram | Fungsi aktual pada source code | File dan baris | Status pemanggilan |
|---:|---|---|---|---|---|---|
| 1 | Admin opens notification page | Admin / React | `lihatNotifikasi()` | `AdminNotifikasiPage` effect calls `loadNotifikasi()` then `lihatNotifikasi()`. | `AdminNotifikasiPage.tsx:13-32`; `adminApi.ts:89` | DIPANGGIL LANGSUNG — statis; runtime admin belum diuji. |
| 2 | Detect overdue/unpaid and create missing reminders | Admin route / DB | `periksaStatusPembayaran()`, `identifikasiMemberPerluDiingatkan()`, `simpanNotifikasi()` | GET `/api/admin/notifikasi` calls `syncMissingNotifications()`: SQL selects unpaid/late payment lacking notification and INSERTs reminder. Helper names are not called. | `server/src/routes/admin.ts:497-520,764-783` | DIPANGGIL MELALUI FUNGSI LAIN — statis; GET runtime sengaja tidak dipanggil karena dapat insert reminders lama. |
| 3 | Read and show list | Route / React | `ambilDaftarNotifikasi()`, `tampilkanDaftarNotifikasi()` | Route SELECT returns unpaid/late reminder list; React renders items. | `admin.ts:764-783`; `AdminNotifikasiPage.tsx:55-91`; `adminApi.ts:84-97` | DIPANGGIL LANGSUNG/MELALUI RENDER — statis; runtime belum diuji. |

**Analisis:** synchronization is request-triggered; there is no background scheduler. The page GET itself may write reminders for old unpaid/late payments, so it was not run on development DB without safe fixtures.

### UC-08 alternatif A1 — Tidak Ada Member yang Perlu Diingatkan (SD-UC08-02)

| No. | Urutan proses | Aktor/objek | Fungsi pada Sequence Diagram | Fungsi aktual pada source code | File dan baris | Status pemanggilan |
|---:|---|---|---|---|---|---|
| 1 | Sync finds no eligible payments | Admin route / DB | `identifikasiMemberPerluDiingatkan()` | SQL in `syncMissingNotifications()` filters unpaid/late; zero candidates means no INSERT. | `server/src/routes/admin.ts:497-520` | DIPANGGIL MELALUI FUNGSI LAIN — statis; runtime belum diuji. |
| 2 | Select empty list | Route / service | `ambilDaftarNotifikasi()` | GET notification query returns empty items for fixture with no unpaid/late rows. | `server/src/routes/admin.ts:764-783`; `adminApi.ts:84-97` | DIPANGGIL LANGSUNG — statis; runtime belum diuji. |
| 3 | Show empty state | React | `tampilkanKeteranganTidakAdaNotifikasi()` | JSX renders empty-list message based on response array. | `AdminNotifikasiPage.tsx:55-91`; helper `adminApi.ts:133` | DIPANGGIL MELALUI RENDER/STATE — statis; runtime belum diuji. |

**Analisis:** empty path is logically implemented; do not change existing payment states to create test conditions. Runtime blocked pending isolated dataset.

### UC-08 alternatif A2 — Lunas Menghapus Reminder Target, Member Lain Tetap (SD-UC08-03)

| No. | Urutan proses | Aktor/objek | Fungsi pada Sequence Diagram | Fungsi aktual pada source code | File dan baris | Status pemanggilan |
|---:|---|---|---|---|---|---|
| 1 | Mark target member payment paid | Admin / service | `simpanStatusPembayaran()`, `ubahStatusPembayaran()` | UI submit calls payment service PUT with target id/status; server validates and updates in transaction. | `AdminPembayaranMemberPage.tsx:249-296`; `adminApi.ts:489-515`; `admin.ts:1796-1848` | DIPANGGIL LANGSUNG — statis; runtime belum diuji. |
| 2 | Delete target reminder | Route / DB | `hapusDataNotifikasi()` | SQL `DELETE FROM notifikasi WHERE id_pembayaran_member = $1` for the target payment within same transaction. | `server/src/routes/admin.ts:1852-1860` | DIPANGGIL MELALUI ROUTE/SQL — statis; runtime belum diuji. |
| 3 | Keep other member reminders and reload | Route / React | `ambilDaftarNotifikasi()`, `tampilkanDaftarNotifikasi()` | GET list syncs missing unpaid/late reminders, filters paid target; unrelated IDs remain eligible. | `server/src/routes/admin.ts:764-783`; `AdminNotifikasiPage.tsx:17-32,55-91` | DIPANGGIL LANGSUNG/MELALUI RENDER — statis; runtime belum diuji. |

**Analisis:** deletion is by payment ID, not member name or whole notification table. This matches the “LAUGH AND RALLY only; other reminders remain” scenario structurally. Runtime with that test fixture was not done.

## Ringkasan hasil pemetaan

| Status pengujian sumber | Jumlah skenario | Makna |
|---|---:|---|
| Skenario tabel fungsi lengkap | 29 | Satu tabel terpisah per skenario utama/alternatif/error di atas. |
| Terbukti runtime sesuai laporan existing | 3 | UC-01, UC-02, UC-03 untuk aktivitas yang tercatat. |
| Runtime parsial | 1 | UC-04-06: POST payload kosong terbukti 400; UI belum diuji. |
| Belum diuji/terhalang | 25 | Skenario lainnya belum memiliki bukti alur browser/backend penuh yang aman. |
| Fungsi yang tidak ditemukan pemanggilan literal namun proses ekuivalen ada | Beberapa | Contoh: `tampilkan...` lewat JSX, `tahanSesi()` lewat SQL/transaction POST, `simpanNotifikasi()` lewat SQL di sync route, `ambilDetailPemesan()` lewat payload GET jadwal. Rinciannya ada di tabel skenario. |

Tabel berisi **99 baris pemetaan proses** dan merujuk **110 ejaan fungsi/metode unik** dari pesan Sequence Diagram serta implementasi aktual. Angka 110 menghitung label fungsi yang dipetakan/dibahas, bukan 110 deklarasi source yang semuanya dipanggil.

| Status hubungan pemanggilan dalam 99 baris | Jumlah baris | Catatan |
|---|---:|---|
| DIPANGGIL LANGSUNG saja | 38 | Bukti statis callsite langsung; runtime dibedakan pada tiap baris. |
| DIPANGGIL LANGSUNG dan MELALUI fungsi lain | 8 | Baris mencakup beberapa fungsi dengan jenis pemanggilan berbeda. |
| DIPANGGIL MELALUI fungsi lain / event / SQL / render saja | 50 | Jalur ekuivalen/delegasi ditemukan; tidak berarti nama Sequence persis dipanggil. |
| TIDAK DITEMUKAN PEMANGGILANNYA | 3 | Helper tertentu tidak menjadi callsite; hasil ditangani state/JSX/handler inline. |
| TIDAK DAPAT DIBUKTIKAN | 0 | Setiap mapping memiliki jalur source statis yang dapat ditelusuri; keberhasilan runtime tetap belum terbukti untuk skenario yang belum diuji. |

## Temuan perbedaan paling penting

1. **UC-04 GET jadwal bukan read-only secara murni.** Ia memanggil rekonsiliasi pembayaran kedaluwarsa yang dapat cek Midtrans, mengubah payment, finalisasi booking, atau release hold. Efek ini bukan pesan eksplisit pada urutan fetch jadwal Sequence Diagram. UC-04 timeout memang mensyaratkan expiry/release, tetapi bukan trigger GET tertentu.
2. **Beberapa pesan Sequence Diagram tidak menjadi fungsi runtime tersendiri.** Pemilihan/tampilan modal, detail pemesanan, validasi inline dan empty state dilakukan oleh React state/JSX/event handlers. SQL untuk update/create sering inline di route.
3. **Payment QRIS dan callback memiliki nama aktual berbeda tetapi prosesnya nyata.** `createMidtransQrisCharge()` dan `verifyMidtransSignature()` dipanggil route; ini bukan bukti runtime Midtrans berhasil.
4. **UC-05 requiredness perlu dibaca cermat.** Blank iuran dikirim sebagai 0, slot kosong diterima; server menghitung nominal berdasarkan jadwal, sehingga input nominal tidak menjadi nilai final. Ini statis; apakah perhitungan sesuai aturan bisnis adalah isu spesifikasi, bukan hasil uji runtime.
5. **UC-08 helper bernama tidak mengerjakan DB secara langsung.** Sinkronisasi SQL memilih dan menulis reminder pada GET dashboard/count/notifikasi; pembayaran lunas menghapus reminder berdasarkan ID pembayaran. Tidak ditemukan scheduler.
6. **Hasil runtime tidak meliputi semua skenario.** Jumlah skenario yang memiliki tabel pemetaan bukan jumlah yang lulus. 25 skenario tetap belum diuji/terhalang dan UC-04-06 hanya parsial.

## Fungsi/alur yang perlu diperiksa lebih lanjut

- Tentukan trigger rekonsiliasi expiry UC-04 dan karakterisasi dengan gateway stub/database test sebelum mengubah GET; jangan menghapus proses tanpa pengganti.
- Konfirmasi requiredness slot, nominal manual/otomatis, dan formula dues UC-05 terhadap spesifikasi final serta instruksi pengguna tentang field opsional.
- Konfirmasi arti “berkala” UC-08; keputusan proyek saat ini adalah sync saat load tanpa scheduler.
- Verifikasi secara runtime alur write UC-04–UC-08 hanya memakai data test yang terisolasi dan tanpa menyentuh transaksi/member/jadwal lama.
- Review callsites yang Sequence-nya berupa render/SQL inline sebagai kontribusi tanggung jawab, bukan melaporkan fungsi persis “dipanggil” ketika bukti hanya menunjukkan JSX/SQL.

## Batas kesimpulan

Pemetaan ini membuktikan urutan pemanggilan statis dan menunjuk bukti runtime dari laporan terdahulu saja. Ia tidak menjalankan test baru, tidak membuka halaman admin, tidak mengirim order/pembayaran, tidak membaca/menulis database, serta tidak menyatakan 29 skenario lulus runtime.


