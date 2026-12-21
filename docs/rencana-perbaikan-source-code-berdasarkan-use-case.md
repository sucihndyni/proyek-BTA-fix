# Rencana Perbaikan Source Code Berdasarkan Use Case BTA

## Tujuan dan batas pekerjaan

Ini merupakan analisis rencana, bukan implementasi. Acuan: `docs/audit-kesesuaian-source-use-case-specification.md`, Skenario/Use Case Specification final, Sequence Diagram final, Rangkuman Fungsi v4, source terbaru, serta audit/analisis sebelumnya. Tidak ada source, database, `.env`, konfigurasi, data, Sequence Diagram, atau Use Case Specification yang diubah. Working tree telah memiliki perubahan sebelum pekerjaan ini dan perubahan itu dipertahankan.

PDF Sequence Diagram final dirujuk sebagai 28 diagram pada PDF ditambah SD-UC04-07/UC04.E3 dari gambar yang diberikan pengguna, total referensi 29 diagram. Laporan ini menganalisis alur dan keputusan yang perlu diselesaikan; tidak merevisi diagram.

## Ringkasan keputusan

| Area | Kesimpulan | Keputusan sebelum implementasi |
|---|---|---|
| UC-04 pengambilan jadwal | GET jadwal menjalankan rekonsiliasi pembayaran kedaluwarsa yang dapat menghubungi Midtrans dan memutasi payment/booking/hold. Fetch jadwal pada diagram tidak menunjukkan side effect tersebut. UC-04.E3 memang mensyaratkan timeout dan release, tetapi tidak menetapkan GET jadwal sebagai pemicu. | Jangan menghapus atau memindahkan pemanggilan sebelum dipastikan trigger expiry lain dapat menjaga settlement serta status slot tetap benar. Minta keputusan pemilik Use Case/Sequence Diagram. |
| UC-04 alur expiry | Source memiliki transaksi, row lock, pengecekan status gateway, finalisasi pembayaran paid, dan release untuk expired/canceled/failed. | Pisahkan kontrak read dari settlement bila disetujui, tetapi jangan menghilangkan validasi/locking/transaction. |
| UC-05 field member | Source menerima slot kosong dan iuran kosong/0; dues dihitung server dari slot dan tarif. Narasi skenario menyebut pemilihan jadwal, namun tidak tegas menjadikannya wajib untuk semua jenis member. Instruksi UI sebelumnya menyebut iuran/jadwal boleh kosong. | Pertahankan optionalitas sampai aturan tertulis menjelaskan nominal manual vs hitung otomatis, jadwal kosong, dan tarif. |
| UC-08 notifikasi | Sequence menjalankan pemeriksaan/reminder dalam alur pemuatan halaman. Skenario menyebut “secara berkala/sebelumnya”. Source sinkronisasi pada GET dashboard/count/notifikasi; scheduler tidak ditemukan. Reminder lunas dihapus berdasarkan ID pembayaran. | Klarifikasi arti “berkala”. Keputusan proyek sebelumnya adalah page-load sync dan tanpa scheduler; jangan menambah scheduler tanpa keputusan baru. |

## UC-04: jadwal publik dan rekonsiliasi pembayaran kedaluwarsa

### Implementasi aktual

1. `GET /api/public/jadwal` terdaftar di `server/src/routes/public.ts:547-559`, lalu memanggil `syncExpiredPendingPaymentsWithGateway()` di baris 557 sebelum mengambil data jadwal.
2. Fungsi sinkronisasi di `server/src/routes/public.ts:425-509` memilih pembayaran `pending` yang `kedaluwarsa_pada` sudah lewat (426-430). Bila Midtrans terkonfigurasi, status gateway dicek untuk setiap order (436-451).
3. Setiap hasil diproses dalam transaksi dan payment dikunci dengan `FOR UPDATE OF p` (455-470). Fungsi melewati transaksi yang sudah tidak pending (472-476).
4. Jika gateway menyatakan pembayaran paid, `finalizePaidTransaction()` dipanggil (478-484). Untuk hasil lain, status payment diperbarui dan `lepasSesi()` dapat melepaskan hold (485-497). Perubahan di-commit atau rollback (499-507).
5. Sinkronisasi yang sama juga dipanggil sebelum POST payment baru (`public.ts:676-680`) serta ketika GET jadwal admin dimuat dan ketika PUT jadwal diproses (`server/src/routes/admin.ts:1294`, `:1462`). GET status transaksi melakukan rekonsiliasi per order melalui alur polling (sekitar `public.ts:951-1074`).

### Perbandingan dengan Use Case dan Sequence Diagram

- Sequence jadwal publik menggambarkan buka jadwal → ambil jadwal → tampilkan jadwal. Tidak ada pesan eksplisit untuk scan semua order expired, call Midtrans, mengubah payment, memfinalisasi booking atau melepas hold dalam operasi baca jadwal.
- UC-04.01 menetapkan hold dan pembayaran QRIS. UC-04.E3 menetapkan setelah batas waktu tanpa konfirmasi pembayaran menjadi kedaluwarsa, sesi dilepas, lalu pengunjung diberi pemberitahuan. Ini mendukung proses expiry/release, tetapi tidak menetapkan GET jadwal sebagai trigger.
- Efek samping nyata pada GET: dapat memanggil Midtrans untuk order lama, mengubah status payment, memfinalisasi booking bila sudah paid, atau melepaskan hold. Karena itu route yang terlihat sebagai pembacaan jadwal juga mengubah state transaksi.
- GET jadwal admin melakukan hal serupa. Temuan ini bukan hanya berlaku bagi pengunjung publik.

### Apakah tanggung jawab perlu dipisah?

Pemisahan kontrak read dan rekonsiliasi akan membuat tanggung jawab lebih jelas, tetapi menghapus panggilan dari GET tanpa pengganti tidak aman. Pending expired bisa tetap terlihat sebagai hold atau menghambat pemilihan slot. Menganggap slot bebas berdasarkan waktu lokal saja juga berisiko jika gateway sebenarnya sudah menerima pembayaran.

Pilihan desain yang perlu diputuskan:

1. **Sinkronisasi tetap bagian pemuatan jadwal.** Sequence/Use Case perlu secara eksplisit mengakui internal reconciliation saat GET. Ini mempertahankan perilaku sekarang, tetapi GET tetap memutasi transaksi dan melakukan call ke gateway.
2. **Pisahkan pembaca dan command expiry.** GET jadwal hanya membaca; pemicu lain yang disetujui menjalankan rekonsiliasi. Sebelum ini diterapkan, harus dibuktikan hold expired dibersihkan walaupun pengunjung menutup halaman dan paid-late tidak salah dianggap expired.
3. **Command rekonsiliasi eksplisit terpisah dari query.** Pemanggilan tetap dapat terjadi saat halaman dijadwalkan, tetapi tanggung jawab dan error dapat dicatat terpisah. Ini tetap memutasi state ketika load; perlu keputusan apakah sesuai urutan Sequence Diagram.

**Rekomendasi paling aman:** jangan menghapus atau memindahkan sinkronisasi sebelum pemilik skenario menetapkan trigger expiry. Bila disetujui, pisahkan tanggung jawab baca dari command dengan tetap menggunakan gateway verification, transaksi, row lock, idempotent status transition, dan release/finalization yang sudah ada. Rancang regresi sebelum perubahan agar tidak menurunkan pembayaran yang sudah paid atau membiarkan slot stale.

## Analisis konflik UC-04, UC-05, dan UC-08

| UC | Use Case Specification | Sequence Diagram | Source saat ini | Keputusan yang diperlukan | Risiko jika keputusan salah |
|---|---|---|---|---|---|
| UC-04 — fetch dan expiry | Main flow menampilkan slot, menahan sesi, membuat QRIS dan menyelesaikan pembayaran. E3 mengharuskan expiry lalu release setelah timeout. | Jadwal diambil/ditampilkan; E3 memiliki pemeriksaan waktu, status expired, release dan notifikasi. Tidak ada pesan bahwa fetch jadwal merekonsiliasi order lain. | GET public jadwal `public.ts:557` dan GET admin jadwal `admin.ts:1294` memanggil sync. Sync dapat cek gateway, mengunci transaksi, finalisasi paid atau update status/release (`public.ts:425-509`). POST payment dan PUT jadwal juga memanggilnya. | Apakah rekonsiliasi bagian dari fetch atau pemicu expiry terpisah? Bila terpisah, apa trigger yang menjaga paid-late dan availability tetap benar? | Menghapus tanpa trigger pengganti dapat membiarkan hold stale. Menghapus gateway check/locking dapat melepas slot yang sebenarnya paid. Mempertahankan tanpa pemodelan membuat GET punya side effect yang tersembunyi dari Sequence. |
| UC-05 — create member/slot/iuran | UC-05.01 menyebut pengisian informasi dan pemilihan lapangan/jadwal sebelum simpan; 5.E1/5.E2 mengatur data wajib dan duplikasi. Percakapan sebelumnya secara eksplisit meminta iuran dan jadwal boleh kosong. | Sequence tambah member menunjukkan pemilihan lapangan/jadwal dan persist; tidak mendefinisikan formula iuran atau requiredness setiap field untuk seluruh jenis member. | POST `admin.ts:903-919` memvalidasi identity/date/angka iuran; frontend mengirim 0 bila kosong; jadwal kosong menjadi array kosong. Nominal disimpan dihitung server dari jadwal (`admin.ts:1003-1013`, `memberDues.ts:18-20`), bukan mengambil nilai nominal yang diketik. Tagihan dan notifikasi dibuat pada transaksi yang sama. | Apakah nilai iuran manual harus dipakai atau auto-calculated? Apakah slot kosong valid pada jenis member tertentu? Apakah rate/faktor empat minggu merupakan aturan bisnis resmi? | Membuat field wajib dapat menolak kondisi yang pengguna minta opsional. Menggunakan nilai manual tanpa definisi dapat menghasilkan tagihan tidak konsisten. Auto-calculation dengan rate/faktor yang belum disahkan dapat menagih nominal yang salah. |
| UC-05 — edit relasi jadwal (risiko tambahan) | Use Case/Sequence yang tersedia merinci tambah, cancel, nonaktif/aktif, search dan error; alur edit jadwal member tidak tergambar terperinci. | Tidak ada urutan lock, pemeriksaan visitor booking/pending, lalu pertukaran slot untuk edit member. | PUT edit mengecualikan member sendiri pada duplicate check. Pemeriksaan jadwal (`admin.ts:1140-1169`) hanya cek slot milik member lain dan keberadaan; tidak ada row lock/booking/pending check sebelum jadwal lama dilepas dan slot baru dipasang (`:1196-1206`). | Apakah perubahan jadwal melalui edit member masuk cakupan UC-05 yang harus tunduk pada guard UC-06? | Tanpa pengaman bisa terjadi race/slot overlap; menambah guard tanpa aturan dapat menolak perubahan yang dibolehkan bisnis. |
| UC-08 — reminder | Skenario 8.1/8.A1 menyebut status pembayaran diperiksa “secara berkala” dan reminder tersedia sebelum halaman dibuka. 8.A2 meminta hanya reminder yang sudah lunas dihapus dan reminder member lain dipertahankan. | UC-08.01 melakukan periksa/identifikasi/simpan setelah halaman dibuka, lalu ambil/tampilkan. 8.02 menampilkan kosong; 8.03 menghapus reminder terkait dan mempertahankan lainnya. | `syncMissingNotifications()` (`admin.ts:497-520`) dipanggil GET dashboard/count/notifikasi (`:661`, `:750`, `:766`), tanpa scheduler. PUT lunas menghapus notifikasi dengan `WHERE id_pembayaran_member = $1` dalam transaksi (sekitar `:1855`). | Apakah “berkala/sebelumnya” berarti sync saat request data, atau pemeriksaan otomatis tanpa admin request? Keputusan proyek sebelumnya menetapkan page-load sync tanpa scheduler. | Scheduler menambah writes di luar aktivitas admin; menghilangkan sinkronisasi GET tanpa pengganti bisa menunda reminder; delete yang tidak dibatasi ID dapat menghapus reminder lain. |

## Daftar rencana perbaikan

### Perbaikan dengan dasar jelas

| Prioritas | Use Case | Fungsi | Masalah | Rekomendasi | Risiko | Pengujian yang diperlukan |
|---|---|---|---|---|---|---|
| P0, persiapan saja | UC-04 | `syncExpiredPendingPaymentsWithGateway()` | Operasi punya side effect penting dan dipanggil dari beberapa request; belum ada bukti runtime terisolasi untuk race/status gateway. | Sebelum refactor, buat/siapkan karakterisasi alur dengan fake gateway dan database disposable. Uji existing transaction/lock dan seluruh mapping outcome tanpa mengubah aturan. | Jangan jalankan terhadap database development/data lama atau Midtrans production. | paid-late, pending expired, failed/canceled, gateway error, callback race, duplicate GET, release tepat satu kali, rollback saat gagal. |
| P0, keputusan trigger tertunda | UC-04 | `ambilJadwalMingguan()` / GET jadwal public/admin | Fetch juga menjalankan rekonsiliasi pembayaran. | Tunda perubahan source sampai pilihan trigger di atas diputuskan. | Stale hold atau slot yang dilepas keliru; perubahan status transaksi saat GET. | GET schedule dengan fixture expired/paid, polling, availability check, compare DB before/after, concurrent callback. |
| P1, verifikasi saja | UC-05 | `periksaKelengkapanData()`, `periksaKeunikanData()`, `periksaBentrok()`, `simpanMember()` | Jalur create memiliki validasi, normalisasi, lock, conflict checks, transaksi dan rollback yang merupakan syarat jelas. Audit tidak menemukan dasar cukup untuk mengubah aturan itu. | Pertahankan implementasi. Pastikan pengujian route yang tersedia membuktikan konflik/rollback pada test DB; tambahkan test saja bila ditemukan gap dan telah disetujui. | Test pada DB development dapat membuat member, jadwal, payment dan notifikasi; gunakan fixture terisolasi. | Payload wajib kosong; nomor format berbeda; satu slot bentrok; hold pending; konflik slot kedua menyebabkan seluruh create rollback; tidak ada data parsial. |

### Perbaikan yang menunggu keputusan spesifikasi

| Prioritas | Use Case | Fungsi | Masalah | Rekomendasi | Risiko | Pengujian yang diperlukan |
|---|---|---|---|---|---|---|
| P1 | UC-04 | GET jadwal dan `syncExpiredPendingPaymentsWithGateway()` | Pemicu expiry tidak ditetapkan oleh diagram, sementara proses menjaga payment/slot consistency. | Putuskan apakah sinkronisasi bagian dari GET atau command terpisah; pertahankan gateway verification, lock, transaksi, finalization, release. | Paid-late salah expired, slot stale, atau side effect tersembunyi. | Fake gateway + DB disposable: expired/paid/pending/error/canceled; bersaing dengan webhook/poll; tampilan availability konsisten. |
| P1 | UC-05 | `periksaKelengkapanData()`, `calculateMemberMonthlyDues()` | Optionality dan formula dues tidak sepenuhnya ditentukan dokumen. | Klarifikasi nilai manual vs kalkulasi, slot kosong, rate, faktor periode, dan tagihan. Sesudah itu selaraskan field UI/API/backend dalam satu keputusan. | Member yang sah ditolak atau tagihan bernilai salah. | Slot kosong/1/banyak; dues kosong/0/manual; tagihan vs nilai member; create/edit dan rollback terkait. |
| P2 | UC-05/UC-06 | PUT edit member, jadwal | Edit jadwal member tidak memakai row lock/booking/pending guard yang digunakan add/update. Cakupan edit tidak jelas dari diagram. | Klarifikasi cakupan. Jika menjadi alur resmi, rancangkan guard transaksi sebelum mengubah relasi jadwal. | Race/conflict dengan visitor booking atau penolakan perubahan yang sebenarnya legal. | Concurrent admin edits, active booking, pending payment, konflik di salah satu slot, rollback mempertahankan relasi awal. |
| P2 | UC-08 | `syncMissingNotifications()` | Frasa pemeriksaan berkala ambigu terhadap urutan page-load. | Pertahankan keputusan tanpa scheduler sampai pemilik spesifikasi menyatakan lain. | Menambah scheduler dapat membuat notifikasi tanpa halaman dibuka; menghapus page-load sync dapat membuat reminder terlambat. | unpaid/late, semua paid, reminder target saja dihapus, reminder member lain bertahan, request sinkron berulang/idempotensi. |

### Fungsi yang tidak perlu diubah

| UC | Fungsi/kelompok | Alasan |
|---|---|---|
| UC-04 | QRIS charge, callback, signature verification, payment finalization, release, bukti pemesanan | Tanggung jawab sudah dilakukan melalui service/route berbeda nama. Jangan menambah wrapper kosmetik; jangan melemahkan transaksi, lock atau verifikasi callback. |
| UC-05 | Normalisasi duplikat; create member transaction; deactivation yang melepas jadwal dan mempertahankan riwayat pembayaran | Sesuai peran validasi dan skenario nonaktif. Tidak ada dasar menghapus history. |
| UC-06 | Empat pesan detail pemesanan; catatan cancel | Payload jadwal mingguan menyediakan data untuk drawer React; cancel menerima catatan opsional/default. Fungsi detail terpisah tidak diperlukan. |
| UC-07 | Cancel draft dan render status/toast | Pembatalan draft menutup state tanpa PUT, sesuai alur pembatalan; rendering merupakan UI state. |
| UC-08 | Identifikasi, simpan dan hapus reminder berdasarkan SQL/ID pembayaran | Proses ada di sinkronisasi/payment route dan penghapusan dibatasi pada payment target. Jangan membuat fungsi tambahan untuk menyamakan nama. Jangan menambah scheduler tanpa keputusan baru. |

## Urutan implementasi paling aman

1. Klarifikasi trigger rekonsiliasi UC-04; ini melibatkan uang, slot, callback gateway dan data transaksi.
2. Siapkan bukti/test terisolasi sebelum perubahan UC-04. Uji payment paid setelah waktu lokal habis, expired hold, gateway error dan callback bersamaan.
3. Klarifikasi optionality/rumus dues UC-05. Pertahankan instruksi opsional dari pengguna sambil memastikan spesifikasi tertulis final tidak mewajibkan hal berbeda.
4. Tentukan apakah edit relasi jadwal member masuk cakupan. Baru jika ya, implementasikan lock/check visitor booking/pending secara atomik.
5. Klarifikasi UC-08 “berkala”; sampai ada keputusan baru, ikuti keputusan proyek yang sudah ada: sync saat load, tanpa scheduler.
6. Implementasikan hanya perubahan yang disepakati, lalu jalankan tes di database disposable dan uji runtime browser terisolasi. Jangan menggunakan DB development untuk pengujian mutasi tanpa persetujuan.

## Apa yang aman dimulai tanpa klarifikasi?

Belum ada perubahan **perilaku source code** yang dapat dinyatakan wajib dan aman tanpa klarifikasi. Menghapus sync dari GET berisiko meninggalkan hold stale; mengubah field/rumus UC-05 dapat melanggar optionality yang sudah diminta; menambah scheduler UC-08 berlawanan dengan keputusan proyek saat ini.

Pekerjaan aman berikutnya adalah verifikasi/karakterisasi menggunakan fake Midtrans dan database disposable, bukan perubahan alur bisnis. Jika pengujian yang tersedia tidak mencakup race/rollback atau dues, penambahan test terisolasi dapat disiapkan setelah izin pengujian diberikan. Untuk source, tunggu keputusan UC-04 dan UC-05; UC-08 tetap tanpa scheduler kecuali ada keputusan tertulis baru.

## Kesimpulan

Temuan utama UC-04 memerlukan keputusan tentang trigger expiry, bukan penghapusan langsung fungsi sinkronisasi. UC-05 memerlukan definisi final atas optionality serta nominal iuran; slot dan iuran kosong sudah diizinkan dalam instruksi UI sebelumnya, sehingga tidak boleh dibuat wajib berdasarkan inferensi dari diagram. UC-08 memiliki perbedaan redaksi tentang waktu pemeriksaan, tetapi keputusan proyek saat ini tetap page-load sync tanpa scheduler. Tidak ada perubahan source yang dilakukan atau dinyatakan aman untuk dimulai sebelum keputusan yang disebutkan tersedia.
