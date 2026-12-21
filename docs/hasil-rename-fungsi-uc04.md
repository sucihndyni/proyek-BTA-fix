# Hasil Rename Fungsi UC-04

Tanggal: 21 Desember 2026

## Ringkasan perubahan

Dua deklarasi fungsi service Midtrans telah diganti namanya agar sama dengan pesan fungsi berbahasa Indonesia pada Sequence Diagram. Isi dan logika internalnya tidak diubah.

| Nama sebelum | Nama sesudah | Deklarasi |
|---|---|---|
| `createMidtransQrisCharge()` | `mintaPembayaranQRIS()` | `server/src/services/midtrans.ts:118` |
| `verifyMidtransSignature()` | `verifikasiKonfirmasiPembayaran()` | `server/src/services/midtrans.ts:236` |

## Lokasi penggunaan yang diperbarui

- `server/src/routes/public.ts:6,10` — import kedua nama baru.
- `server/src/routes/public.ts:743` — route POST pembayaran memanggil `mintaPembayaranQRIS()` setelah pemeriksaan payload dan sesi.
- `server/src/routes/public.ts:830` — callback Midtrans memanggil `verifikasiKonfirmasiPembayaran()` untuk pemeriksaan signature.
- `server/src/services/midtrans.test.ts:7,37,49,60,71` — import, nama tes, dan seluruh pemanggilan verifier diperbarui.
- Tidak ada tes sebelumnya yang memanggil `createMidtransQrisCharge()` secara langsung; tes pembuatan charge yang berinteraksi dengan Midtrans tidak dijalankan agar tidak memulai transaksi gateway.

## Hasil pemeriksaan

| Pemeriksaan | Hasil |
|---|---|
| TypeScript backend (`tsc --noEmit`) | LULUS, exit code 0 |
| Build backend (`tsc --outDir` ke direktori sementara) | LULUS, exit code 0. Output diarahkan ke `%TEMP%\bta-backend-build-uc04` supaya `server/dist` yang sudah berisi perubahan lokal tidak ditimpa. |
| Unit test service Midtrans (`tsx --test src/services/midtrans.test.ts`) | LULUS: 3/3 tes, termasuk verifikasi signature dengan nama baru. Tidak mengirim transaksi. |
| Tes backend pembayaran publik (`tsx --test src/routes/publicPayments.test.ts`) | LULUS: 4/4 tes. Tes menggunakan executor/fixture uji; tidak melakukan pembayaran sungguhan. |
| Pencarian nama lama pada `src/` dan `server/src/` | Tidak ditemukan `createMidtransQrisCharge` maupun `verifyMidtransSignature`. |

Perintah build awal melalui `npm run build -- --outDir ...` tidak meneruskan opsi TypeScript dengan benar dan menghasilkan TS6231. Build kemudian dijalankan langsung menggunakan `node_modules/.bin/tsc --outDir <direktori-temporary>` dan berhasil. Kegagalan pemanggilan awal tersebut bukan kegagalan kompilasi source.

## Batas pemeriksaan

Pengujian ini membuktikan kompilasi dan tes unit/integrasi yang tersedia, bukan keberhasilan transaksi Midtrans runtime. Tidak ada transaksi pembayaran nyata, koneksi gateway, perubahan database, atau perubahan konfigurasi yang dilakukan.

## File yang berubah dalam lingkup rename

- `server/src/services/midtrans.ts` — dua nama deklarasi.
- `server/src/routes/public.ts` — import dan dua callsite; file ini sudah memiliki perubahan lokal sebelum pekerjaan ini, dan perubahan sebelumnya dipertahankan.
- `server/src/services/midtrans.test.ts` — import, label tes, dan callsite verifier.
- `docs/hasil-rename-fungsi-uc04.md` — laporan ini.

File `server/src/routes/publicPayments.test.ts` dan perubahan lain pada working tree sudah ada sebelum tugas rename ini; tidak diubah oleh rename ini. Build diarahkan ke `%TEMP%` sehingga artefak `server/dist` lokal tidak ditimpa.
