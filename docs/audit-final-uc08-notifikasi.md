# Audit Final UC-08 — Notifikasi Pengingat Pembayaran Member

## Ruang lingkup

Audit ini membaca Sequence Diagram final (`SD-UC08-01`, `SD-UC08-02`, dan `SD-UC08-03`), Skenario Use Case final (UC-08, termasuk 8.1, 8.A1, dan 8.A2), Rangkuman Fungsi Sequence Diagram v4, laporan `docs/analisis-lanjutan-fungsi-sequence-v4.md`, serta source terbaru di `src/` dan `server/src/`. Tidak ada source, UI, database, konfigurasi, PDF, atau skenario yang diubah. Tidak ada pengujian runtime atau perubahan data yang dijalankan.

## Ringkasan keputusan

**Keputusan: PERLU KLARIFIKASI DOSEN.**

Source mengisi notifikasi saat endpoint dashboard, jumlah notifikasi, atau daftar notifikasi diminta. Sequence Diagram menempatkan pemeriksaan status, identifikasi, dan penyimpanan sebagai bagian alur ketika halaman notifikasi dibuka. Skenario menyebut sistem sebelumnya telah memeriksa pembayaran “secara berkala” dan menyiapkan notifikasi. Kalimat tersebut dapat berarti sinkronisasi berkala saat data dimuat, tetapi dapat pula dipahami sebagai proses latar belakang terjadwal. Dokumen yang diperiksa tidak menetapkan secara tegas adanya scheduler/cron atau frekuensi waktunya. Karena itu bukti belum cukup untuk memutuskan perlu perubahan source; makna “berkala” perlu dikonfirmasi.

| Pertanyaan | Fakta source | Penilaian |
|---|---|---|
| Ada pemeriksaan dan pembuatan notifikasi? | Ya. `syncMissingNotifications()` mencari tagihan unpaid/late tanpa notifikasi dan memasukkan notifikasi yang belum ada. | Proses aktual ada dan dijalankan pada request tertentu. |
| Dijalankan otomatis di latar belakang? | Tidak ditemukan scheduler/cron/timer di backend. | Source tidak melakukan pemeriksaan periodik independen dari request. |
| Apakah halaman Notifikasi memicu pemeriksaan? | Ya. `GET /api/admin/notifikasi` memanggil sinkronisasi sebelum mengambil daftar. | Sesuai urutan interaksi Sequence Diagram saat halaman dibuka. |
| Apakah lunas menghapus notifikasi terkait saja? | Ya. DELETE dibatasi dengan `id_pembayaran_member` yang sedang diperbarui dan berada dalam transaksi yang sama. | Notifikasi pembayaran/member lain tidak ikut dihapus oleh query tersebut. |

## Alur aktual di source

### Pembukaan halaman Notifikasi

1. Komponen `AdminNotifikasiPage` menjalankan `loadNotifikasi()` melalui `useEffect` saat halaman dipasang (`src/pages/admin/AdminNotifikasiPage.tsx:13-32`).
2. `loadNotifikasi()` memanggil `lihatNotifikasi()` (`AdminNotifikasiPage.tsx:17`). Service tersebut meneruskan pemanggilan ke `fetchAdminNotifikasi()` (`src/services/adminApi.ts:84-90`).
3. `fetchAdminNotifikasi()` mengirim request `GET /api/admin/notifikasi` (`adminApi.ts:84-86`).
4. Route `GET /notifikasi` menunggu `syncMissingNotifications()` sebelum menjalankan SELECT daftar notifikasi (`server/src/routes/admin.ts:764-784`). Dengan mount route admin di bawah prefix `/api/admin`, endpoint aktualnya adalah `GET /api/admin/notifikasi`.
5. `syncMissingNotifications()` memilih baris `pembayaran_member` berstatus `belum_membayar` atau `terlambat_membayar` yang belum memiliki baris `notifikasi` (`server/src/routes/admin.ts:497-503`). Untuk setiap hasil, fungsi membentuk pesan berdasarkan status dan periode lalu menjalankan INSERT (`admin.ts:505-516`).
6. Setelah sinkronisasi, route mengambil notifikasi yang terkait dengan pembayaran berstatus unpaid/late (`admin.ts:767-783`) dan mengirim hasil. UI menampilkan daftar atau keadaan kosong (`AdminNotifikasiPage.tsx:55-91`).

Pemeriksaan/penyimpanan itu terjadi pada setiap request ke endpoint, tetapi query memilih hanya pembayaran yang belum memiliki notifikasi sehingga pemuatan berulang tidak menambahkan duplikat untuk pembayaran yang sudah memiliki baris notifikasi. Filter daftar juga menyembunyikan reminder untuk pembayaran yang bukan lagi unpaid/late.

### Endpoint pemicu sinkronisasi

Pemanggilan aktual `syncMissingNotifications()` ditemukan pada tiga GET route berikut:

| Endpoint | Lokasi pemanggilan | Efek |
|---|---:|---|
| `GET /api/admin/dashboard` | `server/src/routes/admin.ts:659-662` | Sinkronisasi sebelum query data dashboard. |
| `GET /api/admin/notifications/count` | `admin.ts:748-751` | Sinkronisasi sebelum menghitung tagihan unpaid/late. |
| `GET /api/admin/notifikasi` | `admin.ts:764-767` | Sinkronisasi sebelum mengambil daftar reminder. |

Nama fungsi `identifikasiMemberPerluDiingatkan()` tersedia di backend pada `admin.ts:225-228` dan service frontend pada `src/services/adminApi.ts:119-123`. Implementasinya berupa predicate status `belum_membayar` atau `terlambat_membayar`. Namun, pencarian dan penentuan kandidat di alur produksi dilakukan langsung oleh kondisi SQL dalam `syncMissingNotifications()` (`admin.ts:499-503`); predicate bernama itu tidak dipanggil oleh sinkronisasi.

Nama `simpanNotifikasi()` juga tersedia di backend (`admin.ts:429-431`) dan frontend (`adminApi.ts:125-127`), tetapi keduanya hanya mengembalikan objek yang diberikan. Tidak ditemukan pemanggilan yang menyimpan data. Penyimpanan nyata adalah `INSERT INTO notifikasi` di `syncMissingNotifications()` (`admin.ts:509-515`) dan pada route pembaruan pembayaran (`admin.ts:1873-1877`). Jadi, fungsi bernama pada diagram tidak menjadi operasi penyimpanan database aktif; tanggung jawab penyimpanan dijalankan oleh query SQL di route.

### Scheduler atau proses latar belakang

Pemeriksaan source `server/src/` dan `src/` tidak menemukan scheduler/cron yang menjalankan sinkronisasi UC-08. Tiga pemanggilan sinkronisasi yang ditemukan berada di dalam handler GET. Ada `setInterval` pada `src/pages/public/PembayaranQrisPage.tsx` untuk polling status pembayaran QRIS, tetapi itu merupakan alur UC-04 di browser, bukan scheduler notifikasi UC-08. Dengan bukti source yang diperiksa, sinkronisasi notifikasi tidak berlangsung mandiri pada waktu tertentu ketika tidak ada request dashboard/count/notifikasi.

### Pembayaran menjadi lunas dan penghapusan reminder

UI pembayaran mengirim perubahan melalui `simpanStatusPembayaran()` (`src/pages/admin/AdminPembayaranMemberPage.tsx:282`; wrapper berada di `src/services/adminApi.ts:489-515`). Service mengirim PUT ke `/api/admin/pembayaran-member/:id` (`adminApi.ts:489-501`). Backend memvalidasi input dan memulai transaksi (`server/src/routes/admin.ts:1795-1821`), memperbarui satu baris pembayaran berdasarkan ID (`admin.ts:1823-1844`), lalu jika statusnya `sudah_membayar`, menghapus notifikasi dengan kondisi `WHERE id_pembayaran_member = $1` (`admin.ts:1852-1857`). Transaksi baru di-commit setelah langkah tersebut (`admin.ts:1881-1882`); kegagalan masuk ke rollback (`admin.ts:1883-1885`).

Kondisi DELETE membatasi penghapusan pada notifikasi pembayaran yang ID-nya sedang diproses, bukan seluruh notifikasi. Notifikasi pembayaran lain tidak cocok dengan kondisi tersebut sehingga tidak terhapus oleh perintah ini. Pada status selain lunas, route memperbarui atau membuat reminder untuk ID pembayaran itu saja (`admin.ts:1858-1878`). Ini sesuai perilaku UC-08.A2 bahwa reminder LAUGH AND RALLY hilang setelah lunas dan reminder member lain tetap.

## Perbandingan dengan Skenario Use Case

- **UC-08.1 / 8.A1:** skenario menyebut sistem “sudah memeriksa status pembayaran seluruh member secara berkala” sebelum administrator membuka Notifikasi. Source memang memeriksa status pembayaran dan membuat reminder saat data dashboard/count/daftar diminta, tetapi tidak memiliki scheduler latar belakang. Jika “berkala” berarti sinkronisasi setiap kali halaman atau data dimuat, implementasi yang ada sejalan secara fungsi. Jika bermakna pemeriksaan otomatis berulang tanpa request administrator, implementasi belum melakukan itu.
- **UC-08.A2:** skenario menyatakan reminder sudah disiapkan sebelum halaman dibuka. Source dapat menyiapkannya saat endpoint dashboard/count dipanggil sebelumnya, atau tepat saat endpoint daftar notifikasi dipanggil. Skenario tidak secara eksplisit menetapkan mekanisme penjadwalan yang membuatnya harus tersedia sebelum request tersebut.
- **Setelah pembayaran lunas:** source menghapus notifikasi berdasarkan ID pembayaran terkait dalam transaksi, sesuai skenario yang menjaga notifikasi member lain.

Dengan demikian, urutan bisnis inti (mendeteksi pembayaran unpaid/late, menyediakan reminder, menampilkan daftar/kosong, lalu menghapus reminder yang sudah lunas) ada. Ketidakpastian hanya pada waktu/pemicu pemeriksaan yang dimaksud kata “berkala” dan kata “sebelumnya” di skenario.

## Perbandingan dengan Sequence Diagram

- `SD-UC08-01` menggambarkan pembukaan halaman → `lihatNotifikasi()` → `periksaStatusPembayaran()` → `identifikasiMemberPerluDiingatkan()` → `simpanNotifikasi()` → `ambilDaftarNotifikasi()` → `tampilkanDaftarNotifikasi()`. Jalur source aktual sepadan dari sisi urutan layanan: halaman memanggil GET, route menjalankan sinkronisasi (SQL memeriksa status dan menyimpan reminder), lalu SELECT mengembalikan daftar untuk dirender. Pemeriksaan dan insert disatukan dalam `syncMissingNotifications()`, bukan melalui dua helper bernama yang ada.
- `SD-UC08-02` menggambarkan tidak ada kandidat unpaid/late dan menampilkan keadaan kosong. Query sinkronisasi tidak menyisipkan apa pun jika tak ada kandidat; query daftar memberi hasil kosong dan React menampilkan keterangan kosong.
- `SD-UC08-03` menggambarkan perubahan status menjadi lunas, penghapusan reminder terkait, lalu halaman dibuka kembali dengan reminder member lain tetap ada. PUT backend mengubah pembayaran dan menghapus reminder berdasarkan ID pembayaran target dalam satu transaksi; GET daftar berikutnya hanya menampilkan status unpaid/late.

Diagram memodelkan pemeriksaan pada alur pembukaan halaman, bukan secara eksplisit menggambarkan timer atau scheduler terpisah. Nama pesan `identifikasiMemberPerluDiingatkan()` dan `simpanNotifikasi()` tidak merepresentasikan fungsi aktif yang melakukan SQL, tetapi tanggung jawabnya terjadi secara nyata di dalam `syncMissingNotifications()`. Ini merupakan perbedaan pembagian implementasi, sedangkan kebutuhan scheduler tidak dapat disimpulkan hanya dari diagram tersebut.

## Makna “pemeriksaan berkala”

### Fakta dokumen

1. Skenario 8.A1 menggunakan frasa “sistem sudah memeriksa status pembayaran seluruh member secara berkala” sebelum administrator membuka menu Notifikasi.
2. Skenario 8.A2 menyebut sistem sebelumnya mengidentifikasi member unpaid dan menyiapkan reminder sebelum halaman dibuka.
3. Sequence Diagram UC-08 menempatkan pemanggilan pemeriksaan, identifikasi, dan penyimpanan sesudah administrator membuka Notifikasi dan sebelum daftar diambil/ditampilkan.
4. Rangkuman v4 dan `docs/analisis-lanjutan-fungsi-sequence-v4.md` mencatat pemicu source saat dashboard/count/daftar diminta serta tidak ditemukannya scheduler.

### Interpretasi

Kata “berkala” sendiri tidak menyebut interval, proses terjadwal, kondisi sistem ketika administrator tidak aktif, atau scheduler/cron. Karena diagram justru menempatkan pemeriksaan pada rangkaian request halaman, bukti yang tersedia tidak cukup untuk menyatakan scheduler otomatis sebagai syarat wajib. Namun frasa “sudah” dan “sebelumnya” di skenario memberi ruang bagi pembacaan bahwa pemeriksaan harus terjadi sebelum halaman Notifikasi dibuka. Perlu konfirmasi apakah maksud skenario adalah (a) sinkronisasi setiap kali dashboard/count/daftar dimuat, atau (b) pemeriksaan terjadwal di latar belakang.

## Rekomendasi

1. Konfirmasikan kepada dosen apakah istilah “secara berkala” dan “sebelumnya menyiapkan notifikasi” mengharuskan pemeriksaan latar belakang tanpa request.
2. Jika dimaksud sinkronisasi saat halaman/data dimuat, source saat ini sudah menjalankan proses pada endpoint GET terkait dan urutan di `SD-UC08-01` terpenuhi secara tanggung jawab, meski SQL terkonsolidasi dalam satu fungsi.
3. Jika dimaksud scheduler latar belakang, barulah ada kebutuhan perubahan source; audit ini tidak membuat atau mengusulkan implementasi scheduler sebelum penafsiran tersebut dipastikan.
4. Jangan menganggap `identifikasiMemberPerluDiingatkan()` atau `simpanNotifikasi()` sebagai fungsi penyimpan aktif: implementasi aktifnya adalah SQL pada `syncMissingNotifications()`.

## Kesimpulan akhir

Alur notifikasi memiliki proses nyata untuk memilih pembayaran belum/terlambat, membuat reminder yang belum tersedia, mengembalikan daftar/kondisi kosong, dan menghapus reminder pembayaran yang menjadi lunas tanpa menghapus reminder milik transaksi lain. Sinkronisasi dipicu tiga endpoint GET dan tidak dijalankan oleh scheduler latar belakang. Urutan ini sesuai dengan alur pemuatan pada Sequence Diagram UC-08, sementara kata “secara berkala” di skenario belum cukup spesifik untuk membuktikan bahwa scheduler wajib.

Oleh karena itu status audit adalah **PERLU KLARIFIKASI DOSEN**, bukan karena bukti bahwa alur bisnis notifikasi tidak tersedia, melainkan karena pemicu pemeriksaan yang dimaksud skenario belum tegas. Tidak ada perubahan proyek selain pembuatan laporan ini.
