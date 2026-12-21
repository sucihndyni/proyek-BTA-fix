# Status Revisi Enam Sequence Diagram

**Tanggal:** 20 Desember 2026  
**Status:** revisi diagram belum dilakukan karena sumber yang tersedia hanya PDF final tanpa berkas diagram editable.

## Hasil pemeriksaan berkas

Rencana yang disetujui: `docs/rencana-penyesuaian-6-sequence-diagram.md`.

Folder `D:\Suci\RPLBO KEL 1\Laporan-Fix` berisi:

- `Sequence_Diagram_Tim_1_Final.pdf`
- `Skenario_Use_Case_Tim_1_Final.pdf`
- `Laporan_Class_Diagram_Tim_1_Final.jpeg`

Tidak ditemukan file sumber diagram yang dapat diedit (misalnya `.drawio`, `.puml`, `.vsdx`, `.xmi`, atau file presentasi sumber). PDF sequence adalah hasil ekspor dan mengedit lalu mengekspor ulang PDF berisiko mengubah font, posisi, ukuran, panah, dan tata letak yang harus dipertahankan. Karena pengguna secara khusus meminta agar diagram tidak dibuat ulang jika formatnya berisiko merusak desain, file PDF tidak disentuh.

PDF Skenario Use Case ada pada folder yang sama, tetapi nomor langkah skenario untuk enam usulan belum dapat diverifikasi dari teks yang tersedia pada sesi ini. Tidak ada nomor langkah yang ditebak dan tidak ada urutan proses yang diubah.

## Enam diagram yang menunggu sumber editable

| Diagram | Usulan yang disiapkan, belum diterapkan |
|---|---|
| SD-UC04-01 | Pisahkan panggilan polling `perbaruiStatusPembayaran()` dari pemeriksaan dan update status di backend; jadikan update inline sebagai catatan proses Sistem. |
| SD-UC04-03 | Bedakan permintaan pembatalan `batalkanPemesanan()` dari polling status; jangan tampilkan `lepasSesi()` sebagai update jadwal terpisah. |
| SD-UC04-07 / 4.E3 | Pertahankan urutan timeout yang ada sampai langkah skenario diverifikasi; tampilkan polling/status dan hasil expired, serta jelaskan bahwa hold berakhir karena status payment bukan lagi pending. |
| SD-UC04-04 | Gambarkan `unduhBuktiPemesanan()` dan download lokal browser; hilangkan kesan file dikirim dari sistem ke actor. |
| SD-UC04-05 | Gambarkan pemilihan sel, state pada halaman, lalu render modal; helper teks tidak dipanggil. |
| SD-UC06-06 | Gambarkan request `simpanSlot()`, return error konflik 409 dengan garis putus-putus, lalu state dan render alert pada halaman. |

Nama method di atas berasal dari fungsi yang telah ditemukan dalam source. Tidak ada method baru yang dirancang. Rincian usulan dan batasan UML ada pada `docs/rencana-penyesuaian-6-sequence-diagram.md`.

## Pemeriksaan dan hasil

- Tidak ada lifeline atau pesan diagram yang diubah, sehingga tidak ada klaim bahwa enam diagram sudah lolos pemeriksaan aturan UML.
- Tidak ada lifeline Database, panah class ke actor, method fiktif, perubahan return, atau perubahan desain visual yang dibuat.
- Sepuluh diagram lain tidak disentuh.
- Source code, Skenario Use Case, database, UI, dan konfigurasi tidak diubah.
- Tidak ada commit atau push.

## Yang diperlukan untuk melanjutkan

Sediakan berkas sumber editable yang menjadi dasar PDF final, atau akses ke salinan berkas tersebut di workspace. Setelah itu, verifikasi nomor langkah enam skenario dari PDF final, terapkan hanya perubahan yang disetujui pada enam diagram, lalu ekspor PDF final dengan layout tetap. Sampai sumber editable dan langkah skenario dapat diperiksa, tidak ada PDF final hasil revisi.

## Daftar file

File yang dibuat pada tahap ini:

- `docs/hasil-revisi-6-sequence-diagram.md` — laporan status dan kendala.

File diagram yang diubah: **tidak ada**. Lokasi PDF final hasil revisi: **belum ada**, karena revisi tidak diterapkan.
