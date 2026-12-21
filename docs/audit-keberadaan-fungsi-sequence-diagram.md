# Audit Keberadaan Fungsi pada 29 Sequence Diagram BTA

**Tanggal:** 20 Desember 2026  
**Acuan:** `Sequence_Diagram_Tim_1_Final.pdf`, `Rangkuman_Fungsi_Sequence_Diagram_Revisi_v4.pdf`, source terbaru di `src/` dan `server/src/`.

## Ruang lingkup

Saya memeriksa seluruh 29 diagram UC-01–UC-08, termasuk alur alternatif/pengecualian, lalu mencocokkan pesan dengan deklarasi, isi fungsi, dan pemanggilan pada frontend/service/backend. Diagram SD-UC04-07 dikonfirmasi dari gambar yang pengguna lampirkan setelah ekstraksi teks PDF sebelumnya melewatkannya. Komentar, string, dokumentasi, dan tes tidak dihitung sebagai bukti implementasi. Nama dicocokkan case-sensitive. Tidak ada source, database, konfigurasi, skenario, atau diagram yang diubah.

Di tabel, fungsi yang sama berulang pada diagram yang sama diberi `×N`; fungsi pada diagram berbeda tetap dicantumkan lagi. Semua 283 pesan fungsi tercakup, termasuk pesan berulang. Status: **AKTIF** = implementasi nyata dipanggil di alur terkait; **TIDAK DIPANGGIL** = deklarasi ada, tidak dipakai pada alur itu; **HELPER** = passthrough/no-op/pembentuk teks/delegasi yang tidak melakukan tanggung jawab penuh pada pesan; **TIDAK DITEMUKAN** = nama persis tidak ada.

## Rekapitulasi

| Ukuran | Jumlah |
|---|---:|
| Diagram | 29 |
| Pesan fungsi termasuk pengulangan | 283 |
| Nama fungsi unik (pencocokan persis) | 109 |
| Nama dengan deklarasi persis | 104 |
| ADA DAN AKTIF (nama unik) | 31 |
| ADA TETAPI TIDAK DIPANGGIL (nama unik) | 17 |
| ADA TETAPI HANYA HELPER (nama unik) | 56 |
| NAMA BERBEDA sebagai status utama | 0 |
| PERLU VERIFIKASI | 0 |
| Nama tidak ditemukan persis | 5 |

## Hasil hitung ulang judul dan ID pada PDF

PDF berisi 30 halaman menurut page tree. Ekstraksi teks menemukan 28 header diagram; gambar yang pengguna lampirkan mengonfirmasi header yang terlewat, yaitu **SD-UC04-07**. Jadi jumlah diagram final adalah 29. Berikut daftar ID/judul yang telah dicocokkan:

| No. | ID | Judul skenario |
|---:|---|---|
| 1 | SD-UC01-01 | Skenario 1.1 Melihat Informasi Profil Lapangan |
| 2 | SD-UC02-01 | Skenario 2.1 Melihat Informasi Fasilitas Lapangan |
| 3 | SD-UC03-01 | Skenario 3.1 Menghubungi Administrator Melalui WhatsApp |
| 4 | SD-UC04-01 | Skenario 4.1 Pengunjung Melakukan Pemesanan dan Pembayaran Lapangan |
| 5 | SD-UC04-02 | Skenario 4.A1 Pengunjung Mengganti Pilihan Tanggal atau Sesi |
| 6 | SD-UC04-03 | Skenario 4.A2 Pengunjung Membatalkan Pemesanan Sebelum Pembayaran Terkonfirmasi |
| 7 | SD-UC04-04 | Skenario 4.A3 Pengunjung Mengunduh Bukti Pemesanan |
| 8 | SD-UC04-05 | Skenario 4.E1 Sesi Sudah Tidak Tersedia |
| 9 | SD-UC04-06 | Skenario 4.E2 Data Pemesan Tidak Valid |
| 10 | SD-UC05-01 | Skenario 5.1 Administrator Mengelola Data Member |
| 11 | SD-UC05-02 | Skenario 5.A1 Administrator Membatalkan Pengisian Data Member |
| 12 | SD-UC05-03 | Skenario 5.A2 Administrator Menonaktifkan Member |
| 13 | SD-UC05-04 | Skenario 5.A3 Administrator Mencari Member |
| 14 | SD-UC05-05 | Skenario 5.A4 Administrator Mengaktifkan Kembali Member |
| 15 | SD-UC05-06 | Skenario 5.E1 Data Wajib Belum Lengkap |
| 16 | SD-UC05-07 | Skenario 5.E2 Data Member Duplikat |
| 17 | SD-UC05-08 | Skenario 5.E3 Member Tidak Ditemukan |
| 18 | SD-UC06-01 | Skenario 6.1 Administrator Mengelola Jadwal Penyewaan Lapangan |
| 19 | SD-UC06-02 | Skenario 6.A1 Administrator Membatalkan Perubahan Jadwal |
| 20 | SD-UC06-03 | Skenario 6.A2 Administrator Melihat Detail Pemesanan Pengunjung |
| 21 | SD-UC06-04 | Skenario 6.A3 Administrator Membatalkan Pemesanan Pengunjung |
| 22 | SD-UC06-05 | Skenario 6.E1 Data Jadwal Belum Lengkap |
| 23 | SD-UC06-06 | Skenario 6.E2 Slot Bentrok dengan Pemesanan |
| 24 | SD-UC07-01 | Skenario 7.1 Mencatat dan Memperbarui Status Pembayaran Member |
| 25 | SD-UC07-02 | Skenario 7.A1 Membatalkan Pembaruan Status Pembayaran |
| 26 | SD-UC08-01 | Skenario 8.1 Melihat Notifikasi Pengingat Pembayaran Member |
| 27 | SD-UC08-02 | Skenario 8.A1 Tidak Ada Member yang Perlu Diingatkan |
| 28 | SD-UC08-03 | Skenario 8.A2 Notifikasi Hilang Setelah Status Pembayaran Member Menjadi Sudah Membayar |
| 29 | SD-UC04-07 | Skenario 4.E3 Pembayaran Tidak Terkonfirmasi Sampai Waktu Habis |

Perbandingan setelah koreksi menunjukkan seluruh 29 skenario pada PDF skenario mempunyai diagram. Ekstraksi teks awal melewatkan SD-UC04-07, tetapi gambar yang dilampirkan pengguna memperlihatkan judul dan pesan diagram tersebut. Delapan pesan fungsi pada SD-UC04-07 kini ditambahkan ke audit. Jumlah pesan fungsi naik dari 275 menjadi 283.

## Pemeriksaan pasangan skenario dan Sequence Diagram

| Dokumen skenario | Diagram pasangan di PDF Sequence | Hasil |
|---|---|---|
| UC-04, Skenario 4.E3 — Pembayaran tidak terkonfirmasi sampai waktu habis | SD-UC04-07 — Pembayaran Tidak Terkonfirmasi Sampai Waktu Habis | Diagram terkonfirmasi dari gambar yang pengguna lampirkan; delapan pesan fungsi diaudit di bawah. |

PDF Skenario mencantumkan 4.E1, 4.E2, dan **4.E3**. Gambar yang dilampirkan mengonfirmasi bahwa diagram untuk 4.E3 ada; diagram tersebut sebelumnya terlewat oleh ekstraksi teks PDF.

### Pemeriksaan proses timeout pada implementasi

Diagram 4.E3 memuat delapan pesan fungsi berikut; statusnya dicantumkan pada tabel audit utama dan bukti implementasinya diringkas di sini:

| Fungsi/komponen | Lokasi | Perilaku dan status |
|---|---|---|
| Hitung mundur dan polling status | `src/pages/public/PembayaranQrisPage.tsx:51,140–150` | UI menghitung sisa waktu, memeriksa backend saat nol, dan polling selama status masih pending. |
| `periksaBatasWaktuPembayaran()` | `src/services/publicApi.ts:293` | Helper tersedia, tetapi tidak dipanggil pada alur pembayaran aktif; page menghitung waktunya sendiri. |
| `tampilkanPemberitahuanWaktuHabis()` | `src/pages/public/PembayaranQrisPage.tsx:37` | Helper string tersedia, tetapi tidak dipanggil; pesan timeout ditampilkan inline oleh JSX sekitar baris 236–251. |
| `perbaruiStatusPembayaran()` | `src/services/publicApi.ts:309` | Aktif dipanggil polling page untuk meminta status pembayaran dari backend. |
| `GET /pembayaran/:orderId/status` | `server/src/routes/public.ts:933–1050` | Mengecek status gateway dan waktu kedaluwarsa; mengunci pembayaran dalam transaksi lalu memperbarui status menjadi expired jika pembayaran belum terkonfirmasi. Pesanan/finalisasi hanya dibuat ketika status paid. |
| `syncExpiredPendingPaymentsWithGateway()` | `server/src/routes/public.ts:409` | Sinkronisasi pembayaran pending yang melewati batas waktu; memvalidasi ke Midtrans sebelum mengubah status. Dipanggil oleh route terkait. |
| Webhook `/midtrans/webhook` | `server/src/routes/public.ts:784–920` | Memverifikasi signature, memetakan hasil gateway, dan memperbarui status transaksi termasuk expired. |
| `tahanSesi()` | `src/services/publicApi.ts:106`; `server/src/routes/public.ts:128` | Kedua deklarasi helper meneruskan data; hold aktual dilakukan oleh route pembuatan pembayaran. |
| `buatQRIS()` | `src/services/publicApi.ts:112`; `server/src/routes/public.ts:132` | Helper passthrough tidak meminta QRIS; request gateway dilakukan oleh route melalui service Midtrans. |
| `tampilkanQRIS()` | `src/services/publicApi.ts:118`; `server/src/routes/public.ts:202` | Helper passthrough; QRIS dirender langsung oleh JSX halaman pembayaran. |
| `lepasSesi()` | `server/src/routes/public.ts:154` | Identity helper tidak dipanggil; status payment yang keluar dari `pending` membuat slot tidak lagi masuk hasil pemeriksaan booking pending. |

SD-UC04-07 berisi delapan pesan fungsi: `kirimDataPemesan()`, `tahanSesi()`, `buatQRIS()`, `tampilkanQRIS()`, `periksaBatasWaktuPembayaran()`, `perbaruiStatusPembayaran()`, `lepasSesi()`, dan `tampilkanPemberitahuanWaktuHabis()`. Dari nama unik baru terhadap 28 diagram sebelumnya, dua adalah `periksaBatasWaktuPembayaran()` dan `tampilkanPemberitahuanWaktuHabis()`; keduanya sudah dideklarasikan tetapi tidak dipanggil pada alur aktif. Skenario timeout belum diuji melalui runtime/gateway.

## Pemeriksaan seluruh pesan per diagram

| Diagram | Nama fungsi pada Sequence Diagram dan status |
|---|---|
| SD-UC01-01 | `bukaHalamanUtama()` AKTIF; `tampilkanHalamanUtama()` AKTIF; `lihatProfilLapangan()` AKTIF; `ambilProfil()` AKTIF; `tampilkanProfilLapangan()` HELPER |
| SD-UC02-01 | `bukaHalamanUtama()` AKTIF; `tampilkanHalamanUtama()` AKTIF; `lihatFasilitasLapangan()` AKTIF; `ambilFasilitas()` AKTIF; `tampilkanFasilitasLapangan()` HELPER |
| SD-UC03-01 | `hubungiAdministrator()` AKTIF ×2; `periksaTautan()` AKTIF ×2; `ambilTautan()` AKTIF ×2; `arahkanKeWhatsApp()` AKTIF ×2 |
| SD-UC04-01 | `lihatJadwalLapangan()` TIDAK DIPANGGIL; `ambilJadwalMingguan()` HELPER; `tampilkanJadwal()` HELPER; `pilihTanggal()` HELPER; `ambilJadwalTanggal()` HELPER; `perbaruiJadwal()` TIDAK DIPANGGIL; `pilihSesi()` AKTIF; `tandaiSesiDipilih()` HELPER; `tampilkanRingkasanSlot()` HELPER; `pesanSekarang()` HELPER; `periksaKetersediaanSesi()` AKTIF; `tampilkanFormDataPemesan()` HELPER; `kirimDataPemesan()` AKTIF; `validasiDataPemesan()` AKTIF; `tahanSesi()` HELPER; `mintaPembayaranQRIS()` TIDAK DITEMUKAN; `tampilkanQRIS()` HELPER; `terimaKonfirmasiPembayaran()` TIDAK DITEMUKAN; `verifikasiKonfirmasiPembayaran()` TIDAK DITEMUKAN; `perbaruiStatusPembayaran()` AKTIF; `simpanPesanan()` HELPER; `tampilkanPembayaranBerhasil()` HELPER |
| SD-UC04-02 | `lihatJadwalLapangan()` TIDAK DIPANGGIL; `ambilJadwalMingguan()` HELPER; `tampilkanJadwal()` HELPER ×2; `pilihTanggal()` HELPER ×2; `ambilJadwalTanggal()` HELPER ×2; `perbaruiJadwal()` TIDAK DIPANGGIL ×2; `pilihSesi()` AKTIF ×2; `tandaiSesiDipilih()` HELPER ×2; `tampilkanRingkasanSlot()` HELPER ×2; `tutupRingkasanSlot()` HELPER; `batalkanPilihanSesi()` HELPER |
| SD-UC04-03 | `kirimDataPemesan()` AKTIF; `tahanSesi()` HELPER; `buatQRIS()` HELPER; `tampilkanQRIS()` HELPER; `batalkanPemesanan()` AKTIF; `tampilkanKonfirmasiPembatalan()` HELPER; `konfirmasiPembatalan()` HELPER; `perbaruiStatusPembayaran()` AKTIF; `lepasSesi()` HELPER |
| SD-UC04-04 | `unduhBuktiPemesanan()` AKTIF; `siapkanBuktiPemesanan()` TIDAK DIPANGGIL; `kirimBerkasBukti()` TIDAK DIPANGGIL; `tampilkanNotifikasiUnduhBerhasil()` TIDAK DIPANGGIL |
| SD-UC04-05 | `pilihTanggal()` HELPER; `ambilJadwalTanggal()` HELPER; `perbaruiJadwal()` TIDAK DIPANGGIL; `pilihSesi()` AKTIF; `tandaiSesiDipilih()` HELPER; `tampilkanRingkasanSlot()` HELPER; `tampilkanFormDataPemesan()` HELPER; `validasiDataPemesan()` AKTIF ×2; `kirimDataPemesan()` AKTIF; `periksaKetersediaanSesi()` AKTIF; `tampilkanPemberitahuanSesiTerisi()` HELPER; `tampilkanJadwal()` HELPER |
| SD-UC04-06 | `kirimDataPemesan()` AKTIF; `validasiDataPemesan()` AKTIF; `tampilkanPesanDataTidakValid()` HELPER |
| SD-UC04-07 | `kirimDataPemesan()` AKTIF; `tahanSesi()` HELPER; `buatQRIS()` HELPER; `tampilkanQRIS()` HELPER; `periksaBatasWaktuPembayaran()` TIDAK DIPANGGIL; `perbaruiStatusPembayaran()` AKTIF; `lepasSesi()` HELPER; `tampilkanPemberitahuanWaktuHabis()` HELPER |
| SD-UC05-01 | `lihatDataMember()` TIDAK DIPANGGIL; `ambilDaftarMember()` TIDAK DIPANGGIL ×2; `tampilkanDaftarMember()` HELPER ×2; `tambahMember()` TIDAK DIPANGGIL; `tampilkanFormDataMember()` HELPER; `simpanDataMember()` AKTIF; `periksaKelengkapanData()` AKTIF; `periksaKeunikanData()` AKTIF; `simpanMember()` AKTIF; `tampilkanNotifikasiBerhasil()` HELPER; `ubahStatusSlot()` HELPER |
| SD-UC05-02 | `lihatDataMember()` TIDAK DIPANGGIL; `ambilDaftarMember()` TIDAK DIPANGGIL ×2; `tampilkanDaftarMember()` HELPER ×2; `tambahMember()` TIDAK DIPANGGIL; `tampilkanFormDataMember()` HELPER; `batalkanPengisian()` HELPER |
| SD-UC05-03 | `lihatSemuaMember()` AKTIF ×2; `ambilDaftarMember()` TIDAK DIPANGGIL ×2; `tampilkanDaftarMember()` HELPER ×2; `tampilkanPilihanTindakan()` HELPER; `tampilkanKonfirmasiNonaktif()` HELPER; `nonaktifkanMember()` AKTIF; `ubahStatusMember()` TIDAK DIPANGGIL; `lepasJadwalMember()` TIDAK DITEMUKAN; `tampilkanNotifikasiBerhasil()` HELPER |
| SD-UC05-04 | `lihatDataMember()` TIDAK DIPANGGIL; `ambilDaftarMember()` TIDAK DIPANGGIL; `tampilkanDaftarMember()` HELPER; `cariMember()` TIDAK DIPANGGIL; `cariDataMember()` AKTIF; `tampilkanDataMember()` HELPER |
| SD-UC05-05 | `lihatSemuaMember()` AKTIF ×2; `ambilDaftarMember()` TIDAK DIPANGGIL ×2; `tampilkanDaftarMember()` HELPER ×2; `tampilkanPilihanTindakan()` HELPER; `tampilkanKonfirmasiAktifkan()` TIDAK DITEMUKAN; `aktifkanMember()` AKTIF; `ubahStatusMember()` TIDAK DIPANGGIL; `tampilkanNotifikasiBerhasil()` HELPER |
| SD-UC05-06 | `lihatDataMember()` TIDAK DIPANGGIL; `ambilDaftarMember()` TIDAK DIPANGGIL; `tampilkanDaftarMember()` HELPER; `tambahMember()` TIDAK DIPANGGIL; `tampilkanFormDataMember()` HELPER; `simpanDataMember()` AKTIF; `periksaKelengkapanData()` AKTIF; `tampilkanPesanDataWajibBelumLengkap()` HELPER |
| SD-UC05-07 | `lihatDataMember()` TIDAK DIPANGGIL; `ambilDaftarMember()` TIDAK DIPANGGIL; `tampilkanDaftarMember()` HELPER; `tambahMember()` TIDAK DIPANGGIL; `tampilkanFormDataMember()` HELPER; `simpanDataMember()` AKTIF; `periksaKelengkapanData()` AKTIF; `periksaKeunikanData()` AKTIF; `tampilkanPeringatanDataDuplikat()` HELPER |
| SD-UC05-08 | `lihatDataMember()` TIDAK DIPANGGIL; `ambilDaftarMember()` TIDAK DIPANGGIL ×2; `tampilkanDaftarMember()` HELPER ×2; `cariMember()` TIDAK DIPANGGIL; `cariDataMember()` AKTIF; `tampilkanPemberitahuanMemberTidakDitemukan()` HELPER; `lihatSemuaMember()` AKTIF |
| SD-UC06-01 | `lihatJadwalPenyewaan()` AKTIF ×2; `ambilJadwalMingguan()` TIDAK DIPANGGIL ×2; `tampilkanJadwalMingguan()` HELPER ×2; `tampilkanFormTambahSlot()` HELPER; `periksaKelengkapanData()` TIDAK DIPANGGIL pada UC-06; `simpanSlot()` AKTIF; `periksaBentrok()` AKTIF; `simpanJadwal()` HELPER; `tampilkanNotifikasiBerhasil()` HELPER |
| SD-UC06-02 | `lihatJadwalPenyewaan()` AKTIF; `ambilJadwalMingguan()` TIDAK DIPANGGIL ×2; `tampilkanJadwalMingguan()` HELPER ×2; `pilihSlot()` HELPER; `tampilkanFormTambahSlot()` HELPER; `batalkanPerubahan()` HELPER |
| SD-UC06-03 | `lihatJadwalPenyewaan()` AKTIF; `ambilJadwalMingguan()` TIDAK DIPANGGIL ×2; `tampilkanJadwalMingguan()` HELPER ×2; `lihatDetailPemesanan()` HELPER; `ambilDetailPemesan()` HELPER; `tampilkanDetailPemesanan()` HELPER; `tutupDetailPemesanan()` HELPER |
| SD-UC06-04 | `lihatJadwalPenyewaan()` AKTIF ×2; `ambilJadwalMingguan()` TIDAK DIPANGGIL ×2; `tampilkanJadwalMingguan()` HELPER ×2; `lihatDetailPemesanan()` HELPER; `ambilDetailPemesan()` HELPER; `tampilkanDetailPemesanan()` HELPER; `tampilkanKonfirmasiPembatalan()` HELPER; `batalkanPesanan()` AKTIF; `catatPembatalan()` HELPER ×2; `tampilkanNotifikasiBerhasil()` HELPER |
| SD-UC06-05 | `lihatJadwalPenyewaan()` AKTIF; `ambilJadwalMingguan()` TIDAK DIPANGGIL; `tampilkanJadwalMingguan()` HELPER; `pilihSlot()` HELPER; `tampilkanFormTambahSlot()` HELPER; `simpanSlot()` AKTIF; `periksaKelengkapanData()` TIDAK DIPANGGIL pada UC-06; `tampilkanPesanDataWajibBelumLengkap()` HELPER |
| SD-UC06-06 | `lihatJadwalPenyewaan()` AKTIF; `ambilJadwalMingguan()` TIDAK DIPANGGIL; `tampilkanJadwalMingguan()` HELPER; `tampilkanFormTambahSlot()` HELPER; `periksaKelengkapanData()` TIDAK DIPANGGIL pada UC-06; `simpanSlot()` AKTIF; `periksaBentrok()` AKTIF; `tampilkanPemberitahuanSlotSedangDipesan()` HELPER; `batalkanPerubahan()` HELPER |
| SD-UC07-01 | `lihatPembayaranMember()` AKTIF; `ambilDaftarPembayaran()` TIDAK DIPANGGIL; `tampilkanDaftarPembayaran()` TIDAK DIPANGGIL; `pilihMember()` HELPER; `ambilDataPembayaran()` HELPER; `tampilkanInformasiPembayaran()` HELPER; `simpanStatusPembayaran()` AKTIF; `ubahStatusPembayaran()` TIDAK DIPANGGIL; `tampilkanPemberitahuanBerhasil()` HELPER |
| SD-UC07-02 | `lihatPembayaranMember()` AKTIF; `ambilDaftarPembayaran()` TIDAK DIPANGGIL; `tampilkanDaftarPembayaran()` TIDAK DIPANGGIL; `pilihMember()` HELPER; `ambilDataPembayaran()` HELPER; `tampilkanInformasiPembayaran()` HELPER; `batalkanPembaruan()` HELPER; `ambilStatusPembayaran()` HELPER; `tampilkanStatusPembayaran()` HELPER |
| SD-UC08-01 | `lihatNotifikasi()` AKTIF; `periksaStatusPembayaran()` HELPER; `identifikasiMemberPerluDiingatkan()` TIDAK DIPANGGIL; `simpanNotifikasi()` HELPER; `ambilDaftarNotifikasi()` TIDAK DIPANGGIL; `tampilkanDaftarNotifikasi()` TIDAK DIPANGGIL; `lihatPembayaranMember()` AKTIF; `ambilDaftarPembayaran()` TIDAK DIPANGGIL; `tampilkanDaftarPembayaran()` TIDAK DIPANGGIL |
| SD-UC08-02 | `lihatNotifikasi()` AKTIF; `periksaStatusPembayaran()` HELPER; `identifikasiMemberPerluDiingatkan()` TIDAK DIPANGGIL; `ambilDaftarNotifikasi()` TIDAK DIPANGGIL; `tampilkanKeteranganTidakAdaNotifikasi()` HELPER |
| SD-UC08-03 | `lihatNotifikasi()` AKTIF ×2; `periksaStatusPembayaran()` HELPER; `identifikasiMemberPerluDiingatkan()` TIDAK DIPANGGIL; `simpanNotifikasi()` HELPER; `ambilDaftarNotifikasi()` TIDAK DIPANGGIL ×2; `tampilkanDaftarNotifikasi()` TIDAK DIPANGGIL ×2; `lihatPembayaranMember()` AKTIF; `ambilDaftarPembayaran()` TIDAK DIPANGGIL; `tampilkanDaftarPembayaran()` TIDAK DIPANGGIL; `pilihMember()` HELPER; `ambilDataPembayaran()` HELPER; `tampilkanInformasiPembayaran()` HELPER; `simpanStatusPembayaran()` AKTIF; `ubahStatusPembayaran()` TIDAK DIPANGGIL; `hapusDataNotifikasi()` HELPER; `tampilkanPemberitahuanBerhasil()` HELPER |

## Lima nama yang tidak ditemukan persis

| Nama pada diagram | Diagram | Bukti proses aktual dan lokasi |
|---|---|---|
| `mintaPembayaranQRIS()` | SD-UC04-01 | Nama tidak ada. `kirimDataPemesan()` di `src/services/publicApi.ts:231` meneruskan ke `createQrisPayment()` di `:235`; server meminta charge melalui service Midtrans. |
| `terimaKonfirmasiPembayaran()` | SD-UC04-01 | Nama tidak ada. Callback/webhook Midtrans ditangani route publik, tanpa fungsi persis bernama ini. |
| `verifikasiKonfirmasiPembayaran()` | SD-UC04-01 | Nama tidak ada. Verifikasi signature aktual adalah `verifyMidtransSignature()` di `server/src/services/midtrans.ts:236`. |
| `lepasJadwalMember()` | SD-UC05-03 | Nama tidak ada. Pelepasan relasi dijalankan dengan SQL inline di handler perubahan status member dalam `server/src/routes/admin.ts`. |
| `tampilkanKonfirmasiAktifkan()` | SD-UC05-05 | Nama tidak ada. Konfirmasi aktivasi dirender melalui state/JSX di `src/pages/admin/AdminDataMemberPage.tsx`, tanpa fungsi tersebut. |

## Lokasi deklarasi dan pemanggilan kunci

| Fungsi atau kelompok | Deklarasi | Pemeriksaan pemanggilan/perilaku |
|---|---|---|
| `bukaHalamanUtama`, `tampilkanHalamanUtama`, `lihatProfilLapangan`, `lihatFasilitasLapangan` | `src/App.tsx:64,79,85,98` | Jalur aplikasi/route aktif. Halaman fasilitas/profil aktual juga menggunakan komponen React. |
| `ambilProfil`, `ambilFasilitas`, `periksaTautan`, `ambilTautan`, `arahkanKeWhatsApp`, `hubungiAdministrator` | `src/services/publicApi.ts:16–48` | Rangkaian kontak aktif; `window.open` berada di `arahkanKeWhatsApp()`. |
| Helpers jadwal/pemesanan publik | `src/services/publicApi.ts:74–231`; nama tambahan page di `src/pages/public/JadwalLapanganPage.tsx:34–66` | Banyak identity/no-op. `pilihSesi()` dipakai UI; request create payment dilakukan `createQrisPayment()`. Query/locking sesi ada di route server. |
| `validasiDataPemesan`, `periksaKetersediaanSesi` | `server/src/routes/public.ts:63,88` | Validasi dan pemeriksaan server nyata; `periksaKetersediaanSesi` dipanggil route sekitar baris 701. |
| Helpers sequence UC-04 pada route publik | `server/src/routes/public.ts:105–250` | Deklarasi dengan nama diagram banyak berupa passthrough dan tidak dipanggil route sebagai proses (contoh `tahanSesi`, `buatQRIS`, `simpanPesanan`, `lepasSesi`). |
| `unduhBuktiPemesanan`, `siapkanBuktiPemesanan`, `kirimBerkasBukti`, `tampilkanNotifikasiUnduhBerhasil` | `src/pages/public/PembayaranBerhasilPage.tsx:173,196,202,208` | Hanya `unduhBuktiPemesanan()` aktif pada handler unduh; tiga helper lain tidak digunakan pada jalur itu. |
| `periksaKelengkapanData`, `periksaKeunikanData`, `periksaBentrok`, `simpanMember` | `server/src/routes/admin.ts:189,199,213,283` | Logika nyata dan pemanggilan route. `simpanMember()` melakukan INSERT melalui `PoolClient`; `periksaBentrok()` helper keputusan, query/lock tetap dijalankan route. |
| Fungsi member di service | `src/services/adminApi.ts:157–263,313–317` | UI tambah memanggil `simpanDataMember()` (`:263`); tidak memakai `tambahMember()` (`:259`). UI status memanggil wrapper aktif `aktifkanMember()`/`nonaktifkanMember()`. Daftar aktual memakai `fetchAdminMembers()`. |
| Fungsi jadwal admin | `src/services/adminApi.ts:327–457` | `lihatJadwalPenyewaan()` dan `simpanSlot()` aktif. `ambilJadwalMingguan`, `pilihSlot`, `tampilkanFormTambahSlot`, `simpanJadwal` helper/unused; konflik diputuskan route server. |
| Pembayaran member | `src/services/adminApi.ts:477–542` | `lihatPembayaranMember()` dan `simpanStatusPembayaran()` aktif; `ubahStatusPembayaran()` dan beberapa `ambil/tampilkan...` tidak dipakai atau passthrough. |
| Notifikasi | `src/services/adminApi.ts:89–133`; `server/src/routes/admin.ts:225,497` | UI memakai `lihatNotifikasi()`. SQL/penyusunan notifikasi ada di backend; `periksaStatusPembayaran`, `simpanNotifikasi`, `hapusDataNotifikasi` service tidak menjalankan SQL. |

## Temuan dan rekomendasi

1. **SD-UC04-01:** tiga nama tidak ditemukan: `mintaPembayaranQRIS()`, `terimaKonfirmasiPembayaran()`, `verifikasiKonfirmasiPembayaran()`. Diagram perlu memakai nama fungsi/handler aktual atau implementasi perlu ditangani sebagai pekerjaan terpisah. Proses terkait memang ada, tetapi nama pesan persisnya tidak.
2. **SD-UC05-03/SD-UC05-05:** `lepasJadwalMember()` dan `tampilkanKonfirmasiAktifkan()` tidak ditemukan. Prosesnya inline SQL dan JSX/state, bukan method tersendiri.
3. **UC-04, UC-05, UC-06, UC-07, UC-08:** banyak deklarasi `tampilkan...()` hanya helper/no-op; UI sesungguhnya dirender oleh JSX. Diagram sebaiknya menaruh pesan pada komponen/lifeline yang benar-benar menjalankan render.
4. **UC-05:** nama yang menggambarkan pemanggilan UI sebaiknya mencerminkan `simpanDataMember()` dan fetch aktual; `simpanMember()` backend nyata dan dipanggil route. `tambahMember()` service ada, tetapi tidak dipakai UI.
5. **UC-06:** `periksaBentrok()` aktif sebagai keputusan boolean, tetapi tidak melakukan query atau lock. `periksaKelengkapanData()` aktif untuk tambah member UC-05, bukan alur slot UC-06. Pesan query/validasi perlu ditempatkan pada route atau fungsi yang aktual.
6. **UC-08:** pemeriksaan, insert/delete, serta query notifikasi berada di server. Helper bernama `periksaStatusPembayaran()`, `simpanNotifikasi()`, `hapusDataNotifikasi()` di service bukan operasi DB aktif.
7. **SD-UC04-04:** tiga helper unduh yang disebut dalam diagram ditemukan tetapi tidak dipanggil pada alur tombol unduh.

## Batas kesimpulan

Ini audit statis; status AKTIF berarti pemanggilan terlihat pada source, bukan pembuktian end-to-end, browser, gateway, atau database. Rangkuman dan laporan sebelumnya dipakai sebagai acuan konteks, bukan bukti implementasi. Tidak ada perbaikan kode atau diagram dilakukan.





## Indeks deklarasi per nama fungsi

Indeks ini melengkapi tabel per diagram dengan file dan baris deklarasi. Semua deklarasi bernama sama di lebih dari satu lapisan dicantumkan. — berarti nama tidak ditemukan sebagai deklarasi persis.

| Nama | File source:baris deklarasi | Status deklarasi | Status pemanggilan/konteks |
|---|---|---|---|
| `bukaHalamanUtama()` | src/App.tsx:79 | Deklarasi ditemukan | Konteks/pemanggilan dicantumkan pada tabel per diagram di atas. |
| `tampilkanHalamanUtama()` | src/App.tsx:64 | Deklarasi ditemukan | Konteks/pemanggilan dicantumkan pada tabel per diagram di atas. |
| `lihatProfilLapangan()` | src/App.tsx:85 | Deklarasi ditemukan | Konteks/pemanggilan dicantumkan pada tabel per diagram di atas. |
| `ambilProfil()` | src/services/publicApi.ts:16 | Deklarasi ditemukan | Konteks/pemanggilan dicantumkan pada tabel per diagram di atas. |
| `tampilkanProfilLapangan()` | src/pages/public/ProfilLapanganPage.tsx:9<br>server/src/routes/public.ts:166 | Deklarasi ditemukan | Konteks/pemanggilan dicantumkan pada tabel per diagram di atas. |
| `lihatFasilitasLapangan()` | src/pages/public/FasilitasLapanganPage.tsx:77<br>src/services/publicApi.ts:28<br>src/App.tsx:98 | Deklarasi ditemukan | Konteks/pemanggilan dicantumkan pada tabel per diagram di atas. |
| `ambilFasilitas()` | src/services/publicApi.ts:22 | Deklarasi ditemukan | Konteks/pemanggilan dicantumkan pada tabel per diagram di atas. |
| `tampilkanFasilitasLapangan()` | src/pages/public/FasilitasLapanganPage.tsx:22<br>src/App.tsx:108<br>server/src/routes/public.ts:170 | Deklarasi ditemukan | Konteks/pemanggilan dicantumkan pada tabel per diagram di atas. |
| `hubungiAdministrator()` | src/services/publicApi.ts:48 | Deklarasi ditemukan | Konteks/pemanggilan dicantumkan pada tabel per diagram di atas. |
| `periksaTautan()` | src/services/publicApi.ts:34<br>server/src/routes/public.ts:75 | Deklarasi ditemukan | Konteks/pemanggilan dicantumkan pada tabel per diagram di atas. |
| `ambilTautan()` | src/services/publicApi.ts:38<br>server/src/routes/public.ts:82 | Deklarasi ditemukan | Konteks/pemanggilan dicantumkan pada tabel per diagram di atas. |
| `arahkanKeWhatsApp()` | src/services/publicApi.ts:44<br>server/src/routes/public.ts:174 | Deklarasi ditemukan | Konteks/pemanggilan dicantumkan pada tabel per diagram di atas. |
| `lihatJadwalLapangan()` | src/pages/public/JadwalLapanganPage.tsx:34<br>src/services/publicApi.ts:146<br>server/src/routes/public.ts:105 | Deklarasi ditemukan | Konteks/pemanggilan dicantumkan pada tabel per diagram di atas. |
| `ambilJadwalMingguan()` | src/services/adminApi.ts:331<br>src/services/publicApi.ts:152<br>server/src/routes/admin.ts:353<br>server/src/routes/public.ts:111 | Deklarasi ditemukan | Konteks/pemanggilan dicantumkan pada tabel per diagram di atas. |
| `tampilkanJadwal()` | src/services/publicApi.ts:74 | Deklarasi ditemukan | Konteks/pemanggilan dicantumkan pada tabel per diagram di atas. |
| `pilihTanggal()` | src/services/publicApi.ts:165<br>server/src/routes/public.ts:178 | Deklarasi ditemukan | Konteks/pemanggilan dicantumkan pada tabel per diagram di atas. |
| `ambilJadwalTanggal()` | src/services/publicApi.ts:158<br>server/src/routes/public.ts:117 | Deklarasi ditemukan | Konteks/pemanggilan dicantumkan pada tabel per diagram di atas. |
| `perbaruiJadwal()` | src/pages/public/JadwalLapanganPage.tsx:40<br>server/src/routes/public.ts:124 | Deklarasi ditemukan | Konteks/pemanggilan dicantumkan pada tabel per diagram di atas. |
| `pilihSesi()` | src/services/publicApi.ts:172<br>server/src/routes/public.ts:182 | Deklarasi ditemukan | Konteks/pemanggilan dicantumkan pada tabel per diagram di atas. |
| `tandaiSesiDipilih()` | src/services/publicApi.ts:183<br>server/src/routes/public.ts:186 | Deklarasi ditemukan | Konteks/pemanggilan dicantumkan pada tabel per diagram di atas. |
| `tampilkanRingkasanSlot()` | src/pages/public/JadwalLapanganPage.tsx:46<br>src/services/publicApi.ts:80<br>server/src/routes/public.ts:190 | Deklarasi ditemukan | Konteks/pemanggilan dicantumkan pada tabel per diagram di atas. |
| `pesanSekarang()` | src/pages/public/JadwalLapanganPage.tsx:60<br>src/services/publicApi.ts:94<br>server/src/routes/public.ts:194 | Deklarasi ditemukan | Konteks/pemanggilan dicantumkan pada tabel per diagram di atas. |
| `periksaKetersediaanSesi()` | src/services/publicApi.ts:201<br>server/src/routes/public.ts:88 | Deklarasi ditemukan | Konteks/pemanggilan dicantumkan pada tabel per diagram di atas. |
| `tampilkanFormDataPemesan()` | src/pages/public/DataPemesanPage.tsx:16<br>src/services/publicApi.ts:100<br>server/src/routes/public.ts:198 | Deklarasi ditemukan | Konteks/pemanggilan dicantumkan pada tabel per diagram di atas. |
| `kirimDataPemesan()` | src/services/publicApi.ts:231 | Deklarasi ditemukan | Konteks/pemanggilan dicantumkan pada tabel per diagram di atas. |
| `validasiDataPemesan()` | src/services/publicApi.ts:212<br>server/src/routes/public.ts:63 | Deklarasi ditemukan | Konteks/pemanggilan dicantumkan pada tabel per diagram di atas. |
| `tahanSesi()` | src/services/publicApi.ts:106<br>server/src/routes/public.ts:128 | Deklarasi ditemukan | Konteks/pemanggilan dicantumkan pada tabel per diagram di atas. |
| `mintaPembayaranQRIS()` | — | TIDAK DITEMUKAN | Konteks/pemanggilan dicantumkan pada tabel per diagram di atas. |
| `tampilkanQRIS()` | src/services/publicApi.ts:118<br>server/src/routes/public.ts:202 | Deklarasi ditemukan | Konteks/pemanggilan dicantumkan pada tabel per diagram di atas. |
| `terimaKonfirmasiPembayaran()` | — | TIDAK DITEMUKAN | Konteks/pemanggilan dicantumkan pada tabel per diagram di atas. |
| `verifikasiKonfirmasiPembayaran()` | — | TIDAK DITEMUKAN | Konteks/pemanggilan dicantumkan pada tabel per diagram di atas. |
| `perbaruiStatusPembayaran()` | src/services/publicApi.ts:309<br>server/src/routes/public.ts:140 | Deklarasi ditemukan | Konteks/pemanggilan dicantumkan pada tabel per diagram di atas. |
| `simpanPesanan()` | src/services/publicApi.ts:130<br>server/src/routes/public.ts:146 | Deklarasi ditemukan | Konteks/pemanggilan dicantumkan pada tabel per diagram di atas. |
| `tampilkanPembayaranBerhasil()` | src/services/publicApi.ts:140<br>server/src/routes/public.ts:206 | Deklarasi ditemukan | Konteks/pemanggilan dicantumkan pada tabel per diagram di atas. |
| `tutupRingkasanSlot()` | src/pages/public/JadwalLapanganPage.tsx:52<br>src/services/publicApi.ts:86<br>server/src/routes/public.ts:222 | Deklarasi ditemukan | Konteks/pemanggilan dicantumkan pada tabel per diagram di atas. |
| `batalkanPilihanSesi()` | src/pages/public/JadwalLapanganPage.tsx:56<br>src/services/publicApi.ts:90<br>server/src/routes/public.ts:226 | Deklarasi ditemukan | Konteks/pemanggilan dicantumkan pada tabel per diagram di atas. |
| `buatQRIS()` | src/services/publicApi.ts:112<br>server/src/routes/public.ts:132 | Deklarasi ditemukan | Konteks/pemanggilan dicantumkan pada tabel per diagram di atas. |
| `batalkanPemesanan()` | src/services/publicApi.ts:334 | Deklarasi ditemukan | Konteks/pemanggilan dicantumkan pada tabel per diagram di atas. |
| `tampilkanKonfirmasiPembatalan()` | src/pages/public/PembayaranQrisPage.tsx:25<br>src/services/adminApi.ts:383<br>server/src/routes/public.ts:230 | Deklarasi ditemukan | Konteks/pemanggilan dicantumkan pada tabel per diagram di atas. |
| `konfirmasiPembatalan()` | src/pages/public/PembayaranQrisPage.tsx:31<br>src/services/adminApi.ts:387<br>server/src/routes/admin.ts:397<br>server/src/routes/public.ts:234 | Deklarasi ditemukan | Konteks/pemanggilan dicantumkan pada tabel per diagram di atas. |
| `lepasSesi()` | server/src/routes/public.ts:154 | Deklarasi ditemukan | Konteks/pemanggilan dicantumkan pada tabel per diagram di atas. |
| `unduhBuktiPemesanan()` | src/pages/public/PembayaranBerhasilPage.tsx:173<br>server/src/routes/public.ts:238 | Deklarasi ditemukan | Konteks/pemanggilan dicantumkan pada tabel per diagram di atas. |
| `siapkanBuktiPemesanan()` | src/pages/public/PembayaranBerhasilPage.tsx:196<br>server/src/routes/public.ts:242 | Deklarasi ditemukan | Konteks/pemanggilan dicantumkan pada tabel per diagram di atas. |
| `kirimBerkasBukti()` | src/pages/public/PembayaranBerhasilPage.tsx:202<br>server/src/routes/public.ts:246 | Deklarasi ditemukan | Konteks/pemanggilan dicantumkan pada tabel per diagram di atas. |
| `tampilkanNotifikasiUnduhBerhasil()` | src/pages/public/PembayaranBerhasilPage.tsx:208<br>server/src/routes/public.ts:250 | Deklarasi ditemukan | Konteks/pemanggilan dicantumkan pada tabel per diagram di atas. |
| `tampilkanPemberitahuanSesiTerisi()` | src/pages/public/JadwalLapanganPage.tsx:66<br>server/src/routes/public.ts:210 | Deklarasi ditemukan | Konteks/pemanggilan dicantumkan pada tabel per diagram di atas. |
| `tampilkanPesanDataTidakValid()` | src/pages/public/DataPemesanPage.tsx:22<br>server/src/routes/public.ts:214 | Deklarasi ditemukan | Konteks/pemanggilan dicantumkan pada tabel per diagram di atas. |
| `lihatDataMember()` | src/services/adminApi.ts:157<br>server/src/routes/admin.ts:231 | Deklarasi ditemukan | Konteks/pemanggilan dicantumkan pada tabel per diagram di atas. |
| `ambilDaftarMember()` | src/services/adminApi.ts:161<br>server/src/routes/admin.ts:235 | Deklarasi ditemukan | Konteks/pemanggilan dicantumkan pada tabel per diagram di atas. |
| `tampilkanDaftarMember()` | src/services/adminApi.ts:177 | Deklarasi ditemukan | Konteks/pemanggilan dicantumkan pada tabel per diagram di atas. |
| `tambahMember()` | src/services/adminApi.ts:259<br>server/src/routes/admin.ts:279 | Deklarasi ditemukan | Konteks/pemanggilan dicantumkan pada tabel per diagram di atas. |
| `tampilkanFormDataMember()` | src/services/adminApi.ts:183 | Deklarasi ditemukan | Konteks/pemanggilan dicantumkan pada tabel per diagram di atas. |
| `simpanDataMember()` | src/services/adminApi.ts:263 | Deklarasi ditemukan | Konteks/pemanggilan dicantumkan pada tabel per diagram di atas. |
| `periksaKelengkapanData()` | src/services/adminApi.ts:349<br>server/src/routes/admin.ts:189 | Deklarasi ditemukan | Konteks/pemanggilan dicantumkan pada tabel per diagram di atas. |
| `periksaKeunikanData()` | server/src/routes/admin.ts:199 | Deklarasi ditemukan | Konteks/pemanggilan dicantumkan pada tabel per diagram di atas. |
| `simpanMember()` | src/services/adminApi.ts:211<br>server/src/routes/admin.ts:283 | Deklarasi ditemukan | Konteks/pemanggilan dicantumkan pada tabel per diagram di atas. |
| `tampilkanNotifikasiBerhasil()` | src/services/adminApi.ts:230<br>server/src/routes/admin.ts:275 | Deklarasi ditemukan | Konteks/pemanggilan dicantumkan pada tabel per diagram di atas. |
| `ubahStatusSlot()` | src/services/adminApi.ts:398<br>server/src/routes/admin.ts:345 | Deklarasi ditemukan | Konteks/pemanggilan dicantumkan pada tabel per diagram di atas. |
| `batalkanPengisian()` | src/services/adminApi.ts:187<br>server/src/routes/admin.ts:325 | Deklarasi ditemukan | Konteks/pemanggilan dicantumkan pada tabel per diagram di atas. |
| `lihatSemuaMember()` | src/services/adminApi.ts:173<br>server/src/routes/admin.ts:251 | Deklarasi ditemukan | Konteks/pemanggilan dicantumkan pada tabel per diagram di atas. |
| `tampilkanPilihanTindakan()` | src/services/adminApi.ts:191<br>server/src/routes/admin.ts:329 | Deklarasi ditemukan | Konteks/pemanggilan dicantumkan pada tabel per diagram di atas. |
| `tampilkanKonfirmasiNonaktif()` | src/services/adminApi.ts:195<br>server/src/routes/admin.ts:267 | Deklarasi ditemukan | Konteks/pemanggilan dicantumkan pada tabel per diagram di atas. |
| `ubahStatusMember()` | src/services/adminApi.ts:236<br>server/src/routes/admin.ts:341 | Deklarasi ditemukan | Konteks/pemanggilan dicantumkan pada tabel per diagram di atas. |
| `lepasJadwalMember()` | — | TIDAK DITEMUKAN | Konteks/pemanggilan dicantumkan pada tabel per diagram di atas. |
| `cariMember()` | src/services/adminApi.ts:165<br>server/src/routes/admin.ts:239 | Deklarasi ditemukan | Konteks/pemanggilan dicantumkan pada tabel per diagram di atas. |
| `cariDataMember()` | src/services/adminApi.ts:169<br>server/src/routes/admin.ts:243 | Deklarasi ditemukan | Konteks/pemanggilan dicantumkan pada tabel per diagram di atas. |
| `tampilkanDataMember()` | src/services/adminApi.ts:205<br>server/src/routes/admin.ts:247 | Deklarasi ditemukan | Konteks/pemanggilan dicantumkan pada tabel per diagram di atas. |
| `tampilkanKonfirmasiAktifkan()` | — | TIDAK DITEMUKAN | Konteks/pemanggilan dicantumkan pada tabel per diagram di atas. |
| `aktifkanMember()` | src/services/adminApi.ts:317<br>server/src/routes/admin.ts:337 | Deklarasi ditemukan | Konteks/pemanggilan dicantumkan pada tabel per diagram di atas. |
| `tampilkanPesanDataWajibBelumLengkap()` | src/services/adminApi.ts:367<br>server/src/routes/admin.ts:259 | Deklarasi ditemukan | Konteks/pemanggilan dicantumkan pada tabel per diagram di atas. |
| `tampilkanPeringatanDataDuplikat()` | src/services/adminApi.ts:224<br>server/src/routes/admin.ts:263 | Deklarasi ditemukan | Konteks/pemanggilan dicantumkan pada tabel per diagram di atas. |
| `tampilkanPemberitahuanMemberTidakDitemukan()` | src/services/adminApi.ts:217<br>server/src/routes/admin.ts:255 | Deklarasi ditemukan | Konteks/pemanggilan dicantumkan pada tabel per diagram di atas. |
| `lihatJadwalPenyewaan()` | src/services/adminApi.ts:327<br>server/src/routes/admin.ts:349 | Deklarasi ditemukan | Konteks/pemanggilan dicantumkan pada tabel per diagram di atas. |
| `tampilkanJadwalMingguan()` | src/services/adminApi.ts:335<br>server/src/routes/admin.ts:357 | Deklarasi ditemukan | Konteks/pemanggilan dicantumkan pada tabel per diagram di atas. |
| `tampilkanFormTambahSlot()` | src/services/adminApi.ts:341<br>server/src/routes/admin.ts:365 | Deklarasi ditemukan | Konteks/pemanggilan dicantumkan pada tabel per diagram di atas. |
| `simpanSlot()` | src/services/adminApi.ts:422<br>server/src/routes/admin.ts:369 | Deklarasi ditemukan | Konteks/pemanggilan dicantumkan pada tabel per diagram di atas. |
| `periksaBentrok()` | src/services/adminApi.ts:360<br>server/src/routes/admin.ts:213 | Deklarasi ditemukan | Konteks/pemanggilan dicantumkan pada tabel per diagram di atas. |
| `simpanJadwal()` | server/src/routes/admin.ts:373 | Deklarasi ditemukan | Konteks/pemanggilan dicantumkan pada tabel per diagram di atas. |
| `pilihSlot()` | src/services/adminApi.ts:418<br>server/src/routes/admin.ts:361 | Deklarasi ditemukan | Konteks/pemanggilan dicantumkan pada tabel per diagram di atas. |
| `batalkanPerubahan()` | src/services/adminApi.ts:436<br>server/src/routes/admin.ts:471 | Deklarasi ditemukan | Konteks/pemanggilan dicantumkan pada tabel per diagram di atas. |
| `lihatDetailPemesanan()` | src/services/adminApi.ts:301<br>server/src/routes/admin.ts:377 | Deklarasi ditemukan | Konteks/pemanggilan dicantumkan pada tabel per diagram di atas. |
| `ambilDetailPemesan()` | src/services/adminApi.ts:305<br>server/src/routes/admin.ts:381 | Deklarasi ditemukan | Konteks/pemanggilan dicantumkan pada tabel per diagram di atas. |
| `tampilkanDetailPemesanan()` | src/services/adminApi.ts:379<br>server/src/routes/admin.ts:385 | Deklarasi ditemukan | Konteks/pemanggilan dicantumkan pada tabel per diagram di atas. |
| `tutupDetailPemesanan()` | src/services/adminApi.ts:309<br>server/src/routes/admin.ts:389 | Deklarasi ditemukan | Konteks/pemanggilan dicantumkan pada tabel per diagram di atas. |
| `batalkanPesanan()` | src/services/adminApi.ts:457<br>server/src/routes/admin.ts:393 | Deklarasi ditemukan | Konteks/pemanggilan dicantumkan pada tabel per diagram di atas. |
| `catatPembatalan()` | src/services/adminApi.ts:394<br>server/src/routes/admin.ts:401 | Deklarasi ditemukan | Konteks/pemanggilan dicantumkan pada tabel per diagram di atas. |
| `tampilkanPemberitahuanSlotSedangDipesan()` | src/services/adminApi.ts:373 | Deklarasi ditemukan | Konteks/pemanggilan dicantumkan pada tabel per diagram di atas. |
| `lihatPembayaranMember()` | src/services/adminApi.ts:477<br>server/src/routes/admin.ts:405 | Deklarasi ditemukan | Konteks/pemanggilan dicantumkan pada tabel per diagram di atas. |
| `ambilDaftarPembayaran()` | src/services/adminApi.ts:483<br>server/src/routes/admin.ts:409 | Deklarasi ditemukan | Konteks/pemanggilan dicantumkan pada tabel per diagram di atas. |
| `tampilkanDaftarPembayaran()` | src/services/adminApi.ts:532<br>server/src/routes/admin.ts:457 | Deklarasi ditemukan | Konteks/pemanggilan dicantumkan pada tabel per diagram di atas. |
| `pilihMember()` | src/services/adminApi.ts:297 | Deklarasi ditemukan | Konteks/pemanggilan dicantumkan pada tabel per diagram di atas. |
| `ambilDataPembayaran()` | src/services/adminApi.ts:506<br>server/src/routes/admin.ts:413 | Deklarasi ditemukan | Konteks/pemanggilan dicantumkan pada tabel per diagram di atas. |
| `tampilkanInformasiPembayaran()` | src/services/adminApi.ts:528<br>server/src/routes/admin.ts:453 | Deklarasi ditemukan | Konteks/pemanggilan dicantumkan pada tabel per diagram di atas. |
| `simpanStatusPembayaran()` | src/services/adminApi.ts:510<br>server/src/routes/admin.ts:417 | Deklarasi ditemukan | Konteks/pemanggilan dicantumkan pada tabel per diagram di atas. |
| `ubahStatusPembayaran()` | src/services/adminApi.ts:521<br>server/src/routes/admin.ts:449 | Deklarasi ditemukan | Konteks/pemanggilan dicantumkan pada tabel per diagram di atas. |
| `tampilkanPemberitahuanBerhasil()` | src/services/adminApi.ts:107<br>server/src/routes/admin.ts:445 | Deklarasi ditemukan | Konteks/pemanggilan dicantumkan pada tabel per diagram di atas. |
| `batalkanPembaruan()` | src/services/adminApi.ts:517<br>server/src/routes/admin.ts:421 | Deklarasi ditemukan | Konteks/pemanggilan dicantumkan pada tabel per diagram di atas. |
| `ambilStatusPembayaran()` | src/services/adminApi.ts:542<br>server/src/routes/admin.ts:465 | Deklarasi ditemukan | Konteks/pemanggilan dicantumkan pada tabel per diagram di atas. |
| `tampilkanStatusPembayaran()` | src/services/adminApi.ts:538<br>server/src/routes/admin.ts:461 | Deklarasi ditemukan | Konteks/pemanggilan dicantumkan pada tabel per diagram di atas. |
| `lihatNotifikasi()` | src/services/adminApi.ts:89 | Deklarasi ditemukan | Konteks/pemanggilan dicantumkan pada tabel per diagram di atas. |
| `periksaStatusPembayaran()` | src/services/adminApi.ts:113<br>server/src/routes/admin.ts:425 | Deklarasi ditemukan | Konteks/pemanggilan dicantumkan pada tabel per diagram di atas. |
| `identifikasiMemberPerluDiingatkan()` | src/services/adminApi.ts:119<br>server/src/routes/admin.ts:225 | Deklarasi ditemukan | Konteks/pemanggilan dicantumkan pada tabel per diagram di atas. |
| `simpanNotifikasi()` | src/services/adminApi.ts:125<br>server/src/routes/admin.ts:429 | Deklarasi ditemukan | Konteks/pemanggilan dicantumkan pada tabel per diagram di atas. |
| `ambilDaftarNotifikasi()` | src/services/adminApi.ts:93 | Deklarasi ditemukan | Konteks/pemanggilan dicantumkan pada tabel per diagram di atas. |
| `tampilkanDaftarNotifikasi()` | src/services/adminApi.ts:97<br>server/src/routes/admin.ts:437 | Deklarasi ditemukan | Konteks/pemanggilan dicantumkan pada tabel per diagram di atas. |
| `tampilkanKeteranganTidakAdaNotifikasi()` | src/services/adminApi.ts:133 | Deklarasi ditemukan | Konteks/pemanggilan dicantumkan pada tabel per diagram di atas. |
| `hapusDataNotifikasi()` | src/services/adminApi.ts:129<br>server/src/routes/admin.ts:433 | Deklarasi ditemukan | Konteks/pemanggilan dicantumkan pada tabel per diagram di atas. |
| `periksaBatasWaktuPembayaran()` | src/services/publicApi.ts:293<br>server/src/routes/public.ts:158 | Deklarasi ditemukan | Helper tersedia, tetapi tidak dipanggil dalam alur timeout aktif; page menghitung waktu dan route status memeriksa kedaluwarsa. |
| `tampilkanPemberitahuanWaktuHabis()` | src/pages/public/PembayaranQrisPage.tsx:37<br>server/src/routes/public.ts:218 | Deklarasi ditemukan | Helper pembentuk teks/passthrough; tidak dipanggil. Pemberitahuan timeout dirender langsung melalui JSX. |





