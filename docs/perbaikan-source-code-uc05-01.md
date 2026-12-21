# Perbaikan Source Code UC-05.01 — Tambah Member

## Ruang lingkup

Perbaikan dibatasi pada alur tambah member UC-05.01. Sequence Diagram Final tidak diubah. Sebelum perubahan, file UI/service/backend, skema tabel, diagram final, dan laporan audit sebelumnya diperiksa. Berkas skenario Use Case tersedia di `D:\Suci\RPLBO KEL 1\Laporan-Fix\Skenario_Use_Case_Tim_1_Final.pdf`; ekstraksi teks yang tersedia pada pemeriksaan ini tidak berhasil menampilkan isi PDF skenario secara andal, sehingga audit alur merujuk pada UC-05.01 di Sequence Diagram Final dan aturan bisnis yang terimplementasi.

## Kondisi awal dan akar masalah

`AdminDataMemberPage.tsx` mengimpor dan memanggil `simpanDataMember(payload)`, tetapi ekspor di `src/services/adminApi.ts` kehilangan nama fungsi (`export function (...)`). Akibatnya kontrak import UI ke service tidak terpenuhi. Pemeriksaan TypeScript juga menemukan deklarasi fungsi lain yang rusak pada helper konfirmasi pembatalan di file yang sama; kesalahan sintaks itu menghentikan pemeriksaan project sebelum dapat menilai fungsi tambah member.

Handler form sudah membentuk payload dengan properti yang diterima route: `nama_member`, `jenis_member`, `nama_penanggung_jawab`, `kontak`, `tanggal_bergabung`, `iuran_bulanan`, dan `jadwal_ids`. Service `createAdminMember()` sudah mengirim payload sebagai JSON ke `POST /api/admin/members`. Route backend sudah memvalidasi data wajib, memeriksa nama/kontak duplikat dan jadwal, lalu menyimpan member, jadwal, tagihan, dan notifikasi dalam satu transaksi DB. Jadi akar masalah langsung pada UI-service adalah ekspor service yang rusak, bukan endpoint atau struktur tabel.

## Perubahan

| Berkas | Perubahan |
|---|---|
| `src/services/adminApi.ts` | Memulihkan nama ekspor `simpanDataMember` yang dipakai handler form. Fungsi meneruskan payload ke `createAdminMember()`, yang melakukan POST ke endpoint backend. Memulihkan nama helper `tampilkanKonfirmasiPembatalan` yang rusak agar TypeScript dapat mem-parsing file; implementasi helper tetap passthrough dan perilakunya tidak berubah. |

Tidak ada perubahan pada backend, database, UI, diagram, atau skenario Use Case. Perubahan nama helper konfirmasi pembatalan hanya memulihkan deklarasi yang sudah ada agar pemeriksaan source dapat dijalankan, tanpa mengubah perilaku UC lain.

## Alur UC-05.01 dan kesesuaiannya

Alur diagram yang ditinjau: Administrator membuka Data Member dan melihat daftar; memilih Tambah Member; halaman menampilkan form; Administrator mengisi data dan memilih Simpan; sistem memeriksa kelengkapan dan keunikan; backend menyimpan member; UI menampilkan pemberitahuan berhasil dan memuat daftar terbaru; jadwal terpilih diperbarui.

Implementasi aktual setelah perbaikan:

1. `AdminDataMemberPage` menampilkan daftar/form dan memvalidasi isian sebelum submit. Pengecekan duplikat real-time memakai `cekDuplikatDataMember()`; pengecekan final tetap dijalankan backend saat POST untuk menghindari ketergantungan pada hasil cek awal.
2. Handler `handleSubmitForm()` memanggil ekspor service `simpanDataMember(payload)`.
3. `simpanDataMember()` meneruskan payload ke `createAdminMember()`, yang mengirim JSON ke `POST /api/admin/members`.
4. Route memanggil `periksaKelengkapanData()`, mengecek nama/kontak, memvalidasi jadwal yang dikirim, lalu menjalankan INSERT/UPDATE yang diperlukan dalam satu transaksi. Jika ada kesalahan, transaksi di-rollback dan route mengembalikan error HTTP.
5. Setelah respons sukses, UI menampilkan toast berhasil, menutup form, memuat ulang daftar dan memperbarui notifikasi. Jika POST gagal, blok sukses tidak dijalankan; error duplikat diarahkan ke field yang cocok, sementara error lain menampilkan toast gagal.

Secara perilaku, alur utama, validasi ganda, penyimpanan, penanganan gagal, dan pembaruan daftar cocok. Pemetaan nama pada diagram tidak literal sepenuhnya: `periksaKeunikanData()` di diagram bukan fungsi yang dipanggil oleh POST; pemeriksaan duplikat dilakukan oleh query di route (selain pengecekan real-time terpisah). Fungsi `simpanMember()` ada di `server/src/routes/admin.ts` sebagai helper passthrough, tetapi route POST tidak memanggilnya; proses simpan aktual adalah query SQL di dalam handler route. Kedua hal ini merupakan perbedaan representasi/penamaan diagram dengan implementasi aktif. Tidak dibuat fungsi baru atau diubah nama fungsi bisnis yang sudah ada.

## Import/export dan hasil pemeriksaan

- Sebelum perbaikan, impor bernama `simpanDataMember` tidak tersedia dan file service memiliki deklarasi fungsi tanpa identifier.
- Sesudah perbaikan, ekspor `simpanDataMember` tersedia dengan tipe payload yang sama seperti `createAdminMember()` dan mengembalikan Promise dari request POST.
- Pemeriksaan TypeScript frontend: `npx tsc -p tsconfig.json --pretty false` **berhasil** (exit code 0) setelah dua deklarasi sintaks di `adminApi.ts` dipulihkan.
- Build Vite dan pengujian fungsional tidak dijalankan. Tidak ada koneksi/aksi terhadap database atau pengujian browser pada laporan ini.

## Hal yang belum diverifikasi

- Pengiriman request nyata ke database, respons server saat runtime, serta render daftar setelah penyimpanan belum diuji secara fungsional.
- Skenario duplikat dan data tidak lengkap telah ditelusuri secara statis dari handler dan route, tetapi tidak disimulasikan lewat browser/API.
- Isi skenario UC-05.01 dalam PDF skenario tidak berhasil diekstrak andal; bila ada rincian aturan bisnis di skenario yang tidak tercermin pada diagram/source, rincian tersebut belum dapat dibandingkan.
- Detail SQL dan aturan terkait member berasal dari `server/src/routes/admin.ts` dan `database/schema.sql`; tidak ada migrasi atau perubahan database.

## Kesimpulan

Pemblokir import/export frontend untuk UC-05.01 telah diperbaiki. Pemeriksaan TypeScript frontend berhasil, dan alur source secara statis mengirim payload ke endpoint yang menyimpan member serta menangani validasi dan konflik. UC-05.01 **belum dapat dinyatakan teruji berhasil secara fungsional**, karena tidak ada pengujian runtime. Kesesuaian perilaku utama dapat dikonfirmasi dari source; perbedaan nama/letak proses duplikasi dan `simpanMember()` terhadap label diagram dicatat sebagai batas pemetaan literal.

## Berkas yang diperiksa

- `D:\Suci\RPLBO KEL 1\Laporan-Fix\Sequence_Diagram_Tim_1_Final.pdf`
- `D:\Suci\RPLBO KEL 1\Laporan-Fix\Skenario_Use_Case_Tim_1_Final.pdf` (tersedia; ekstraksi teks tidak andal)
- `docs/audit-kesesuaian-sequence-diagram-dengan-source-code.md`
- `src/pages/admin/AdminDataMemberPage.tsx`
- `src/services/adminApi.ts`
- `server/src/routes/admin.ts`
- `database/schema.sql`
- `src/types/admin.ts`

**Berkas yang diubah:** `src/services/adminApi.ts`.

**Laporan baru:** `docs/perbaikan-source-code-uc05-01.md`.
