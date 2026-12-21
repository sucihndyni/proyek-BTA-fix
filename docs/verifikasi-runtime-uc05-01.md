# Verifikasi Runtime UC-05.01 — Tambah Member

**Status:** verifikasi parsial. Alur tambah member belum dapat dinyatakan berhasil secara fungsional karena pengujian authenticated UI/API dan penyimpanan belum dilakukan.

## Lingkungan pengujian

- OS: Windows, workspace `D:\Suci\proyek-BTA`.
- Frontend lokal: `http://localhost:5173/`.
- API lokal: `http://localhost:3001/`.
- Database dari konfigurasi server: `belalang_tennis_academy`, schema `public` (PostgreSQL).
- Proses frontend dan API sudah berjalan sebelum pemeriksaan. Percobaan menyalakan server kedua berhenti dengan `EADDRINUSE` pada port 3001; proses itu dihentikan dan server yang sudah ada tetap digunakan.
- Route admin mensyaratkan autentikasi. Tidak ada credential, cookie, atau data login yang dibaca/ditampilkan. User memilih sesi browser lokal yang sudah login, tetapi sesi browser tidak tersedia untuk interaksi dari lingkungan tool ini dan tidak ada endpoint browser debugging yang dapat dipakai.

## Langkah dan hasil pemeriksaan

| Skenario | Hasil | Bukti |
|---|---|---|
| Buka frontend | **Berhasil** | `GET http://localhost:5173/` mengembalikan HTTP 200. |
| Periksa API dan koneksi DB | **Berhasil** | `GET http://localhost:3001/api/health` memberikan `{ ok: true, database: "connected" }`. |
| Identifikasi database development dan baseline | **Berhasil** | Query baca-saja ke PostgreSQL menunjukkan database `belalang_tennis_academy`, schema `public`, dan 31 baris member sebelum uji. Tidak ada isi/data member yang dibaca. |
| Periksa proteksi endpoint admin | **Berhasil** | `GET /api/admin/members` tanpa autentikasi mengembalikan HTTP 401. |
| Tambah member valid dari UI | **Belum dilakukan** | Sesi login browser tidak dapat diakses melalui alat interaksi browser yang tersedia; tanpa autentikasi request akan ditolak. |
| Bukti request POST `/api/admin/members` dan respons | **Belum dilakukan** | Tidak ada request POST pengujian yang dikirim. |
| Verifikasi member, jadwal, tagihan, dan notifikasi di PostgreSQL | **Belum dilakukan** | Tidak ada data uji yang dibuat; database tidak berubah. |
| Verifikasi daftar diperbarui setelah simpan | **Belum dilakukan** | Membutuhkan submit UI terautentikasi. |
| Data wajib tidak lengkap | **Belum dilakukan** | Belum dapat mencapai skenario UI/API terautentikasi. |
| Nama atau kontak duplikat | **Belum dilakukan** | Belum dapat menjalankan POST/cek form dengan sesi admin. |
| Kegagalan tanpa toast sukses atau data parsial | **Belum dilakukan** | Tidak ada percobaan simpan terautentikasi; atomicity route hanya dapat ditinjau dari source, belum dibuktikan runtime. |

## Data uji

Tidak ada data uji member yang digunakan atau dibuat. Karena tidak ada data baru, tidak ada pembersihan yang perlu dilakukan. Jumlah member baseline 31 didapat dari query agregat baca-saja, tanpa menampilkan data pribadi.

## Pemeriksaan implementasi pendukung

Pemeriksaan TypeScript frontend yang dijalankan sebelumnya (`npx tsc -p tsconfig.json --pretty false`) berhasil setelah ekspor service UC-05.01 dan deklarasi helper yang rusak dipulihkan. Ini bukan pengganti uji runtime. Dari source, form memanggil `simpanDataMember()` → `createAdminMember()` → `POST /api/admin/members`. Route melakukan validasi, pengecekan duplikat dan jadwal, lalu menulis member, jadwal, tagihan serta notifikasi dalam transaksi DB. Fakta tersebut merupakan hasil inspeksi kode, bukan bukti eksekusi alur saat laporan ini dibuat.

## Kesimpulan

Frontend dan API lokal dapat diakses, dan API melaporkan PostgreSQL tersambung. Namun UC-05.01 **belum dapat dinyatakan berhasil secara fungsional**: submit valid, respons POST, persistensi DB, pembaruan daftar, skenario validasi/duplikasi, dan rollback belum diuji. Hambatan khususnya adalah sesi autentikasi browser yang dipilih user tidak dapat digunakan dari lingkungan pengujian ini. Tidak ada source, diagram, skenario, schema, atau data database yang diubah selama verifikasi ini.
