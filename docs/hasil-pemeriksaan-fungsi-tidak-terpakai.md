# Hasil Pemeriksaan Fungsi Tidak Terpakai

## Ringkasan

Dua fungsi yang diperiksa terbukti tidak memiliki pemanggil dalam source proyek, file pengujian, atau referensi nama yang digunakan untuk pemanggilan dinamis. Keduanya dihapus dari `src/services/adminApi.ts`. Penghapusan tidak mengubah alur pengelolaan jadwal yang aktif.

## Hasil pemeriksaan referensi

Pencarian dilakukan pada `src`, `server/src`, dan `tests`, termasuk pencarian teks nama fungsi dan pemanggilan fungsi, dengan pengecualian hasil build `server/dist`.

| Fungsi | Hasil | Alasan |
| --- | --- | --- |
| `tampilkanFormUbahSlot()` | Tidak ditemukan pemanggil atau referensi lain selain deklarasi. | Fungsi hanya mengembalikan argumen tanpa perubahan. Komponen `AdminJadwalPage` membuka dan mengisi form edit melalui `openSlotDrawer`, yang mengatur state form langsung. |
| `ubahSlot()` | Tidak ditemukan pemanggil atau referensi lain selain deklarasi. | Fungsi hanya meneruskan argumen ke `saveAdminJadwalSlot()`. Penyimpanan slot yang aktif menggunakan `simpanSlot()` dari `AdminJadwalPage`, lalu meneruskan ke `saveAdminJadwalSlot()` dan endpoint PUT jadwal. |

Tidak ditemukan ketergantungan pada komponen, service, route, pengujian, atau pemanggilan dinamis berbasis nama. Tidak ada import khusus untuk kedua fungsi tersebut yang perlu dibersihkan.

## Perilaku jadwal yang dipertahankan

Alur aktif di `src/pages/admin/AdminJadwalPage.tsx` tetap menggunakan `openSlotDrawer` untuk memilih slot dan mengisi state drawer, serta `simpanSlot()` untuk menyimpan perubahan atau mengosongkan slot. `simpanSlot()` tetap melakukan pemeriksaan kelengkapan untuk slot member dan memanggil `saveAdminJadwalSlot()`. Fungsi terakhir tetap mengirim permintaan PUT ke route backend yang menangani pemeriksaan konflik dan transaksi database.

Karena `tampilkanFormUbahSlot()` merupakan passthrough yang tidak digunakan dan `ubahSlot()` hanya alias penyimpanan yang tidak digunakan, penghapusan keduanya tidak mengubah request, payload, validasi, maupun state UI dalam alur aktif.

## File yang berubah

- `src/services/adminApi.ts` — menghapus hanya `tampilkanFormUbahSlot()` dan `ubahSlot()`.
- `docs/hasil-pemeriksaan-fungsi-tidak-terpakai.md` — laporan pemeriksaan ini.

## Hasil pemeriksaan dan pengujian

- Pencarian referensi setelah penghapusan: tidak ada hasil untuk kedua nama pada `src`, `server/src`, atau `tests`.
- `npm run build` di root proyek: lulus (TypeScript frontend dan Vite production build).
- `npm run build` di `server`: lulus (TypeScript backend).
- `npx tsx --test tests/adminApi.test.ts`: lulus, 5 tes.
- `npm test` di `server`: lulus, 19 tes.

Tidak ada tes runtime khusus `AdminJadwalPage` atau route PUT pengelolaan slot dalam rangkaian pengujian yang tersedia. Pemeriksaan perubahan jalur jadwal dilakukan lewat penelusuran source; implementasi `openSlotDrawer`, `simpanSlot`, `saveAdminJadwalSlot`, dan route tidak diubah.
