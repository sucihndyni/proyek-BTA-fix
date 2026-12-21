# Verifikasi Akhir Penyelarasan Sequence Diagram

## Ruang lingkup

Pemeriksaan ini meninjau laporan `docs/laporan-penyelarasan-source-code-sequence-diagram-final.md`, seluruh status/diff Git yang tersedia, pemanggilan `simpanMember()`, `periksaKeunikanData()`, dan `periksaBentrok()`, serta jalur UC-05 dan UC-06 yang berdekatan. Tidak ada source code, database, schema, diagram, skenario, konfigurasi, atau `.env` yang diubah. Build frontend dilakukan ke direktori sementara di `%TEMP%`; pemeriksaan TypeScript dan tes tidak memakai database.

## Perubahan Git dan pemisahan pekerjaan

`git status --short` menunjukkan perubahan pada banyak file. Git hanya menampilkan perbedaan terhadap `HEAD`; status itu sendiri tidak menyimpan waktu atau asal perubahan. Karena `server/src/routes/admin.ts` sudah memiliki perubahan sebelum penyesuaian terakhir, pemisahan di bawah memakai riwayat pekerjaan dan laporan sebelumnya. Asal setiap baris lain yang tidak tercatat terpisah tidak dapat dipastikan hanya dari `git diff`.

### Perubahan penyesuaian sequence yang diperiksa

| File | Bagian perubahan | Pemeriksaan |
|---|---|---|
| `server/src/routes/admin.ts` | `periksaKeunikanData()` membandingkan nomor kontak sesudah normalisasi digit; POST members memakai helper tersebut dan query duplikat yang sejalan; konflik constraint unik dikembalikan sebagai 409. | Pemanggilan dan isi helper konsisten untuk alur tambah member. Pemeriksaan database tetap menjadi penjaga terhadap request bersamaan. |
| `server/src/routes/admin.ts` | `simpanMember(client, member)` menjalankan INSERT melalui `PoolClient`, dan POST memanggilnya di dalam transaksi yang telah dibuka. | Fungsi benar-benar menjalankan SQL dan mengembalikan row; bukan helper passthrough. Jadwal, tagihan, serta notifikasi tetap ditangani route dalam transaksi yang sama. |
| `server/src/routes/admin.ts` | PUT jadwal memanggil `periksaBentrok()` dengan hasil query booking aktif dan pembayaran pending. | Fungsi hanya menggabungkan dua boolean; keputusan 409 tetap di route. Semantik check dan rollback tidak berubah. |
| `tests/adminApi.test.ts` | Lima tes untuk request service tambah member, pemetaan 409, normalisasi duplikat, helper konflik, serta INSERT `simpanMember()` dengan query client tiruan. | Seluruh tes lulus. Tes tidak menghubungkan database dan tidak membuktikan transaksi lengkap route. |

### Perubahan lain yang sudah ada pada working tree

Perubahan berikut terlihat pada diff tetapi tidak termasuk tiga penyelarasan fungsi di atas, atau berasal dari pekerjaan sebelumnya menurut konteks/laporan yang tersedia. Perubahan tidak dibuang atau ditimpa:

- `server/src/routes/admin.ts` juga memuat perubahan terkait kalkulasi iuran/jadwal member, penyajian notifikasi, histori pembayaran, validasi/edit member dan alur administrasi lain. Diff file ini bercampur; jangan menganggap seluruh 273 baris perubahan sebagai bagian penyesuaian Sequence Diagram.
- File fitur/UI: `src/components/admin/AdminToast.tsx`, `src/index.css`, halaman admin dashboard/member/jadwal/notifikasi/pembayaran, halaman publik pemesan/jadwal/pembayaran berhasil, `src/services/adminApi.ts`, dan `src/types/admin.ts`.
- Backend dan data terkait iuran: `server/src/admin/memberDues.ts`, tesnya, `server/src/scripts/backfillMemberDues2026.ts`, `database/member_dues_2026.sql`, serta file hasil kompilasi di `server/dist/`.
- Perubahan lain: `README.md`, `server/package.json`, `server/src/admin/paymentProof.test.ts`, `server/.env`, `dist/`, dan cache dependency `node_modules/.vite/`.
- `docs/` dan `tests/` berstatus untracked sebagai direktori; di dalamnya terdapat dokumen terdahulu dan tes baru. Laporan ini adalah satu-satunya file yang dibuat dalam pemeriksaan akhir.

Build/test yang dijalankan di pemeriksaan akhir tidak menulis ke `dist/`, `server/dist/`, atau database. Tidak ada perubahan sebelumnya yang dipulihkan, dihapus, atau ditimpa.

## Pemeriksaan alur UC-05

Jalur POST melakukan validasi wajib sebelum membuka transaksi. Di dalam transaksi, route mencari nama case-insensitive setelah trim serta kontak setelah hanya menyisakan digit, lalu memanggil `periksaKeunikanData()`. Jika bentrok terdeteksi, transaksi di-rollback dan route mengirim HTTP 409 dengan flag field. Jika terjadi race yang lolos pemeriksaan awal, constraint unik nama/kontak dipetakan menjadi respons 409; kesalahan lain tetap rollback dan mengirim 500.

`simpanMember()` menjalankan INSERT member dengan client transaksi yang sama. Route kemudian mengaitkan slot pilihan, membuat tagihan periode bergabung dan notifikasi tagihan, lalu commit. Karena operasi tersebut berbagi transaksi, kegagalan sebelum commit akan di-rollback bersama. Tes unit memverifikasi SQL INSERT helper, bukan seluruh urutan query/rollback endpoint.

**Temuan risiko yang masih ada:** endpoint edit `PUT /members/:id` masih membandingkan kontak sebagai string mentah dan tidak memakai `periksaKeunikanData()`. Jadi normalisasi baru terbukti untuk tambah member; variasi pemformatan nomor pada edit belum dijamin terdeteksi oleh query edit. Selain itu, route tambah memeriksa `status = 'terisi_member'`, tetapi pemeriksaan pada jalur tambah tidak mengunci jadwal atau mencari booking aktif/pembayaran publik pending. Pemilihan dari UI bisa mengurangi kemungkinan konflik, tetapi kondisi bersamaan belum tertutup oleh pemeriksaan server pada jalur ini. Ini adalah batas implementasi yang terlihat saat audit, bukan perubahan yang diterapkan dalam pemeriksaan akhir.

## Pemeriksaan alur UC-06

PUT jadwal memanggil `syncExpiredPendingPaymentsWithGateway()`, membuka transaksi, dan mengunci row jadwal target `FOR UPDATE`. Saat status target `terisi_member`, route memeriksa booking aktif serta pembayaran publik pending, mengoper hasilnya ke `periksaBentrok()`, dan mengembalikan 409 setelah rollback jika salah satu ada. Jika aman, update jadwal berlangsung dalam transaksi dan di-commit. Batal di UI belum mengirim request, sehingga tidak memerlukan pemulihan jadwal.

Kode yang diperiksa konsisten dengan peran helper dan route. Tes `periksaBentrok()` memastikan kedua kondisi konflik menolak dan kondisi tanpa konflik menerima. Namun, tes tersebut tidak menjalankan query SQL, lock row, maupun interaksi browser untuk perubahan jadwal.

## Build dan tes terbaru

Pemeriksaan dijalankan kembali pada source yang sedang berada di working tree:

| Pemeriksaan | Hasil | Catatan |
|---|---|---|
| `npx tsc -p tsconfig.json --noEmit --pretty false` | Lulus | Pemeriksaan TypeScript frontend tanpa emit. |
| `npx tsc -p server/tsconfig.json --noEmit --pretty false` | Lulus | Pemeriksaan TypeScript backend tanpa emit. |
| `npx vite build --outDir <direktori-temporary>` | Lulus | Build produksi saat ini; output di `%TEMP%`, tidak mengganti `dist/`. |
| `npx tsx --test tests/adminApi.test.ts` | 5/5 lulus | Tes kontrak/helper dengan fetch mock dan query client tiruan. |
| `npm test --prefix server` | 12/12 lulus | Tes unit server terkini. Tes sesi membuat HTTP server loopback sementara dan menggunakan query mock; tidak mengakses PostgreSQL. Sandbox awal menolak loopback (`EACCES`), lalu pengulangan terotorisasi lulus. |

Dengan pemeriksaan ulang ini, hasil TypeScript dan Vite sebelumnya tetap relevan dengan source terkini, dan unit test kembali lulus. Tes tersebut tidak membuktikan semua alur bisnis runtime.

## Runtime yang telah dilakukan

- Laporan terdahulu mencatat frontend lokal merespons HTTP 200 dan API health melaporkan PostgreSQL terhubung. Pemeriksaan itu hanya membuktikan aplikasi/API dapat dijangkau.
- Pengguna melaporkan member uji tampil di halaman. Laporan pembersihan mencatat pemeriksaan database atas member ID 39, tagihan 273, notifikasi 100, dan jadwal 84, kemudian pembersihan terkontrol; laporan tersebut juga menyebut request POST dan respons aktual tidak terekam. Data uji itu sudah dibersihkan dan tidak dibuat ulang dalam pemeriksaan akhir ini.
- Tidak ada uji runtime UC-06 yang membuktikan edit jadwal berhasil atau konflik booking/pembayaran pending menghasilkan 409.
- Tidak ada transaksi QRIS Midtrans UC-04 yang dijalankan pada pemeriksaan akhir ini.

## Pengujian runtime yang masih diperlukan

1. **UC-05:** dengan sesi admin dan data sintetis teridentifikasi, rekam request POST/response; verifikasi member, jadwal, tagihan dan notifikasi dalam PostgreSQL; uji field wajib, duplikat dengan variasi format kontak, dan rollback tanpa row parsial; lalu bersihkan data uji secara terkontrol. Verifikasi terpisah diperlukan untuk duplikat pada endpoint edit.
2. **UC-05 jadwal:** coba jadwal kosong, jadwal milik member, dan slot dengan booking/pembayaran publik aktif/pending. Periksa kondisi bersamaan untuk mengetahui apakah dua proses dapat mengambil slot yang sama.
3. **UC-06:** simpan perubahan jadwal tanpa konflik; ulangi dengan booking aktif dan pembayaran pending; pastikan 409 tidak mengubah jadwal dan tampilan tetap benar. Uji pembatalan pengunjung dan catatan opsional secara terpisah.
4. **UC-04:** jalankan checkout QRIS dalam lingkungan Midtrans yang sesuai, uji hold dan konflik sesi, pembatalan/expired, polling, serta webhook dengan konfigurasi callback yang benar. Pastikan tidak ada pembayaran atau booking parsial setelah kegagalan gateway.

Semua pengujian runtime tersebut membutuhkan data uji dan/atau konfigurasi gateway; tidak dijalankan di sini karena instruksi melarang membuat data uji atau mengubah database.

## Kesimpulan

| Aspek | Kesimpulan |
|---|---|
| Kesesuaian source dengan alur Sequence Diagram | Secara perilaku, pemetaan tiga helper yang diperiksa konsisten dan jalur UC-05/UC-06 utama tetap ada. Beberapa label/lifeline diagram tetap tidak identik secara literal dengan handler/helper aktif. Risiko tambahan pada normalisasi duplikat edit dan konkurensi slot UC-05 perlu verifikasi/perbaikan terpisah. |
| Keberhasilan pemeriksaan otomatis | TypeScript frontend/backend, build Vite sementara, 5 tes penyelarasan, dan 12 tes unit server lulus. |
| Runtime yang sudah dilakukan | Ketersediaan frontend/API pernah diperiksa; satu penambahan member dilaporkan pengguna dan data terkaitnya diperiksa serta kemudian dibersihkan menurut laporan pembersihan. Request POST aktual tidak terekam. |
| Pengujian yang belum dilakukan | Runtime UC-05 lengkap dan rollback, UC-06 konflik/perubahan jadwal, serta UC-04 Midtrans end-to-end belum dibuktikan. |
| Risiko/ketidaksesuaian tersisa | Endpoint edit member belum menormalisasi kontak seperti tambah; jalur tambah member belum mengunci/memeriksa booking pengunjung pending; operasi gateway UC-04 eksternal tidak atomik dengan transaksi database; pemetaan literal lifeline/helper di sejumlah diagram berbeda. |

Pemeriksaan otomatis berhasil, tetapi **seluruh aplikasi tidak dinyatakan lulus uji fungsional** karena skenario runtime tersebut belum seluruhnya dibuktikan. Tidak ada perubahan source tambahan yang dilakukan.
