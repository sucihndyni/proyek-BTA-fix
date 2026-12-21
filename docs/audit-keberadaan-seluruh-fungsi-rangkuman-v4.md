# Audit Keberadaan Seluruh Fungsi Rangkuman Sequence Diagram v4

**Acuan:** Rangkuman_Fungsi_Sequence_Diagram_Revisi_v4.pdf (5 halaman). **Source:** seluruh TypeScript/TSX di src/ dan server/src/ pada working tree saat audit. Audit baca-saja; source, UI, database, konfigurasi, dan diagram tidak diubah.

## A. Rekapitulasi

Nama unik setelah deduplikasi lintas pemakaian bersama: 110. Lima fungsi tambahan halaman 5 dicakup pada UC terkait.

| Kategori | Jumlah nama unik |
|---|---:|
| ADA DAN AKTIF | 39 |
| ADA TETAPI TIDAK DIPANGGIL | 60 |
| ADA, TETAPI HANYA HELPER | 6 |
| TIDAK ADA, TANGGUNG JAWAB TERPENUHI | 5 |
| TIDAK ADA | 0 |
| PERLU VERIFIKASI | 0 |

Status aktif mensyaratkan deklarasi, pemanggilan pada alur terkait, dan tanggung jawab proses yang sesuai. Helper yang mengembalikan input/teks tidak dianggap proses aktif. Audit ini statis dan bukan verifikasi runtime.

## B. Tabel pemeriksaan per Use Case

### UC01 Profil Lapangan

| No. | Fungsi | File dan baris deklarasi | Status | Bukti implementasi / keterangan |
|---:|---|---|---|---|
| 1 | bukaHalamanUtama() | src/App.tsx:79 | **ADA DAN AKTIF** | Deklarasi dan pemanggilan alur ditemukan; tanggung jawab inti berjalan melalui handler/service/route. |
| 2 | tampilkanHalamanUtama() | src/App.tsx:64 | **ADA, TETAPI HANYA HELPER** | Deklarasi ada, tetapi isi berupa helper/passthrough/presenter; bukan proses penuh yang dinyatakan tabel. |
| 3 | lihatProfilLapangan() | src/App.tsx:85 | **ADA DAN AKTIF** | Deklarasi dan pemanggilan alur ditemukan; tanggung jawab inti berjalan melalui handler/service/route. |
| 4 | ambilProfil() | src/services/publicApi.ts:16 | **ADA DAN AKTIF** | Deklarasi dan pemanggilan alur ditemukan; tanggung jawab inti berjalan melalui handler/service/route. |
| 5 | tampilkanProfilLapangan() | src/pages/public/ProfilLapanganPage.tsx:9<br>server/src/routes/public.ts:195 | **ADA DAN AKTIF** | Komponen React mengembalikan JSX dan dipakai oleh halaman publik; fungsi menjalankan tanggung jawab render yang digambarkan. |

### UC02 Fasilitas Lapangan

| No. | Fungsi | File dan baris deklarasi | Status | Bukti implementasi / keterangan |
|---:|---|---|---|---|
| 1 | lihatFasilitasLapangan() | src/App.tsx:98<br>src/pages/public/FasilitasLapanganPage.tsx:77<br>src/services/publicApi.ts:28 | **ADA DAN AKTIF** | Deklarasi dan pemanggilan alur ditemukan; tanggung jawab inti berjalan melalui handler/service/route. |
| 2 | ambilFasilitas() | src/services/publicApi.ts:22 | **ADA DAN AKTIF** | Deklarasi dan pemanggilan alur ditemukan; tanggung jawab inti berjalan melalui handler/service/route. |
| 3 | tampilkanFasilitasLapangan() | src/App.tsx:108<br>src/pages/public/FasilitasLapanganPage.tsx:22<br>server/src/routes/public.ts:199 | **ADA DAN AKTIF** | Komponen React mengembalikan JSX dan dipakai oleh halaman publik; fungsi menjalankan tanggung jawab render yang digambarkan. |

### UC03 WhatsApp Administrator

| No. | Fungsi | File dan baris deklarasi | Status | Bukti implementasi / keterangan |
|---:|---|---|---|---|
| 1 | hubungiAdministrator() | src/services/publicApi.ts:48 | **ADA DAN AKTIF** | Deklarasi dan pemanggilan alur ditemukan; tanggung jawab inti berjalan melalui handler/service/route. |
| 2 | periksaTautan() | src/services/publicApi.ts:34<br>server/src/routes/public.ts:75 | **ADA DAN AKTIF** | Deklarasi dan pemanggilan alur ditemukan; tanggung jawab inti berjalan melalui handler/service/route. |
| 3 | ambilTautan() | src/services/publicApi.ts:38<br>server/src/routes/public.ts:82 | **ADA DAN AKTIF** | Deklarasi dan pemanggilan alur ditemukan; tanggung jawab inti berjalan melalui handler/service/route. |
| 4 | arahkanKeWhatsApp() | src/services/publicApi.ts:44<br>server/src/routes/public.ts:203 | **ADA DAN AKTIF** | Deklarasi dan pemanggilan alur ditemukan; tanggung jawab inti berjalan melalui handler/service/route. |

### UC04 Pemesanan dan Pembayaran Lapangan

| No. | Fungsi | File dan baris deklarasi | Status | Bukti implementasi / keterangan |
|---:|---|---|---|---|
| 1 | lihatJadwalLapangan() | src/pages/public/JadwalLapanganPage.tsx:34<br>src/services/publicApi.ts:146<br>server/src/routes/public.ts:105 | **ADA, TETAPI HANYA HELPER** | Deklarasi ada, tetapi isi berupa helper/passthrough/presenter; bukan proses penuh yang dinyatakan tabel. |
| 2 | ambilJadwalMingguan() | src/services/adminApi.ts:331<br>src/services/publicApi.ts:152<br>server/src/routes/admin.ts:353<br>server/src/routes/public.ts:111 | **ADA TETAPI TIDAK DIPANGGIL** | Deklarasi tersedia, tetapi tidak ditemukan pemanggilan fungsi pada alur terkait; fungsi lain atau state/JSX menangani sebagian interaksi. |
| 3 | tampilkanJadwal() | src/services/publicApi.ts:74 | **ADA, TETAPI HANYA HELPER** | Deklarasi ada, tetapi isi berupa helper/passthrough/presenter; bukan proses penuh yang dinyatakan tabel. |
| 4 | pilihTanggal() | src/services/publicApi.ts:165<br>server/src/routes/public.ts:207 | **ADA TETAPI TIDAK DIPANGGIL** | Deklarasi tersedia, tetapi tidak ditemukan pemanggilan fungsi pada alur terkait; fungsi lain atau state/JSX menangani sebagian interaksi. |
| 5 | ambilJadwalTanggal() | src/services/publicApi.ts:158<br>server/src/routes/public.ts:117 | **ADA, TETAPI HANYA HELPER** | Deklarasi ada, tetapi isi berupa helper/passthrough/presenter; bukan proses penuh yang dinyatakan tabel. |
| 6 | perbaruiJadwal() | src/pages/public/JadwalLapanganPage.tsx:40<br>server/src/routes/public.ts:124 | **ADA TETAPI TIDAK DIPANGGIL** | Deklarasi tersedia, tetapi tidak ditemukan pemanggilan fungsi pada alur terkait; fungsi lain atau state/JSX menangani sebagian interaksi. |
| 7 | pilihSesi() | src/services/publicApi.ts:172<br>server/src/routes/public.ts:211 | **ADA, TETAPI HANYA HELPER** | Deklarasi ada, tetapi isi berupa helper/passthrough/presenter; bukan proses penuh yang dinyatakan tabel. |
| 8 | tandaiSesiDipilih() | src/services/publicApi.ts:183<br>server/src/routes/public.ts:215 | **ADA, TETAPI HANYA HELPER** | Deklarasi ada, tetapi isi berupa helper/passthrough/presenter; bukan proses penuh yang dinyatakan tabel. |
| 9 | tampilkanRingkasanSlot() | src/pages/public/JadwalLapanganPage.tsx:46<br>src/services/publicApi.ts:80<br>server/src/routes/public.ts:219 | **ADA TETAPI TIDAK DIPANGGIL** | Deklarasi tersedia, tetapi tidak ditemukan pemanggilan fungsi pada alur terkait; fungsi lain atau state/JSX menangani sebagian interaksi. |
| 10 | pesanSekarang() | src/pages/public/JadwalLapanganPage.tsx:60<br>src/services/publicApi.ts:94<br>server/src/routes/public.ts:223 | **ADA TETAPI TIDAK DIPANGGIL** | Deklarasi tersedia, tetapi tidak ditemukan pemanggilan fungsi pada alur terkait; fungsi lain atau state/JSX menangani sebagian interaksi. |
| 11 | periksaKetersediaanSesi() | src/services/publicApi.ts:201<br>server/src/routes/public.ts:88 | **ADA DAN AKTIF** | Deklarasi dan pemanggilan alur ditemukan; tanggung jawab inti berjalan melalui handler/service/route. |
| 12 | tampilkanFormDataPemesan() | src/pages/public/DataPemesanPage.tsx:16<br>src/services/publicApi.ts:100<br>server/src/routes/public.ts:227 | **ADA TETAPI TIDAK DIPANGGIL** | Deklarasi tersedia, tetapi tidak ditemukan pemanggilan fungsi pada alur terkait; fungsi lain atau state/JSX menangani sebagian interaksi. |
| 13 | kirimDataPemesan() | src/services/publicApi.ts:231 | **ADA DAN AKTIF** | Deklarasi dan pemanggilan alur ditemukan; tanggung jawab inti berjalan melalui handler/service/route. |
| 14 | validasiDataPemesan() | src/services/publicApi.ts:212<br>server/src/routes/public.ts:63 | **ADA DAN AKTIF** | Deklarasi dan pemanggilan alur ditemukan; tanggung jawab inti berjalan melalui handler/service/route. |
| 15 | tahanSesi() | src/services/publicApi.ts:106<br>server/src/routes/public.ts:128 | **ADA TETAPI TIDAK DIPANGGIL** | Deklarasi tersedia, tetapi tidak ditemukan pemanggilan fungsi pada alur terkait; fungsi lain atau state/JSX menangani sebagian interaksi. |
| 16 | mintaPembayaranQRIS() | — | **TIDAK ADA, TANGGUNG JAWAB TERPENUHI** | Nama persis tidak ada; tanggung jawabnya dijalankan melalui createQrisPayment dan route POST pembayaran. |
| 17 | tampilkanQRIS() | src/services/publicApi.ts:118<br>server/src/routes/public.ts:231 | **ADA TETAPI TIDAK DIPANGGIL** | Deklarasi tersedia, tetapi tidak ditemukan pemanggilan fungsi pada alur terkait; fungsi lain atau state/JSX menangani sebagian interaksi. |
| 18 | terimaKonfirmasiPembayaran() | — | **TIDAK ADA, TANGGUNG JAWAB TERPENUHI** | Deklarasi ada; tanggung jawab yang tercatat berjalan pada route callback/webhook Midtrans. |
| 19 | verifikasiKonfirmasiPembayaran() | — | **TIDAK ADA, TANGGUNG JAWAB TERPENUHI** | Deklarasi ada; tanggung jawab yang tercatat berjalan pada verifyMidtransSignature dan validasi signature_key. |
| 20 | perbaruiStatusPembayaran() | src/services/publicApi.ts:309<br>server/src/routes/public.ts:145 | **ADA DAN AKTIF** | Deklarasi dan pemanggilan alur ditemukan; tanggung jawab inti berjalan melalui handler/service/route. |
| 21 | simpanPesanan() | src/services/publicApi.ts:130<br>server/src/routes/public.ts:304 | **ADA DAN AKTIF** | Deklarasi dan pemanggilan alur ditemukan; tanggung jawab inti berjalan melalui handler/service/route. |
| 22 | tampilkanPembayaranBerhasil() | src/services/publicApi.ts:140<br>server/src/routes/public.ts:235 | **ADA TETAPI TIDAK DIPANGGIL** | Deklarasi tersedia, tetapi tidak ditemukan pemanggilan fungsi pada alur terkait; fungsi lain atau state/JSX menangani sebagian interaksi. |
| 23 | tutupRingkasanSlot() | src/pages/public/JadwalLapanganPage.tsx:52<br>src/services/publicApi.ts:86<br>server/src/routes/public.ts:251 | **ADA TETAPI TIDAK DIPANGGIL** | Deklarasi tersedia, tetapi tidak ditemukan pemanggilan fungsi pada alur terkait; fungsi lain atau state/JSX menangani sebagian interaksi. |
| 24 | batalkanPilihanSesi() | src/pages/public/JadwalLapanganPage.tsx:56<br>src/services/publicApi.ts:90<br>server/src/routes/public.ts:255 | **ADA TETAPI TIDAK DIPANGGIL** | Deklarasi tersedia, tetapi tidak ditemukan pemanggilan fungsi pada alur terkait; fungsi lain atau state/JSX menangani sebagian interaksi. |
| 25 | buatQRIS() | src/services/publicApi.ts:112<br>server/src/routes/public.ts:132 | **ADA TETAPI TIDAK DIPANGGIL** | Deklarasi tersedia, tetapi tidak ditemukan pemanggilan fungsi pada alur terkait; fungsi lain atau state/JSX menangani sebagian interaksi. |
| 26 | batalkanPemesanan() | src/services/publicApi.ts:334 | **ADA DAN AKTIF** | Deklarasi dan pemanggilan alur ditemukan; tanggung jawab inti berjalan melalui handler/service/route. |
| 27 | tampilkanKonfirmasiPembatalan() | src/pages/public/PembayaranQrisPage.tsx:25<br>src/services/adminApi.ts:383<br>server/src/routes/public.ts:259 | **ADA TETAPI TIDAK DIPANGGIL** | Deklarasi tersedia, tetapi tidak ditemukan pemanggilan fungsi pada alur terkait; fungsi lain atau state/JSX menangani sebagian interaksi. |
| 28 | konfirmasiPembatalan() | src/pages/public/PembayaranQrisPage.tsx:31<br>src/services/adminApi.ts:387<br>server/src/routes/admin.ts:397<br>server/src/routes/public.ts:263 | **ADA TETAPI TIDAK DIPANGGIL** | Deklarasi tersedia, tetapi tidak ditemukan pemanggilan fungsi pada alur terkait; fungsi lain atau state/JSX menangani sebagian interaksi. |
| 29 | lepasSesi() | server/src/routes/public.ts:176 | **ADA DAN AKTIF** | Deklarasi dan pemanggilan alur ditemukan; tanggung jawab inti berjalan melalui handler/service/route. |
| 30 | unduhBuktiPemesanan() | src/pages/public/PembayaranBerhasilPage.tsx:173<br>server/src/routes/public.ts:267 | **ADA DAN AKTIF** | Deklarasi dan pemanggilan alur ditemukan; tanggung jawab inti berjalan melalui handler/service/route. |
| 31 | siapkanBuktiPemesanan() | src/pages/public/PembayaranBerhasilPage.tsx:185<br>server/src/routes/public.ts:271 | **ADA DAN AKTIF** | Deklarasi dan pemanggilan alur ditemukan; tanggung jawab inti berjalan melalui handler/service/route. |
| 32 | kirimBerkasBukti() | src/pages/public/PembayaranBerhasilPage.tsx:208<br>server/src/routes/public.ts:275 | **ADA DAN AKTIF** | Deklarasi dan pemanggilan alur ditemukan; tanggung jawab inti berjalan melalui handler/service/route. |
| 33 | tampilkanNotifikasiUnduhBerhasil() | src/pages/public/PembayaranBerhasilPage.tsx:214<br>server/src/routes/public.ts:279 | **ADA TETAPI TIDAK DIPANGGIL** | Deklarasi tersedia, tetapi tidak ditemukan pemanggilan fungsi pada alur terkait; fungsi lain atau state/JSX menangani sebagian interaksi. |
| 34 | tampilkanPemberitahuanSesiTerisi() | src/pages/public/JadwalLapanganPage.tsx:66<br>server/src/routes/public.ts:239 | **ADA DAN AKTIF** | Deklarasi dan pemanggilan alur ditemukan; tanggung jawab inti berjalan melalui handler/service/route. |
| 35 | tampilkanPesanDataTidakValid() | src/pages/public/DataPemesanPage.tsx:22<br>server/src/routes/public.ts:243 | **ADA TETAPI TIDAK DIPANGGIL** | Deklarasi tersedia, tetapi tidak ditemukan pemanggilan fungsi pada alur terkait; fungsi lain atau state/JSX menangani sebagian interaksi. |
| 36 | periksaBatasWaktuPembayaran() | src/services/publicApi.ts:293<br>server/src/routes/public.ts:187 | **ADA DAN AKTIF** | Deklarasi dan pemanggilan alur ditemukan; tanggung jawab inti berjalan melalui handler/service/route. |
| 37 | tampilkanPemberitahuanWaktuHabis() | src/pages/public/PembayaranQrisPage.tsx:37<br>server/src/routes/public.ts:247 | **ADA TETAPI TIDAK DIPANGGIL** | Deklarasi tersedia, tetapi tidak ditemukan pemanggilan fungsi pada alur terkait; fungsi lain atau state/JSX menangani sebagian interaksi. |

### UC05 Kelola Data Member

| No. | Fungsi | File dan baris deklarasi | Status | Bukti implementasi / keterangan |
|---:|---|---|---|---|
| 1 | lihatDataMember() | src/services/adminApi.ts:157<br>server/src/routes/admin.ts:231 | **ADA TETAPI TIDAK DIPANGGIL** | Deklarasi tersedia, tetapi tidak ditemukan pemanggilan fungsi pada alur terkait; fungsi lain atau state/JSX menangani sebagian interaksi. |
| 2 | ambilDaftarMember() | src/services/adminApi.ts:161<br>server/src/routes/admin.ts:235 | **ADA TETAPI TIDAK DIPANGGIL** | Deklarasi tersedia, tetapi tidak ditemukan pemanggilan fungsi pada alur terkait; fungsi lain atau state/JSX menangani sebagian interaksi. |
| 3 | tampilkanDaftarMember() | src/services/adminApi.ts:177 | **ADA TETAPI TIDAK DIPANGGIL** | Deklarasi tersedia, tetapi tidak ditemukan pemanggilan fungsi pada alur terkait; fungsi lain atau state/JSX menangani sebagian interaksi. |
| 4 | tambahMember() | src/services/adminApi.ts:259<br>server/src/routes/admin.ts:279 | **ADA TETAPI TIDAK DIPANGGIL** | Deklarasi tersedia, tetapi tidak ditemukan pemanggilan fungsi pada alur terkait; fungsi lain atau state/JSX menangani sebagian interaksi. |
| 5 | tampilkanFormDataMember() | src/services/adminApi.ts:183 | **ADA TETAPI TIDAK DIPANGGIL** | Deklarasi tersedia, tetapi tidak ditemukan pemanggilan fungsi pada alur terkait; fungsi lain atau state/JSX menangani sebagian interaksi. |
| 6 | simpanDataMember() | src/services/adminApi.ts:263 | **ADA DAN AKTIF** | Deklarasi dan pemanggilan alur ditemukan; tanggung jawab inti berjalan melalui handler/service/route. |
| 7 | periksaKelengkapanData() | src/services/adminApi.ts:349<br>server/src/routes/admin.ts:189 | **ADA DAN AKTIF** | Deklarasi dan pemanggilan alur ditemukan; tanggung jawab inti berjalan melalui handler/service/route. |
| 8 | periksaKeunikanData() | server/src/routes/admin.ts:199 | **ADA DAN AKTIF** | Deklarasi dan pemanggilan alur ditemukan; tanggung jawab inti berjalan melalui handler/service/route. |
| 9 | simpanMember() | src/services/adminApi.ts:211<br>server/src/routes/admin.ts:283 | **ADA DAN AKTIF** | Deklarasi dan pemanggilan alur ditemukan; tanggung jawab inti berjalan melalui handler/service/route. |
| 10 | tampilkanNotifikasiBerhasil() | src/services/adminApi.ts:230<br>server/src/routes/admin.ts:275 | **ADA TETAPI TIDAK DIPANGGIL** | Deklarasi tersedia, tetapi tidak ditemukan pemanggilan fungsi pada alur terkait; fungsi lain atau state/JSX menangani sebagian interaksi. |
| 11 | ubahStatusSlot() | src/services/adminApi.ts:398<br>server/src/routes/admin.ts:345 | **ADA TETAPI TIDAK DIPANGGIL** | Deklarasi tersedia, tetapi tidak ditemukan pemanggilan fungsi pada alur terkait; fungsi lain atau state/JSX menangani sebagian interaksi. |
| 12 | batalkanPengisian() | src/services/adminApi.ts:187<br>server/src/routes/admin.ts:325 | **ADA TETAPI TIDAK DIPANGGIL** | Deklarasi tersedia, tetapi tidak ditemukan pemanggilan fungsi pada alur terkait; fungsi lain atau state/JSX menangani sebagian interaksi. |
| 13 | tampilkanPilihanTindakan() | src/services/adminApi.ts:191<br>server/src/routes/admin.ts:329 | **ADA TETAPI TIDAK DIPANGGIL** | Deklarasi tersedia, tetapi tidak ditemukan pemanggilan fungsi pada alur terkait; fungsi lain atau state/JSX menangani sebagian interaksi. |
| 14 | tampilkanKonfirmasiNonaktif() | src/services/adminApi.ts:195<br>server/src/routes/admin.ts:267 | **ADA TETAPI TIDAK DIPANGGIL** | Deklarasi tersedia, tetapi tidak ditemukan pemanggilan fungsi pada alur terkait; fungsi lain atau state/JSX menangani sebagian interaksi. |
| 15 | nonaktifkanMember() | src/services/adminApi.ts:313<br>server/src/routes/admin.ts:333 | **ADA DAN AKTIF** | Deklarasi dan pemanggilan alur ditemukan; tanggung jawab inti berjalan melalui handler/service/route. |
| 16 | ubahStatusMember() | src/services/adminApi.ts:236<br>server/src/routes/admin.ts:341 | **ADA TETAPI TIDAK DIPANGGIL** | Deklarasi tersedia, tetapi tidak ditemukan pemanggilan fungsi pada alur terkait; fungsi lain atau state/JSX menangani sebagian interaksi. |
| 17 | lepasJadwalMember() | — | **TIDAK ADA, TANGGUNG JAWAB TERPENUHI** | Deklarasi ada; tanggung jawab yang tercatat berjalan pada SQL pelepasan relasi pada route admin. |
| 18 | aktifkanMember() | src/services/adminApi.ts:317<br>server/src/routes/admin.ts:337 | **ADA DAN AKTIF** | Deklarasi dan pemanggilan alur ditemukan; tanggung jawab inti berjalan melalui handler/service/route. |
| 19 | tampilkanKonfirmasiAktifkan() | — | **TIDAK ADA, TANGGUNG JAWAB TERPENUHI** | Deklarasi ada; tanggung jawab yang tercatat berjalan pada React state/JSX dialog aktivasi. |
| 20 | cariMember() | src/services/adminApi.ts:165<br>server/src/routes/admin.ts:239 | **ADA TETAPI TIDAK DIPANGGIL** | Deklarasi tersedia, tetapi tidak ditemukan pemanggilan fungsi pada alur terkait; fungsi lain atau state/JSX menangani sebagian interaksi. |
| 21 | cariDataMember() | src/services/adminApi.ts:169<br>server/src/routes/admin.ts:243 | **ADA DAN AKTIF** | Deklarasi dan pemanggilan alur ditemukan; tanggung jawab inti berjalan melalui handler/service/route. |
| 22 | tampilkanDataMember() | src/services/adminApi.ts:205<br>server/src/routes/admin.ts:247 | **ADA TETAPI TIDAK DIPANGGIL** | Deklarasi tersedia, tetapi tidak ditemukan pemanggilan fungsi pada alur terkait; fungsi lain atau state/JSX menangani sebagian interaksi. |
| 23 | tampilkanPesanDataWajibBelumLengkap() | src/services/adminApi.ts:367<br>server/src/routes/admin.ts:259 | **ADA TETAPI TIDAK DIPANGGIL** | Deklarasi tersedia, tetapi tidak ditemukan pemanggilan fungsi pada alur terkait; fungsi lain atau state/JSX menangani sebagian interaksi. |
| 24 | tampilkanPeringatanDataDuplikat() | src/services/adminApi.ts:224<br>server/src/routes/admin.ts:263 | **ADA TETAPI TIDAK DIPANGGIL** | Deklarasi tersedia, tetapi tidak ditemukan pemanggilan fungsi pada alur terkait; fungsi lain atau state/JSX menangani sebagian interaksi. |
| 25 | tampilkanPemberitahuanMemberTidakDitemukan() | src/services/adminApi.ts:217<br>server/src/routes/admin.ts:255 | **ADA TETAPI TIDAK DIPANGGIL** | Deklarasi tersedia, tetapi tidak ditemukan pemanggilan fungsi pada alur terkait; fungsi lain atau state/JSX menangani sebagian interaksi. |

### UC06 Kelola Jadwal Penyewaan

| No. | Fungsi | File dan baris deklarasi | Status | Bukti implementasi / keterangan |
|---:|---|---|---|---|
| 1 | lihatSemuaMember() | src/services/adminApi.ts:173<br>server/src/routes/admin.ts:251 | **ADA DAN AKTIF** | Deklarasi dan pemanggilan alur ditemukan; tanggung jawab inti berjalan melalui handler/service/route. |
| 2 | lihatJadwalPenyewaan() | src/services/adminApi.ts:327<br>server/src/routes/admin.ts:349 | **ADA DAN AKTIF** | Deklarasi dan pemanggilan alur ditemukan; tanggung jawab inti berjalan melalui handler/service/route. |
| 3 | tampilkanJadwalMingguan() | src/services/adminApi.ts:335<br>server/src/routes/admin.ts:357 | **ADA TETAPI TIDAK DIPANGGIL** | Deklarasi tersedia, tetapi tidak ditemukan pemanggilan fungsi pada alur terkait; fungsi lain atau state/JSX menangani sebagian interaksi. |
| 4 | pilihSlot() | src/services/adminApi.ts:418<br>server/src/routes/admin.ts:361 | **ADA TETAPI TIDAK DIPANGGIL** | Deklarasi tersedia, tetapi tidak ditemukan pemanggilan fungsi pada alur terkait; fungsi lain atau state/JSX menangani sebagian interaksi. |
| 5 | tampilkanFormTambahSlot() | src/services/adminApi.ts:341<br>server/src/routes/admin.ts:365 | **ADA TETAPI TIDAK DIPANGGIL** | Deklarasi tersedia, tetapi tidak ditemukan pemanggilan fungsi pada alur terkait; fungsi lain atau state/JSX menangani sebagian interaksi. |
| 6 | simpanSlot() | src/services/adminApi.ts:422<br>server/src/routes/admin.ts:369 | **ADA DAN AKTIF** | Deklarasi dan pemanggilan alur ditemukan; tanggung jawab inti berjalan melalui handler/service/route. |
| 7 | periksaBentrok() | src/services/adminApi.ts:360<br>server/src/routes/admin.ts:213 | **ADA DAN AKTIF** | Deklarasi dan pemanggilan alur ditemukan; tanggung jawab inti berjalan melalui handler/service/route. |
| 8 | simpanJadwal() | server/src/routes/admin.ts:373 | **ADA TETAPI TIDAK DIPANGGIL** | Deklarasi tersedia, tetapi tidak ditemukan pemanggilan fungsi pada alur terkait; fungsi lain atau state/JSX menangani sebagian interaksi. |
| 9 | batalkanPerubahan() | src/services/adminApi.ts:436<br>server/src/routes/admin.ts:471 | **ADA TETAPI TIDAK DIPANGGIL** | Deklarasi tersedia, tetapi tidak ditemukan pemanggilan fungsi pada alur terkait; fungsi lain atau state/JSX menangani sebagian interaksi. |
| 10 | lihatDetailPemesanan() | src/services/adminApi.ts:301<br>server/src/routes/admin.ts:377 | **ADA TETAPI TIDAK DIPANGGIL** | Deklarasi tersedia, tetapi tidak ditemukan pemanggilan fungsi pada alur terkait; fungsi lain atau state/JSX menangani sebagian interaksi. |
| 11 | ambilDetailPemesan() | src/services/adminApi.ts:305<br>server/src/routes/admin.ts:381 | **ADA TETAPI TIDAK DIPANGGIL** | Deklarasi tersedia, tetapi tidak ditemukan pemanggilan fungsi pada alur terkait; fungsi lain atau state/JSX menangani sebagian interaksi. |
| 12 | tampilkanDetailPemesanan() | src/services/adminApi.ts:379<br>server/src/routes/admin.ts:385 | **ADA TETAPI TIDAK DIPANGGIL** | Deklarasi tersedia, tetapi tidak ditemukan pemanggilan fungsi pada alur terkait; fungsi lain atau state/JSX menangani sebagian interaksi. |
| 13 | tutupDetailPemesanan() | src/services/adminApi.ts:309<br>server/src/routes/admin.ts:389 | **ADA TETAPI TIDAK DIPANGGIL** | Deklarasi tersedia, tetapi tidak ditemukan pemanggilan fungsi pada alur terkait; fungsi lain atau state/JSX menangani sebagian interaksi. |
| 14 | batalkanPesanan() | src/services/adminApi.ts:457<br>server/src/routes/admin.ts:393 | **ADA DAN AKTIF** | Deklarasi dan pemanggilan alur ditemukan; tanggung jawab inti berjalan melalui handler/service/route. |
| 15 | catatPembatalan() | src/services/adminApi.ts:394<br>server/src/routes/admin.ts:401 | **ADA TETAPI TIDAK DIPANGGIL** | Deklarasi tersedia, tetapi tidak ditemukan pemanggilan fungsi pada alur terkait; fungsi lain atau state/JSX menangani sebagian interaksi. |
| 16 | tampilkanPemberitahuanSlotSedangDipesan() | src/services/adminApi.ts:373 | **ADA DAN AKTIF** | Deklarasi dan pemanggilan alur ditemukan; tanggung jawab inti berjalan melalui handler/service/route. |

### UC07 Pembayaran Member

| No. | Fungsi | File dan baris deklarasi | Status | Bukti implementasi / keterangan |
|---:|---|---|---|---|
| 1 | lihatPembayaranMember() | src/services/adminApi.ts:477<br>server/src/routes/admin.ts:405 | **ADA DAN AKTIF** | Deklarasi dan pemanggilan alur ditemukan; tanggung jawab inti berjalan melalui handler/service/route. |
| 2 | ambilDaftarPembayaran() | src/services/adminApi.ts:483<br>server/src/routes/admin.ts:409 | **ADA TETAPI TIDAK DIPANGGIL** | Deklarasi tersedia, tetapi tidak ditemukan pemanggilan fungsi pada alur terkait; fungsi lain atau state/JSX menangani sebagian interaksi. |
| 3 | tampilkanDaftarPembayaran() | src/services/adminApi.ts:532<br>server/src/routes/admin.ts:457 | **ADA TETAPI TIDAK DIPANGGIL** | Deklarasi tersedia, tetapi tidak ditemukan pemanggilan fungsi pada alur terkait; fungsi lain atau state/JSX menangani sebagian interaksi. |
| 4 | pilihMember() | src/services/adminApi.ts:297 | **ADA TETAPI TIDAK DIPANGGIL** | Deklarasi tersedia, tetapi tidak ditemukan pemanggilan fungsi pada alur terkait; fungsi lain atau state/JSX menangani sebagian interaksi. |
| 5 | ambilDataPembayaran() | src/services/adminApi.ts:506<br>server/src/routes/admin.ts:413 | **ADA TETAPI TIDAK DIPANGGIL** | Deklarasi tersedia, tetapi tidak ditemukan pemanggilan fungsi pada alur terkait; fungsi lain atau state/JSX menangani sebagian interaksi. |
| 6 | tampilkanInformasiPembayaran() | src/services/adminApi.ts:528<br>server/src/routes/admin.ts:453 | **ADA TETAPI TIDAK DIPANGGIL** | Deklarasi tersedia, tetapi tidak ditemukan pemanggilan fungsi pada alur terkait; fungsi lain atau state/JSX menangani sebagian interaksi. |
| 7 | simpanStatusPembayaran() | src/services/adminApi.ts:510<br>server/src/routes/admin.ts:417 | **ADA DAN AKTIF** | Deklarasi dan pemanggilan alur ditemukan; tanggung jawab inti berjalan melalui handler/service/route. |
| 8 | ubahStatusPembayaran() | src/services/adminApi.ts:521<br>server/src/routes/admin.ts:449 | **ADA TETAPI TIDAK DIPANGGIL** | Deklarasi tersedia, tetapi tidak ditemukan pemanggilan fungsi pada alur terkait; fungsi lain atau state/JSX menangani sebagian interaksi. |
| 9 | tampilkanPemberitahuanBerhasil() | src/services/adminApi.ts:107<br>server/src/routes/admin.ts:445 | **ADA TETAPI TIDAK DIPANGGIL** | Deklarasi tersedia, tetapi tidak ditemukan pemanggilan fungsi pada alur terkait; fungsi lain atau state/JSX menangani sebagian interaksi. |
| 10 | batalkanPembaruan() | src/services/adminApi.ts:517<br>server/src/routes/admin.ts:421 | **ADA TETAPI TIDAK DIPANGGIL** | Deklarasi tersedia, tetapi tidak ditemukan pemanggilan fungsi pada alur terkait; fungsi lain atau state/JSX menangani sebagian interaksi. |
| 11 | ambilStatusPembayaran() | src/services/adminApi.ts:542<br>server/src/routes/admin.ts:465 | **ADA TETAPI TIDAK DIPANGGIL** | Deklarasi tersedia, tetapi tidak ditemukan pemanggilan fungsi pada alur terkait; fungsi lain atau state/JSX menangani sebagian interaksi. |
| 12 | tampilkanStatusPembayaran() | src/services/adminApi.ts:538<br>server/src/routes/admin.ts:461 | **ADA TETAPI TIDAK DIPANGGIL** | Deklarasi tersedia, tetapi tidak ditemukan pemanggilan fungsi pada alur terkait; fungsi lain atau state/JSX menangani sebagian interaksi. |
| 13 | periksaStatusPembayaran() | src/services/adminApi.ts:113<br>server/src/routes/admin.ts:425 | **ADA TETAPI TIDAK DIPANGGIL** | Deklarasi tersedia, tetapi tidak ditemukan pemanggilan fungsi pada alur terkait; fungsi lain atau state/JSX menangani sebagian interaksi. |

### UC08 Notifikasi Pengingat Pembayaran Member

| No. | Fungsi | File dan baris deklarasi | Status | Bukti implementasi / keterangan |
|---:|---|---|---|---|
| 1 | identifikasiMemberPerluDiingatkan() | src/services/adminApi.ts:119<br>server/src/routes/admin.ts:225 | **ADA TETAPI TIDAK DIPANGGIL** | Deklarasi tersedia, tetapi tidak ditemukan pemanggilan fungsi pada alur terkait; fungsi lain atau state/JSX menangani sebagian interaksi. |
| 2 | simpanNotifikasi() | src/services/adminApi.ts:125<br>server/src/routes/admin.ts:429 | **ADA TETAPI TIDAK DIPANGGIL** | Deklarasi tersedia, tetapi tidak ditemukan pemanggilan fungsi pada alur terkait; fungsi lain atau state/JSX menangani sebagian interaksi. |
| 3 | ambilDaftarNotifikasi() | src/services/adminApi.ts:93 | **ADA TETAPI TIDAK DIPANGGIL** | Deklarasi tersedia, tetapi tidak ditemukan pemanggilan fungsi pada alur terkait; fungsi lain atau state/JSX menangani sebagian interaksi. |
| 4 | lihatNotifikasi() | src/services/adminApi.ts:89 | **ADA DAN AKTIF** | Deklarasi dan pemanggilan alur ditemukan; tanggung jawab inti berjalan melalui handler/service/route. |
| 5 | tampilkanDaftarNotifikasi() | src/services/adminApi.ts:97<br>server/src/routes/admin.ts:437 | **ADA TETAPI TIDAK DIPANGGIL** | Deklarasi tersedia, tetapi tidak ditemukan pemanggilan fungsi pada alur terkait; fungsi lain atau state/JSX menangani sebagian interaksi. |
| 6 | tampilkanKeteranganTidakAdaNotifikasi() | src/services/adminApi.ts:133 | **ADA TETAPI TIDAK DIPANGGIL** | Deklarasi tersedia, tetapi tidak ditemukan pemanggilan fungsi pada alur terkait; fungsi lain atau state/JSX menangani sebagian interaksi. |
| 7 | hapusDataNotifikasi() | src/services/adminApi.ts:129<br>server/src/routes/admin.ts:433 | **ADA TETAPI TIDAK DIPANGGIL** | Deklarasi tersedia, tetapi tidak ditemukan pemanggilan fungsi pada alur terkait; fungsi lain atau state/JSX menangani sebagian interaksi. |

## C. Nama tanpa deklarasi persis, tetapi tanggung jawabnya ditemukan

| Fungsi | Implementasi ekuivalen | Bukti utama |
|---|---|---|
| mintaPembayaranQRIS() | createQrisPayment dan route POST pembayaran | src/services/publicApi.ts; server/src/routes/public.ts |
| terimaKonfirmasiPembayaran() | route callback/webhook Midtrans | server/src/routes/public.ts |
| verifikasiKonfirmasiPembayaran() | verifyMidtransSignature dan validasi signature_key | server/src/routes/public.ts |
| lepasJadwalMember() | SQL pelepasan relasi pada route admin | server/src/routes/admin.ts |
| tampilkanKonfirmasiAktifkan() | React state/JSX dialog aktivasi | src/pages/admin/AdminDataMemberPage.tsx |

## D. Nama dan tanggung jawab yang benar-benar tidak ditemukan

Tidak ada. Empat pesan detail pemesanan UC-06 memang tidak ditemukan sebagai operasi aktif, tetapi deklarasi helper passthrough dengan nama tersebut tersedia di src/services/adminApi.ts dan server/src/routes/admin.ts; statusnya ADA, TETAPI HANYA HELPER, bukan TIDAK ADA.

## E. Temuan dan kesimpulan

- UC-04: permintaan transaksi dikirim oleh public API; route publik menangani transaksi, callback Midtrans, validasi signature, finalisasi, dan timeout. Tiga nama tambahan mintaPembayaranQRIS(), terimaKonfirmasiPembayaran(), dan verifikasiKonfirmasiPembayaran() tidak dideklarasikan persis, tetapi proses ekuivalennya ditemukan.
- UC-05: route backend menjalankan validasi kelengkapan/keunikan dan simpanMember. Sejumlah deklarasi pada service/route hanya helper; status UI dan dialog menggunakan React state/JSX.
- UC-06: penyimpanan slot memanggil API dan pemeriksaan bentrok dilakukan server. Fungsi detail pemesanan yang ada hanya helper passthrough dan tidak membuktikan adanya alur detail tersendiri.
- UC-08: daftar notifikasi dimuat melalui GET route. Pembuatan/sinkronisasi dan penghapusan terjadi melalui SQL route; helper simpanNotifikasi() dan hapusDataNotifikasi() sendiri hanya passthrough.

Dari 110 nama unik, 39 tersedia, dipanggil, dan menjalankan tanggung jawab inti; 60 deklarasi tidak ditemukan dipanggil pada alur; 6 hanya helper/passthrough; 5 tidak memiliki nama persis tetapi tanggung jawab ekuivalen; 0 tanggung jawab tidak ditemukan.

### Rujukan source utama

- src/App.tsx
- src/services/publicApi.ts dan src/pages/public/*.tsx
- server/src/routes/public.ts
- src/services/adminApi.ts dan src/pages/admin/*.tsx
- server/src/routes/admin.ts
