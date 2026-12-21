# Hasil Pengujian Runtime 29 Sequence Diagram BTA

## Ringkasan

Pengujian runtime aman yang dapat dilakukan sudah dijalankan terhadap aplikasi lokal sebenarnya. **3 diagram LULUS RUNTIME**, **1 BELUM DIUJI** (UC-04-06 memiliki bukti backend parsial), **25 TERHALANG**, **0 GAGAL RUNTIME**, dan **0 TIDAK BERLAKU**. UC-03 kini lulus untuk navigasi CTA sampai host WhatsApp; tidak ada pesan yang dikirim. Tidak ada klaim seluruh aplikasi lulus runtime.

## Lingkungan, kondisi awal, dan keselamatan data

- Pemeriksaan GET read-only terbaru: frontend `http://127.0.0.1:5173/` merespons HTTP 200; backend tersedia karena `GET /api/public/bootstrap` merespons HTTP 200. `GET /` pada backend merespons HTTP 404 (route root tidak disediakan), bukan bukti backend mati.
- Konfigurasi yang dibaca tanpa menampilkan rahasia menunjuk ke PostgreSQL lokal `belalang_tennis_academy`; `MIDTRANS_IS_PRODUCTION=false` (sandbox). Nilai password, URL lengkap, dan key Midtrans tidak ditampilkan.
- Chrome tersedia dan dipakai headless untuk membuka halaman publik sebenarnya serta mengklik CTA dengan mouse event pada profil sementara terisolasi. Playwright/Puppeteer dan browser automation package tidak tersedia.
- Browser pengujian tidak memiliki cookie admin. `GET /api/admin/session` memberi 401 “Sesi administrator tidak valid.” Akun/password administrator tidak diketahui/digunakan.
- Baseline sebelum uji: member 31, jadwal 84, booking 7, pembayaran lapangan 46, pembayaran member 91, notifikasi 2. Seluruh pembacaan hitungan menggunakan transaksi PostgreSQL `READ ONLY`.
- Tidak ada booking/payment/member/jadwal yang dibuat. Tidak ada pembayaran sungguhan atau sandbox yang dimulai. Endpoint jadwal publik tidak dipanggil karena handler dapat menjalankan sinkronisasi payment pending kedaluwarsa; endpoint dashboard/count/notifikasi admin juga tidak dipanggil karena sinkronisasi UC-08 dapat menambahkan reminder.
- Tidak ada source, `.env`, schema, data, diagram, skenario, atau konfigurasi yang diubah.

## Hasil aktual

| Diagram | Status | Langkah runtime dan bukti yang benar-benar diperoleh |
|---|---|---|
| SD-UC01-01 — Melihat Informasi Profil Lapangan | **LULUS RUNTIME** | Chrome headless membuka `/profil`; dokumen memiliki judul BTA, React ter-mount, H1 “Profil Lapangan”. `GET /api/public/bootstrap` memberi HTTP 200, `source=postgresql`, profil tersedia, 3 layanan dan 3 fasilitas. Alur ini hanya membaca data. |
| SD-UC02-01 — Melihat Informasi Fasilitas Lapangan | **LULUS RUNTIME** | Chrome headless membuka `/fasilitas`; React ter-mount dan H1 “Fasilitas Lapangan”. Bootstrap yang dipakai halaman memberi HTTP 200 dan tiga fasilitas aktif. Tidak ada mutasi data. |
| SD-UC03-01 — Menghubungi Administrator Melalui WhatsApp | **LULUS RUNTIME** | GET Beranda merespons HTTP 200 dan Chrome merender heading “Lapangan tenis indoor di Pekanbaru” serta CTA “Hubungi via WhatsApp”. Href CTA aktual memiliki skema HTTPS dan host `wa.me`; GET `/api/public/bootstrap` merespons HTTP 200 dan konfigurasi tautan WhatsApp aktif juga ber-host `wa.me`. Klik CTA membuka tab yang diarahkan ke host `api.whatsapp.com`. Tidak ada pesan yang dikirim. Nomor/path tujuan tidak ditampilkan dalam laporan. |
| SD-UC04-01 — Pengunjung Melakukan Pemesanan dan Pembayaran Lapangan | **TERHALANG** | Belum dijalankan. Tidak ada sesi test kosong yang dipastikan aman; flow akan membuat hold/payment dan memanggil sandbox. |
| SD-UC04-02 — Pengunjung Mengganti Pilihan Tanggal atau Sesi | **TERHALANG** | Belum dijalankan. Halaman jadwal memanggil GET yang juga dapat sinkronisasi payment pending kedaluwarsa, berpotensi mengubah transaksi lama. |
| SD-UC04-03 — Pengunjung Membatalkan Pemesanan Sebelum Pembayaran Terkonfirmasi | **TERHALANG** | Belum dibuat order uji; tidak mengirim pembatalan terhadap transaksi lama. |
| SD-UC04-04 — Pengunjung Mengunduh Bukti Pemesanan | **TERHALANG** | Belum ada order uji yang berstatus paid untuk menjadi input unduhan. Tidak memakai bukti pemesanan pengunjung lain. |
| SD-UC04-05 — Sesi Sudah Tidak Tersedia | **TERHALANG** | Belum mengirim request konflik karena target slot belum dikonfirmasi khusus untuk uji. Tidak menyentuh booking/hold lama. |
| SD-UC04-06 — Data Pemesan Tidak Valid | **BELUM DIUJI** | Langkah backend parsial sebelumnya diuji: POST `/api/public/pembayaran` dengan `{}` menghasilkan HTTP 400 dan JSON `{"error":"Data pemesan dan slot jadwal wajib diisi dengan benar."}`. Form browser belum diuji. Percobaan lanjutan tidak membuka `/jadwal` atau `/data-pemesan`: source menunjukkan GET jadwal memanggil sinkronisasi payment pending kedaluwarsa, dan `/data-pemesan` memerlukan slot terpilih. Jadi validasi UI tidak dibuktikan dan tidak ada request booking/payment baru dalam tahap ini. |
| SD-UC04-07 — Pembayaran Tidak Terkonfirmasi Sampai Waktu Habis | **TERHALANG** | Belum dibuat payment sandbox uji untuk menunggu timeout; tidak menjalankan polling yang dapat memfinalisasi/mengubah payment lama. |
| SD-UC05-01 — Administrator Mengelola Data Member | **TERHALANG** | Tidak ada sesi admin dan tidak ada marker member/jadwal uji yang disiapkan. POST member berpotensi menambah member, jadwal, tagihan, dan notifikasi. |
| SD-UC05-02 — Administrator Membatalkan Pengisian Data Member | **TERHALANG** | Memerlukan sesi admin agar form aktual bisa digunakan. Tidak ada POST yang dicoba. |
| SD-UC05-03 — Administrator Menonaktifkan Member | **TERHALANG** | Memerlukan sesi admin dan target member test; tidak mengubah member lama. |
| SD-UC05-04 — Administrator Mencari Member | **TERHALANG** | Memerlukan sesi admin; tidak membaca/mengekspor data pribadi member lewat halaman admin. |
| SD-UC05-05 — Administrator Mengaktifkan Kembali Member | **TERHALANG** | Memerlukan sesi admin dan member test nonaktif; tidak mengubah member lama. |
| SD-UC05-06 — Data Wajib Belum Lengkap | **TERHALANG** | Memerlukan sesi admin dan pengujian form browser; tidak ada record yang dikirim. |
| SD-UC05-07 — Data Member Duplikat | **TERHALANG** | Memerlukan sesi admin serta identitas duplikat yang memang merupakan data uji. Tidak menggunakan kontak pribadi existing. |
| SD-UC05-08 — Member Tidak Ditemukan | **TERHALANG** | Memerlukan sesi admin; pencarian admin belum dijalankan. |
| SD-UC06-01 — Administrator Mengelola Jadwal Penyewaan Lapangan | **TERHALANG** | Memerlukan sesi admin dan slot uji yang bisa diubah tanpa mengganggu pemilik/pesanan lain. Tidak ada PUT jadwal yang dikirim. |
| SD-UC06-02 — Administrator Membatalkan Perubahan Jadwal | **TERHALANG** | Memerlukan sesi admin untuk membuktikan draft dibatalkan melalui UI. Tidak ada write yang dikirim. |
| SD-UC06-03 — Administrator Melihat Detail Pemesanan Pengunjung | **TERHALANG** | Memerlukan sesi admin dan booking test sendiri; tidak membuka detail booking pengunjung yang sudah ada karena berisi data pribadi. |
| SD-UC06-04 — Administrator Membatalkan Pemesanan Pengunjung | **TERHALANG** | Tidak ada booking uji dan tidak melakukan cancellation terhadap booking existing. |
| SD-UC06-05 — Data Jadwal Belum Lengkap | **TERHALANG** | Memerlukan sesi admin untuk form runtime; tidak ada PUT jadwal. |
| SD-UC06-06 — Slot Bentrok dengan Pemesanan | **TERHALANG** | Memerlukan sesi admin dan konflik test terkontrol. Tidak mencoba mengubah slot yang dipakai booking/hold lama. |
| SD-UC07-01 — Mencatat dan Memperbarui Status Pembayaran Member | **TERHALANG** | Memerlukan sesi admin dan tagihan member uji; tidak mengubah status pembayaran existing. |
| SD-UC07-02 — Membatalkan Pembaruan Status Pembayaran | **TERHALANG** | Memerlukan sesi admin untuk mengubah draft dan memastikan cancel tidak mengirim PUT. |
| SD-UC08-01 — Melihat Notifikasi Pengingat Pembayaran Member | **TERHALANG** | Memerlukan sesi admin. Endpoint GET notifikasi melakukan sinkronisasi yang dapat INSERT reminder bagi tagihan lama, sehingga tidak dipanggil. |
| SD-UC08-02 — Tidak Ada Member yang Perlu Diingatkan | **TERHALANG** | Memerlukan data test terisolasi dengan seluruh tagihan paid; tidak mengubah tagihan lama untuk membuat kondisi kosong. |
| SD-UC08-03 — Notifikasi Hilang Setelah Status Pembayaran Member Menjadi Sudah Membayar | **TERHALANG** | Memerlukan payment/reminder uji dan sesi admin; tidak menandai pembayaran member lama sebagai lunas. |

## Bukti endpoint dan data

1. `GET http://localhost:3001/api/public/bootstrap` memberi HTTP 200. Metadata aman yang dicatat: `source=postgresql`, ada profil, 3 lapangan, 3 layanan, dan 3 fasilitas.
2. Browser Chrome headless merender `/`, `/profil`, dan `/fasilitas` dengan judul dokumen “Belalang Tennis Academy — Pekanbaru”; masing-masing halaman yang diuji ter-mount dalam React. H1: Beranda “Lapangan tenis indoor di Pekanbaru”, Profil “Profil Lapangan”, Fasilitas “Fasilitas Lapangan”. Screenshot tidak disimpan; bukti yang tersedia adalah output DOM headless dan response API.
3. `POST /api/public/pembayaran` dengan body `{}` memberi HTTP 400 dan pesan validasi di atas. Ini cabang backend invalid-input; browser UI belum dicoba.
4. Hitungan READ ONLY sesudah request invalid sama dengan baseline: 31 member, 84 jadwal, 7 booking, 46 pembayaran lapangan, 91 pembayaran member, dan 2 notifikasi. Tidak ada record baru dari request invalid.
5. `GET /api/admin/session` tanpa cookie memberi HTTP 401. Ini hanya membuktikan sesi pengujian tidak tersedia, bukan bahwa akun admin tidak ada.
6. Pemeriksaan pertama dari sandbox menerima penolakan akses socket lokal. Setelah izin akses lokal untuk GET read-only diberikan, GET frontend berstatus 200, GET `/api/public/bootstrap` berstatus 200, dan Chrome merender halaman serta CTA. Klik mouse pada CTA membuka tab WhatsApp yang diarahkan ke `api.whatsapp.com`; tidak ada pesan dikirim. Tidak ada request pemesanan atau pembayaran yang dibuat pada tahap ini. Source dibaca untuk memahami batas aman: `src/pages/public/BerandaPage.tsx` menautkan CTA melalui `ambilTautan` dan `hubungiAdministrator`; `src/services/publicApi.ts` menentukan URL/fallback dan membuka tab baru. `server/src/routes/public.ts` memanggil sinkronisasi pembayaran kedaluwarsa pada GET jadwal (sekitar baris 557), sehingga endpoint itu dihindari.

## Kendala dan langkah lanjutan yang diperlukan

- Tidak tersedia sesi administrator pada browser pengujian. Login harus dilakukan sendiri oleh pengguna di browser lokal melalui `http://127.0.0.1:5173/admin/login`; jangan kirim password, cookie, token, atau tangkapan layar yang memuatnya. Login pada browser biasa tidak membuat sesi tersedia di browser headless terpisah.
- UC-03 sudah diuji runtime sampai navigasi WhatsApp. Pemeriksaan memverifikasi host tautan aktual dan host konfigurasi; nomor/path tidak ditampilkan. Pesan tidak dikirim.
- UC-04-06 manual: jangan membuka `/jadwal` atau `/data-pemesan` pada database development saat endpoint GET jadwal masih dapat menyinkronkan pembayaran pending kedaluwarsa. UI validation baru aman diuji setelah tersedia lingkungan/database uji terisolasi atau setelah pemilik sistem memastikan efek endpoint tidak dapat menyentuh transaksi lama. Dalam lingkungan aman, buka form dengan slot uji, biarkan satu/lebih field wajib kosong, tekan Lanjutkan, catat pesan validasi dan Network log; pastikan tidak ada POST pembayaran/booking dan bandingkan hitungan database read-only sebelum/sesudah.
- UC-05 manual (setelah admin login): gunakan nama marker unik seperti `RUNTIME-UC05-<tanggal>` dan kontak uji yang bukan milik orang lain. UC05-01 isi lalu simpan hanya dengan slot yang telah disediakan khusus uji; periksa POST `/api/admin/members`, respons, daftar member, dan relasi turunannya. UC05-02 isi form lalu pilih Batal dan pastikan tidak ada POST. UC05-03/05 nonaktifkan lalu aktifkan kembali hanya member marker tersebut. UC05-04 cari marker itu; UC05-08 cari marker yang sengaja tidak ada. UC05-06 submit form kosong dan pastikan pesan wajib tampil tanpa POST. UC05-07 gunakan duplikasi marker/kontak uji yang sama, pastikan konflik ditampilkan dan tidak ada record kedua. Catat status/respons tanpa menampilkan kontak.
- UC-06 manual (setelah admin login): gunakan hanya slot dan booking yang dibuat khusus untuk uji. UC06-01 simpan perubahan pada slot uji dan verifikasi respons/daftar; UC06-02 ubah draft lalu Batal dan pastikan tidak ada PUT; UC06-03 lihat detail booking uji milik sesi ini; UC06-04 batalkan hanya booking uji; UC06-05 kirim form jadwal wajib yang belum lengkap dan pastikan tidak ada perubahan; UC06-06 lakukan percobaan konflik terhadap slot uji yang sedang ditahan/dipesan, verifikasi HTTP 409 dan bahwa data pemilik/booking tidak berubah. Jangan memakai jadwal atau booking pengguna lain.
- UC-07 manual (setelah admin login): siapkan tagihan member uji yang teridentifikasi. UC07-01 perbarui statusnya lalu verifikasi request/response dan daftar; UC07-02 ubah nilai draft lalu Batal, pastikan tidak ada request PUT dan nilai tersimpan tetap. Jangan mengubah pembayaran member lama.
- UC-08 manual (setelah admin login): karena pemuatan halaman/GET notifikasi dapat membuat reminder yang belum ada, jangan membuka halaman notifikasi pada database development sebelum baseline notifikasi dan tagihan unpaid diperiksa serta dampak pada seluruh tagihan lama disetujui. Gunakan dataset terisolasi. UC08-01 verifikasi reminder untuk tagihan uji; UC08-02 pastikan kondisi dataset uji seluruhnya lunas dan daftar kosong; UC08-03 lunaskan tagihan uji lalu pastikan hanya notifikasi yang terkait ID pembayaran tersebut hilang dan notifikasi uji lain tetap. Jangan mengubah tagihan lama.
- Setelah tiap mutasi uji, simpan bukti request/status dan hitungan sebelum/sesudah. Bersihkan hanya data bertanda uji yang sudah dipastikan relasinya, dalam prosedur terkontrol; jangan menghapus berdasarkan nama saja. Kirim hasil aktual tanpa password, cookie, nomor kontak asli, token, atau bukti pembayaran pribadi. Status diagram baru dapat berubah setelah bukti runtime lengkap tersedia.
- Untuk alur UC-04 yang menulis data, perlu slot kosong yang telah dipastikan aman, transaksi sandbox test, dan kesepakatan pembersihan hanya atas order yang dibuat dalam sesi uji. Untuk UC-08, perlu memastikan target reminder adalah data uji karena GET halaman dapat membuat reminder yang hilang.
- Tidak ada kegagalan runtime yang terbukti. Kasus-kasus berstatus BELUM DIUJI/TERHALANG bukan lulus maupun gagal.

## Kesimpulan

Runtime membuktikan UC-01 dan UC-02 pada browser serta bootstrap PostgreSQL, dan UC-03 sampai navigasi WhatsApp tanpa mengirim pesan. Cabang HTTP 400 backend untuk payload pemesan kosong juga sudah dibuktikan, tetapi validasi UC-04-06 melalui form UI belum diuji karena halaman pemesanan memerlukan pemilihan jadwal dan endpoint jadwal dapat menyinkronkan pembayaran pending lama. Seluruh UC-05 sampai UC-08 masih terhalang oleh sesi admin atau kebutuhan data uji aman. Maka aplikasi **belum dapat dinyatakan lulus pengujian runtime 29 Sequence Diagram**.
