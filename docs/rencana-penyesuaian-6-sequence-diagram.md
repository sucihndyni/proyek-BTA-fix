# Rencana Penyesuaian 6 Pesan Sequence Diagram

**Tanggal:** 20 Desember 2026  
**Status:** usulan saja; diagram, source code, skenario, UI, database, dan konfigurasi belum diubah.

## Dasar dan batas bukti

Rencana ini memetakan enam kemunculan berlabel **PERLU PENYESUAIAN DIAGRAM** pada `docs/analisis-mendalam-31-fungsi-setara-sebagian.md`. Tiga baris `perbaruiStatusPembayaran()` dihitung terpisah karena berada pada tiga alur/diagram berbeda.

Laporan analisis menyebut bahwa teks Skenario Use Case final dan riwayat revisi diagram tidak tersedia dalam workspace saat analisis dilakukan. Berkas PDF di luar workspace tampak ada, tetapi nomor langkah Skenario Use Case belum dapat dibuktikan dari bukti yang tersedia untuk laporan ini. Karena itu nomor langkah di bawah dinyatakan **belum dapat dipastikan**; ID skenario/diagram dan nomor pesan Sequence dipakai sebagai rujukan sementara, bukan diklaim sebagai nomor langkah skenario. Sebelum diagram disentuh, cocokkan kembali nomor tersebut dengan skenario final.

## Enam usulan penyesuaian

| No. | Kode Sequence Diagram | Nomor langkah skenario | Pesan saat ini | Masalah representasi | Usulan revisi diagram | Alasan teknis dan UML |
|---:|---|---|---|---|---|---|
| 1 | **SD-UC04-01 — Pemesanan dan Pembayaran Lapangan** | Belum dapat dipastikan dari teks skenario. Rujukan alur sementara: langkah polling/status pembayaran pada sequence; nomor pesan spesifik tidak tercantum dalam matriks audit yang tersedia. | `perbaruiStatusPembayaran()`; Sistem → Pembayaran | Satu pesan seolah fungsi browser yang bernama `perbaruiStatusPembayaran()` langsung mengubah data pembayaran. Di source, fungsi frontend itu melakukan GET status; perubahan status berada pada handler status/webhook backend dan sebagian finalisasi ada di `finalizePaidTransaction()`. | Pisahkan panggilan polling yang sudah ada: `perbaruiStatusPembayaran()` dari lifeline halaman pembayaran ke **Sistem**. Tampilkan hasil status sebagai return putus-putus. Di aktivasi Sistem, beri note bahwa handler status memeriksa gateway/expiry dan memperbarui record; jangan menambah pesan method ke lifeline Database atau mengklaim ada method bernama yang tidak dipanggil. Jika diagram membedakan gateway, pertahankan lifeline Pembayaran yang sudah ada dan gambarkan komunikasi gateway menurut alur existing. | Menyelaraskan pengirim dengan pemanggil frontend dan penerima dengan route/server. Pesan sinkron yang mengembalikan hasil memakai garis putus-putus. SQL tetap menjadi detail internal Sistem, bukan lifeline Database. Tidak ada method baru yang diciptakan. |
| 2 | **SD-UC04-03 — Membatalkan Pemesanan Sebelum Pembayaran Terkonfirmasi** | Belum dapat dipastikan; rujukan alur sementara: cabang konfirmasi pembatalan, pengecekan status pembayaran, dan hasil pembatalan pada diagram. | `perbaruiStatusPembayaran()`; Sistem → Pembayaran | Label menyamakan polling status dengan aksi batal. Implementasi pembatalan aktif melalui `batalkanPemesanan()` dan endpoint batal yang mengecek status gateway, membatalkan transaksi pending, serta menyimpan status dibatalkan. Slot publik menjadi tersedia karena payment tidak lagi pending. | Pertahankan aksi yang sudah ada `batalkanPemesanan()` sebagai permintaan halaman ke Sistem. Ganti pesan `perbaruiStatusPembayaran()` pada cabang pembatalan dengan respons hasil pembatalan/status (return garis putus-putus). Tambahkan note pada aktivasi Sistem tentang pengecekan gateway dan update status inline; jangan menggambar `lepasSesi()` sebagai update jadwal terpisah. Jika perlu menampilkan status sebelum batal, pisahkan sebagai polling `perbaruiStatusPembayaran()` yang memang merupakan panggilan berbeda. | Membuat dua tanggung jawab berbeda terlihat sebagai dua pesan/hasil berbeda. Response dari Sistem kembali ke pemanggil sebagai return putus-putus; tidak ada panah class menuju actor. Tidak mengubah kebijakan bisnis atau menambahkan operasi. |
| 3 | **SD-UC04-07 / 4.E3 — Pembayaran Tidak Terkonfirmasi Sampai Waktu Habis** (berdasarkan gambar pengguna) | Belum dapat dipastikan dari Skenario Use Case. Pada gambar sequence, pesan relevan adalah **8** `periksaBatasWaktuPembayaran()`, **10** `perbaruiStatusPembayaran()`, dan **12** `lepasSesi()`. Angka ini nomor pesan pada diagram, bukan nomor langkah skenario. | Pesan 10 `perbaruiStatusPembayaran()`; Sistem → Pembayaran (juga berkaitan dengan pesan 8 dan 12) | Timer/polling halaman meminta status; server melakukan pemeriksaan expiry dan update. `lepasSesi()` bukan pemanggilan yang mengosongkan jadwal: hold berakhir saat status payment tidak lagi pending. | Pertahankan alur 8–10 sebagai satu jalur: gambarkan batas waktu/timer sebagai event/guard, lalu panggilan aktual `perbaruiStatusPembayaran()` dari halaman pembayaran ke Sistem. Sistem memeriksa expiry pada handler status; hasil “kedaluwarsa” dikembalikan dengan garis putus-putus dan UI menampilkan pemberitahuan. Hapus pesan method `lepasSesi()` sebagai aksi terpisah; gantikan dengan note bahwa status non-pending membuat hold tidak lagi muncul pada jadwal. Jangan memakai `periksaBatasWaktuPembayaran()` sebagai call aktif karena helper itu tidak terhubung. | UML dapat merepresentasikan timeout sebagai event/guard atau pesan timer tanpa menyebut method yang tidak dipanggil. Return hasil status memakai garis putus-putus. Slot tidak dimodelkan sebagai Database dan tidak ada class-to-actor arrow. |
| 4 | **SD-UC04-04 — Mengunduh Bukti Pemesanan** | Belum dapat dipastikan; rujukan sementara adalah langkah ketika pengunjung memilih unduh dan sistem menghasilkan bukti. | `kirimBerkasBukti()`; Sistem → Pengunjung/halaman bukti | Implementasi membuat PNG dan memulai download di browser; tidak mengirim/upload berkas ke backend. Arah pesan Sistem → Pengunjung juga berisiko menjadi panah class ke actor. | Ganti input awal dengan pesan aktor ke halaman berupa tindakan UI (mis. “memilih Unduh Bukti”, tanpa mengarang nama method). Di dalam lifeline halaman gunakan method aktif `unduhBuktiPemesanan()`. Gambarkan `downloadBlob()` sebagai aktivasi internal bila ingin menyertakan mekanisme browser. Tampilkan hasil unduhan sebagai efek UI, bukan panah class → actor. | Memperbaiki arah komunikasi aktor dan tanggung jawab lifeline. Nama method yang dipakai adalah method yang ada dan aktif, camelCase serta diakhiri `()`. Pesan internal berurutan; return teknis memakai garis putus-putus. |
| 5 | **SD-UC04-05 — Sesi Sudah Tidak Tersedia** | Belum dapat dipastikan; rujukan sementara adalah cabang ketika pengunjung memilih sesi tidak tersedia. | `tampilkanPemberitahuanSesiTerisi()`; Sistem → HalamanJadwalLapangan | Helper bernama itu hanya mengembalikan string dan tidak mengendalikan modal. `handleCellClick()` menetapkan state pesan dan komponen React merender modal. Data status juga sudah datang pada jadwal mingguan. | Ganti pesan tersebut dengan urutan UI: aktor memilih sel yang statusnya tidak tersedia → lifeline HalamanJadwalLapangan menjalankan `handleCellClick()` (self-call) → UI merender modal dalam lifeline halaman. Jika status berasal dari jadwal yang sudah dimuat, sertakan sebagai konteks/return dari pemuatan jadwal sebelumnya, bukan request tanggal baru. Jangan menambah fungsi renderer baru. | Self-message menggambarkan tanggung jawab komponen yang benar; render React tidak harus dipaksakan menjadi method terpisah. Jangan gunakan Database lifeline. Return dari request yang memang ada tetap garis putus-putus. |
| 6 | **SD-UC06-06 — Slot Bentrok dengan Pemesanan** | Belum dapat dipastikan; rujukan sementara: submit perubahan slot dan cabang konflik. | `tampilkanPemberitahuanSlotSedangDipesan()`; Sistem → HalamanJadwal | Server melakukan lock dan cek booking aktif/payment pending, mengembalikan HTTP 409. UI menangkap error, mengisi `drawerError`, lalu menampilkan alert. Helper pemberitahuan tidak dipanggil. | Pertahankan `simpanSlot()` sebagai panggilan penyimpanan dari halaman. Gambar respons konflik dari Sistem sebagai return putus-putus dengan hasil HTTP 409/error. Pada aktivasi halaman, tunjukkan state `drawerError`/render alert sebagai tanggung jawab UI; jangan menjadikannya pesan method dari helper pasif dan jangan menambah request reload pada jalur konflik. | Return error adalah balasan ke pemanggil, bukan panggilan Sistem ke halaman. Urutan memperlihatkan validasi server sebagai penjaga konflik dan presentasi alert sebagai tanggung jawab React. Tanpa Database lifeline dan tanpa method baru. |

### Catatan tentang penamaan method

`perbaruiStatusPembayaran()` merupakan nama wrapper frontend yang ada dan dipanggil untuk GET status, walaupun namanya dapat terdengar seperti operasi write. Jangan mengganti nama fungsi source. Di diagram, jelaskan maknanya melalui note/jenis request dan pisahkan update status server sebagai kerja internal route. Jangan memberi nama method baru kepada route anonim atau query SQL. Pesan dari UI yang merupakan tindakan pengguna boleh ditulis sebagai aksi biasa; aturan camelCase + `()` berlaku pada pemanggilan method antarobjek.

## 22 temuan yang cukup dijelaskan tanpa perubahan diagram

| No. analisis | Diagram / pesan | Penjelasan yang disarankan | Bentuk dokumentasi |
|---:|---|---|---|
| 1 | SD-UC04-01 — `ambilJadwalTanggal()` | Jadwal diambil mingguan; filter tanggal dan pilihan slot menggunakan data/state yang telah dimuat. Tidak ada GET khusus setiap tanggal. | Catatan implementasi dan pembagian Sistem–halaman. |
| 2 | SD-UC04-02 — `ambilJadwalTanggal()` (pemilihan tanggal awal) | Perubahan minggu mengubah `weekStart` sehingga request mingguan baru terjadi; pilihan tanggal di dalam minggu memakai state/filter. | Catatan alur data dimuat dan state UI. |
| 3 | SD-UC04-02 — `ambilJadwalTanggal()` (pilihan tanggal/sesi berikutnya) | Klik sesi memilih objek slot lokal; bukan fetch baru. | Penjelasan representasi state React. |
| 4 | SD-UC04-05 — `ambilJadwalTanggal()` | Status sesi tersedia/terisi/pending ikut response jadwal; UI memakai status tersebut saat slot dipilih. Konflik akhir create-payment tetap divalidasi di server. | Catatan data jadwal dan pembagian validasi UI/server. |
| 8 | SD-UC04-03 — `lepasSesi()` | Hold didasarkan pada row payment pending; perubahan status payment membuat slot tidak lagi dianggap ditahan. Record jadwal umum tidak perlu dihapus atau dikosongkan. | Catatan lifecycle payment/availability. |
| 9 | SD-UC04-07 — `lepasSesi()` | Expiry mengubah status pending; availability terbaca dari query status. Tidak ada mutasi slot terpisah. | Catatan lifecycle timeout. |
| 15 | SD-UC06-03 — `lihatDetailPemesanan()` | Detail pemesanan ikut response jadwal; drawer menampilkan data yang telah dimuat. | Catatan payload gabungan. |
| 16 | SD-UC06-04 — `lihatDetailPemesanan()` | Detail lokal ditampilkan lebih dulu; pembatalan merupakan request terpisah. | Catatan pembagian view/action. |
| 17 | SD-UC06-03 — `ambilDetailPemesan()` | Data pemesan sudah menjadi bagian response jadwal, bukan fetch detail saat drawer terbuka. | Catatan payload gabungan. |
| 18 | SD-UC06-04 — `ambilDetailPemesan()` | Pemilihan slot memakai properti dalam item yang sudah dimuat. | Catatan state UI/payload. |
| 20 | SD-UC07-01 — `ambilDataPembayaran()` | Daftar pembayaran memuat data drawer; pemilihan item mengisi state lokal. | Catatan payload daftar. |
| 21 | SD-UC07-02 — `ambilDataPembayaran()` | Tidak ada fetch detail kedua ketika item dipilih. | Catatan state drawer. |
| 22 | SD-UC08-03 — `ambilDataPembayaran()` | Data pembayaran berasal dari halaman/daftar pembayaran, terpisah dari GET notifikasi. | Catatan pemisahan konteks/lifeline halaman. |
| 23 | SD-UC07-02 — `ambilStatusPembayaran()` | Pembatalan form menutup drawer dan tidak mengubah status server; tidak perlu refresh status. | Catatan state lokal. |
| 24 | SD-UC08-01 — `periksaStatusPembayaran()` | Filter unpaid/late dan pencocokan notifikasi dilakukan backend saat sinkronisasi daftar. | Catatan query dan tanggung jawab Sistem. |
| 25 | SD-UC08-02 — `periksaStatusPembayaran()` | Hasil query kosong menyebabkan empty state; bukan pemanggilan helper tambahan. | Catatan cabang hasil kosong/UI. |
| 26 | SD-UC08-03 — `periksaStatusPembayaran()` | Perubahan lunas dan penghapusan notifikasi terkait terjadi di route pembayaran; bukan helper frontend. | Catatan transaksi lifecycle notifikasi. |
| 27 | SD-UC08-01 — `identifikasiMemberPerluDiingatkan()` | Kandidat reminder dipilih oleh kondisi SQL pada sync. | Catatan pembagian tugas route/query. |
| 28 | SD-UC08-02 — `identifikasiMemberPerluDiingatkan()` | Query tidak menghasilkan kandidat, kemudian UI menampilkan daftar kosong. | Catatan cabang query/UI. |
| 29 | SD-UC08-03 — `identifikasiMemberPerluDiingatkan()` | Status lunas dikecualikan dari kandidat; row notifikasi terkait dihapus. | Catatan lifecycle status. |
| 30 | SD-UC08-01 — `simpanNotifikasi()` | Insert terjadi bersyarat di `syncMissingNotifications()` saat GET notifikasi, bukan lewat helper passthrough. | Catatan route/query dan sinkronisasi idempotent. |
| 31 | SD-UC08-03 — `simpanNotifikasi()` | Cabang lunas menghapus notifikasi terkait; tidak menyimpan reminder baru untuk pembayaran lunas. | Catatan alur cabang lunas. |

## Diagram yang tidak perlu diubah

Diagram berikut tidak memuat salah satu dari enam baris PERLU PENYESUAIAN DIAGRAM, sehingga tidak memerlukan edit berdasarkan 31 temuan ini. Catatan penjelasan yang relevan tetap bisa disertakan pada laporan implementasi:

- SD-UC04-02 — Ganti Pilihan Tanggal atau Sesi.
- SD-UC06-01 — Mengelola Jadwal.
- SD-UC06-03 — Lihat Detail Pemesanan.
- SD-UC06-04 — Batalkan Pemesanan.
- SD-UC06-05 — Informasi Belum Lengkap.
- SD-UC07-01 — Perbarui Status Pembayaran Member.
- SD-UC07-02 — Batalkan Perubahan Status Pembayaran Member.
- SD-UC08-01 — Lihat Notifikasi.
- SD-UC08-02 — Tidak Ada Notifikasi.
- SD-UC08-03 — Notifikasi Hilang Setelah Lunas.

SD-UC04-01, SD-UC04-03, SD-UC04-04, SD-UC04-05, SD-UC04-07, dan SD-UC06-06 memiliki usulan penyesuaian; pesan lain pada diagram yang sama tidak otomatis perlu diubah.

## Ketentuan UML dan konsistensi skenario

- Tidak menambahkan lifeline **Database**. Operasi SQL tetap digambarkan sebagai aktivitas internal Sistem atau dijelaskan lewat note.
- Tidak membuat panah dari class/lifeline sistem menuju actor. Actor memulai aksi; response UI ditunjukkan sebagai hasil pada halaman atau return yang sah sesuai notasi diagram.
- Semua nama pemanggilan method yang ditampilkan sebagai method tetap camelCase dan berakhiran `()`. Aksi actor, event timer, HTTP response, guard, dan note bukan method; jangan diberi nama fungsi fiktif.
- Return/response digambar dengan garis putus-putus.
- Pertahankan lifeline yang sudah ada sejauh tanggung jawabnya masih benar. Bila receiver harus diperjelas, gunakan lifeline Sistem/halaman/service yang memang mewakili alur, bukan Database.
- Jangan memasukkan nilai contoh (nominal, nama pengguna, order ID, atau data lain) ke dalam nama pesan.
- Pertahankan ukuran, warna, font, tata letak, dan gaya visual diagram. Usulan hanya mengenai label, arah, dan jenis pesan yang memang salah merepresentasikan proses.
- Pesan yang merupakan render/state React dapat dijelaskan sebagai tanggung jawab halaman, bukan diwujudkan sebagai method baru.

## Urutan pengerjaan yang direkomendasikan

1. Cocokkan nomor langkah skenario untuk keenam ID dengan PDF Skenario Use Case final; jangan memindahkan urutan proses sebelum tahap ini selesai.
2. Revisi SD-UC04-07 lebih dahulu karena gambar E3 menunjukkan timeout, pembaruan payment, dan pelepasan hold dalam satu rangkaian yang perlu dibedakan dengan jelas.
3. Revisi SD-UC04-01 dan SD-UC04-03 untuk memisahkan polling/status dari pembatalan/payment update.
4. Revisi SD-UC04-04 agar unduh bukti dan arah aktor sesuai implementasi browser.
5. Revisi SD-UC04-05 dan SD-UC06-06 untuk menggambarkan state/error dan render alert tanpa helper passthrough.
6. Periksa ulang aturan dosen: lifeline, arah panah, nama method, return putus-putus, dan konsistensi visual. Jangan mengubah 10 diagram yang tidak terdampak tanpa bukti lain.

## Ringkasan usulan

Usulan menyentuh enam kemunculan pada enam diagram, tidak memerlukan perubahan source code, dan tidak menambah nama fungsi. Sebanyak 22 kemunculan lainnya cukup disertai penjelasan arsitektur; tiga kemunculan yang sudah terpenuhi tidak perlu perubahan diagram. Nomor langkah Skenario Use Case belum dicantumkan sebagai angka karena bukti teks final belum terverifikasi. Tidak ada diagram yang diedit pada tahap ini.
