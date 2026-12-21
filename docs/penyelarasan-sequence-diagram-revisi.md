# Penyelarasan Source Code dengan Sequence Diagram Revisi (29 diagram)

Sumber: Sequence_Diagram_Tim_1_Revisi.pdf. Jumlah nama fungsi unik pada diagram: 109.

## Perubahan sesuai 8 perbaikan diagram
| Diagram | Penyesuaian kode |
|---|---|
| SD-UC04-03 / SD-UC04-07 | `buatQRIS()` dihapus dari client dan server (diganti `mintaPembayaranQRIS()` di `server/src/services/midtrans.ts`, dipanggil route `POST /api/public/pembayaran` setelah `validasiDataPemesan()` dan `tahanSesi()`). |
| SD-UC04-05 | Tombol Pesan Sekarang: `pesanSekarang()` -> `periksaKetersediaanSesi()` -> `tampilkanFormDataPemesan()`. Penolakan sesi yang sudah ditahan dilakukan `tahanSesi()` (server) saat kirim data pemesan. |
| SD-UC05-03 / SD-UC05-05 | Muat ulang daftar member memakai `lihatDataMember()`. `lihatSemuaMember()` hanya dipanggil dari tombol "Tampilkan semua member" (SD-UC05-08). |
| SD-UC06-01 / SD-UC06-06 | `pilihSlot()` dipanggil saat slot kosong dipilih. `simpanSlot()` dipanggil lebih dulu, lalu `periksaKelengkapanData()`, `periksaBentrok()`, `simpanJadwal()`. |

## Pembersihan
Stub kosong duplikat (fungsi tampilan di `routes/public.ts` dan `routes/admin.ts`) dihapus; setiap fungsi diagram tetap punya definisi aktif yang dipanggil dari alur nyata.

Catatan: dokumen lain di folder docs/ dibuat sebelum revisi diagram ini dan dapat menyebut `buatQRIS`.
