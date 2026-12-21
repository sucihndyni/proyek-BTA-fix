# Perbaikan Lanjutan Risiko UC-05

## Ringkasan

Dua risiko dari audit akhir ditindaklanjuti pada endpoint tambah/edit member. Endpoint edit sekarang membandingkan nomor kontak setelah normalisasi digit dan mengecualikan ID member yang sedang diedit. Endpoint tambah sekarang mengunci semua jadwal pilihan, kemudian memeriksa jadwal member, booking pengunjung aktif, dan pembayaran pengunjung pending sebelum menulis member atau turunannya.

Tes route memakai HTTP lokal dan `PoolClient` tiruan. Tidak ada data uji yang dibuat di database development. Sequence Diagram, skenario, schema, `.env`, dan data database tidak diubah.

## Penyebab risiko

1. **Duplikat pada edit:** query `PUT /members/:id` sebelumnya membandingkan kontak mentah dengan `kontak = $2`. Nomor yang sama dengan tanda baca/format berbeda tidak terdeteksi, meskipun alur tambah telah menormalkan nomor. Pemeriksaan edit sudah memiliki kondisi ID pengecualian, tetapi aturan kontaknya tidak konsisten.
2. **Benturan jadwal saat tambah:** route tambah hanya membaca jadwal berstatus `terisi_member`. Route belum mengunci row jadwal dan belum memeriksa booking aktif atau pembayaran publik berstatus pending. Request pengunjung yang berjalan bersamaan dapat membuat jadwal berubah setelah pemeriksaan.

## Perubahan implementasi

| File | Fungsi/alur | Perubahan |
|---|---|---|
| `server/src/routes/admin.ts` | `PUT /members/:id` | Query duplikat memangkas nama dan membuang karakter non-digit dari kontak, memakai `periksaKeunikanData()`, dan tetap mengecualikan `id_member` target dengan `id_member <> $3`. Konflik hasil pemeriksaan serta race constraint unik nama/kontak menghasilkan HTTP 409. |
| `server/src/routes/admin.ts` | `POST /members` | Dalam transaksi, semua ID jadwal dikunci dengan `SELECT ... ORDER BY id_jadwal FOR UPDATE`. Setelah memastikan semua row tersedia, route memeriksa jadwal member, booking aktif bertanggal hari ini/masa depan, dan pembayaran publik pending hari ini/masa depan. `periksaBentrok()` menolak bila salah satu kondisi terjadi. |
| `server/src/routes/admin.ts` | Transaksi POST | Pemeriksaan seluruh slot selesai sebelum INSERT member, update relasi jadwal, INSERT tagihan, dan INSERT notifikasi. Konflik menyebabkan rollback dan HTTP 409; tidak ada relasi atau data turunan yang ditulis sebagian. Route publik juga mengunci row jadwal dengan `FOR UPDATE OF j`, sehingga pemeriksaan dan pemesanan berjalan terserialisasi pada row yang sama. |
| `server/src/routes/admin.ts` | `createAdminRouter()` | Menambahkan provider koneksi opsional untuk pengujian route. Aplikasi memakai default `pool.connect()`; tes dapat memberikan client tiruan tanpa menyambung ke database. |
| `server/src/routes/adminMembers.test.ts` | Tes route | Menambahkan tes HTTP route dengan client dan query auth tiruan. |
| `server/package.json` | `test` | Menambahkan tes route member ke perintah suite server. |

Perubahan alur tambah mempertahankan INSERT member, pengaitan jadwal, pembuatan tagihan dan notifikasi dalam satu transaksi yang sudah ada. Penguncian memakai urutan ID deterministik untuk semua slot terpilih. Konflik tidak mengubah status atau relasi jadwal.

## Hasil tes

### Tes route member baru

| Skenario | Hasil | Bukti yang diperiksa |
|---|---|---|
| Tambah member dengan slot kosong | Lulus | Row jadwal dikunci sebelum query booking; relasi jadwal, tagihan, notifikasi dan COMMIT terjadi setelah pemeriksaan. |
| Edit nomor yang sama dengan format berbeda milik member lain | Lulus | Kontak dinormalisasi; HTTP 409; query mengecualikan ID target; tidak ada update member. |
| Edit member dengan nomor sendiri dalam format berbeda | Lulus | ID sendiri dikecualikan; HTTP 200 dan COMMIT. |
| Race constraint kontak unik saat edit | Lulus | PostgreSQL `23505` constraint kontak dipetakan ke HTTP 409 dan transaksi rollback. |
| Tambah pada jadwal dengan booking aktif | Lulus | HTTP 409, rollback, tanpa INSERT member/tagihan/notifikasi atau UPDATE jadwal. |
| Tambah pada jadwal dengan pembayaran pending | Lulus | HTTP 409, rollback, tanpa penulisan parsial. |
| Tambah pada jadwal yang telah ditempati member | Lulus | HTTP 409, rollback, tanpa penulisan parsial. |

Tes menggunakan query dan client tiruan. Tes membuktikan urutan route serta respons dan mengamati tidak adanya perintah tulis pada konflik; tes ini tidak menjalankan PostgreSQL asli.

### Pemeriksaan keseluruhan

| Pemeriksaan | Hasil |
|---|---|
| `npx tsc -p tsconfig.json --noEmit --pretty false` | Lulus |
| `npx tsc -p server/tsconfig.json --noEmit --pretty false` | Lulus |
| Build frontend Vite ke direktori `%TEMP%` | Lulus; tidak menimpa `dist/` |
| Build TypeScript backend ke direktori `%TEMP%` | Lulus; tidak menimpa `server/dist/` |
| `npx tsx --test tests/adminApi.test.ts` | 5/5 lulus |
| `npm test --prefix server` | 19/19 lulus, termasuk 7 tes route member baru |

Tes server yang membuka HTTP loopback menggunakan sesi administrator uji dan client PostgreSQL tiruan. Tidak ada tes yang membaca/menulis database development. Pemeriksaan dilakukan pada source terkini.

## Risiko yang masih tersisa

- Pengujian belum dijalankan terhadap PostgreSQL development atau UI browser. Jadi lock lintas transaksi, indeks/constraint aktual, dan perilaku UI saat menerima 409 belum dibuktikan runtime pada DB asli.
- Filter booking/pembayaran publik memeriksa `tanggal_main >= CURRENT_DATE`, mengikuti aturan bentrok UC-06 untuk jadwal sekarang/masa depan. Pemesanan historis tidak menghalangi slot mingguan baru.
- Pemeriksaan ini tidak mengubah alur lain, schema, atau Sequence Diagram. Risiko lain di luar dua isu UC-05 yang ditugaskan tidak dinilai ulang.

## Kesimpulan

Pemeriksaan source dan tes otomatis menunjukkan endpoint edit memakai normalisasi kontak konsisten serta pengecualian ID sendiri. Endpoint tambah mengunci slot dan memeriksa tiga jenis konflik sebelum operasi tulis; tes membuktikan setiap konflik mengembalikan 409 dan tidak menjalankan penulisan member, relasi, tagihan, atau notifikasi. TypeScript, kedua build sementara, dan seluruh tes yang dijalankan lulus.

Hasil ini membuktikan perilaku route terhadap mock, **bukan** keberhasilan runtime end-to-end terhadap database development. Tidak ada data uji database dibuat atau perubahan database dilakukan.
