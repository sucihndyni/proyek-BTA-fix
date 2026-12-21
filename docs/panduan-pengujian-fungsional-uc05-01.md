# Verifikasi dan Pembersihan Data Uji UC-05.01

## Ringkasan status

Data uji yang dikonfirmasi, member ID 39 bernama `tes`, telah dibersihkan dalam transaksi PostgreSQL. Relasi jadwal ID 84 dilepas tanpa menghapus record jadwal umum. Pengujian POST terautentikasi tetap belum dapat dibuktikan dari log request yang tersedia.

## Lingkungan dan langkah pemeriksaan

- PostgreSQL development: database `belalang_tennis_academy`, schema `public`.
- API lokal: `http://localhost:3001/`; frontend lokal: `http://localhost:5173/`.
- Query dilakukan melalui koneksi pool aplikasi, hanya untuk membaca. Tidak ada nilai kontak, password, hash, atau cookie dibaca atau dicantumkan.
- Baseline yang tercatat di laporan sebelumnya: 31 baris member.
- Query saat ini mencari `LOWER(TRIM(nama_member)) = LOWER('nama tes')`, kemudian membaca agregat jumlah tabel dan relasi kandidat terbaru. Query juga memeriksa booking aktif serta pembayaran publik pending pada jadwal terkait.

## Bukti aplikasi dan request

- Pengguna melaporkan bahwa member “nama tes” berhasil tampil di halaman web. Ini adalah bukti laporan pengguna, bukan observasi browser independen.
- Pengguna mengonfirmasi bahwa member ID 39 bernama `tes` adalah data uji UC-05.01 yang dimaksud.
- Frontend dan API sebelumnya terkonfirmasi merespons HTTP 200; API health menyatakan database tersambung. Daftar member tanpa autentikasi mengembalikan HTTP 401.
- Log request POST `/api/admin/members` dan responsnya tidak tersedia pada sesi pemeriksaan ini. Karena itu keberhasilan HTTP POST tidak dapat dipastikan secara langsung dari request/response.
- Implementasi source mengirim `POST /api/admin/members`; hal ini merupakan pemeriksaan source, bukan bukti request yang terjadi saat pengujian pengguna.

## Hasil PostgreSQL

Sebelum pembersihan, pencarian exact case-insensitive setelah trim menghasilkan **0 baris** untuk teks `nama tes`. Pengguna mengonfirmasi kandidat ID 39 bernama `tes` sebagai target. Pemeriksaan ulang sebelum penghapusan memastikan member ID 39 bernama `tes`; tagihan ID 273 milik member 39; notifikasi ID 100 terkait tagihan 273; dan satu-satunya jadwal terkait member 39 adalah jadwal ID 84. Jumlah sebelum pembersihan:

| Tabel | Jumlah saat pemeriksaan |
|---|---:|
| `member` | 32 |
| `jadwal_lapangan` | 84 |
| `pembayaran_member` | 92 |
| `notifikasi` | 3 |

Baseline member sebelumnya 31, sehingga jumlah sekarang bertambah satu. Pemeriksaan beberapa record terbaru menemukan kandidat:

| Atribut | Nilai teramati |
|---|---|
| ID | 39 |
| Nama tersimpan | `tes` |
| Jenis | `klub` |
| Tanggal bergabung | `2026-12-20` |
| Dibuat | `2026-12-20 11:00:04` |
| Iuran bulanan | Rp1.000.000 |
| Status | aktif |
| Jadwal terkait | `id_jadwal` 84, hari Minggu, status `terisi_member` |
| Booking pengunjung aktif/pembayaran publik pending pada jadwal itu | 0 / 0 |
| Tagihan member terkait | 1, ID 273, periode `2026-12-01`, nominal Rp1.000.000, `belum_membayar` |
| Notifikasi terkait tagihan | 1, ID 100, jenis `belum_membayar` |

Baris `jadwal_lapangan` 84 adalah record jadwal umum yang telah ada dan dihubungkan ke member melalui `id_member`; proses tambah member mengikat member ke jadwal, bukan menambahkan baris jadwal baru. Foreign key terkait menunjukkan tabel anak untuk member adalah `jadwal_lapangan` dan `pembayaran_member`, sedangkan anak `pembayaran_member` adalah `notifikasi`; jadwal juga direferensikan oleh tabel `pesanan` dan `pembayaran`. Pemeriksaan memastikan hanya tagihan 273 dan notifikasi 100 yang terkait ke target. Jadwal 84 tidak memiliki pesanan atau pembayaran publik (booking aktif: 0, pembayaran pending: 0, seluruh pesanan/pembayaran: 0).

## Pembersihan

Pembersihan dilakukan dalam transaksi `SERIALIZABLE` setelah kondisi target dikunci dan diperiksa ulang. Guard mensyaratkan database `belalang_tennis_academy`, schema `public`, ID/nama/relasi tepat, jadwal tanpa pemakaian publik, dan jumlah member awal 32. Transaksi menghapus notifikasi 100, tagihan 273, melepas relasi member pada jadwal 84 sambil menetapkan status `kosong`, lalu menghapus member 39. Jadwal 84 tidak dihapus.

Jumlah sebelum dan sesudah transaksi:

| Tabel | Sebelum | Sesudah | Perubahan |
|---|---:|---:|---:|
| `member` | 32 | 31 | -1 |
| `jadwal_lapangan` | 84 | 84 | 0 |
| `pembayaran_member` | 92 | 91 | -1 |
| `notifikasi` | 3 | 2 | -1 |

Transaksi commit setelah semua pemeriksaan pasca-delete lolos. Query baca-saja baru setelah commit memastikan member 39, tagihan 273, notifikasi 100, dan relasi jadwal ke member 39 semuanya tidak ada. Jadwal ID 84 tetap ada dengan `id_member` NULL dan status `kosong`. Hash snapshot member lain, tagihan member lain, notifikasi lain, jadwal lain, pesanan publik, dan pembayaran publik sama sebelum/sesudah transaksi. Jumlah member kembali ke baseline 31; tidak ada baris tambahan dihapus.

## Bagian yang belum terverifikasi

- Request POST aktual dan respons HTTP saat pengguna menyimpan form.
- Bukti langsung dari browser bahwa data tampil setelah respons sukses.
- Uji langsung skenario data wajib kosong, duplikat, dan kegagalan simpan tanpa data parsial.

## Kesimpulan

Data uji ID 39 beserta tagihan 273 dan notifikasi 100 berhasil dihapus, sementara relasi jadwal umum ID 84 dilepas dan jadwal tetap tersedia. Jumlah member kembali menjadi baseline 31. Pembersihan aman berhasil dan data non-target yang diperiksa tidak berubah. UC-05.01 masih belum dapat dinyatakan terverifikasi tuntas secara fungsional karena request POST/responsnya tidak tersedia dan skenario validasi, duplikasi, serta rollback belum dijalankan.
