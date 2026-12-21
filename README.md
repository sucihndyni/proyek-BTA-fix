# Belalang Tennis Academy (BTA) — Web Application

Implementasi web **Belalang Tennis Academy** berdasarkan desain UI/UX Figma dan struktur database PostgreSQL (14 tabel pada `Struktur_Tabel_Database_Tim_1_(Revisi2).pdf`).

## Struktur Folder

- `database/schema.sql` — Skema PostgreSQL lengkap (14 tabel + constraint + trigger).
- `database/seed.sql` — Data awal profil, kontak WhatsApp, layanan, fasilitas, lapangan, sesi, member, dan jadwal mingguan.
- `server/` — Backend API Express + TypeScript + `pg` (PostgreSQL).
- `src/` — Frontend React + TypeScript + Vite + Tailwind CSS.
- `public/assets/` — Aset statis (foto lapangan, fasilitas, ikon, logo BTA) yang diunduh lokal.

## Menjalankan Proyek

### 1. Setup Database PostgreSQL
Buat database `belalang_tennis_academy`, lalu jalankan:
```bash
psql -U postgres -d belalang_tennis_academy -f database/schema.sql
psql -U postgres -d belalang_tennis_academy -f database/seed.sql
psql --single-transaction -U postgres -d belalang_tennis_academy -f database/member_dues_2026.sql
```
Script menghapus data dummy Agustus-September sebelumnya, melunaskan histori dummy Oktober-November, dan menandai contoh tagihan seed November yang disesuaikan sebagai demo (bukan transaksi gateway). Script lalu melengkapi periode Oktober-Desember tanpa duplikasi. Desember berisi 3 belum bayar, 2 terlambat, dan 25 lunas.

### Perhitungan Iuran Member

Satu slot rutin mingguan dihitung sebagai empat sesi standar per bulan agar nominal iuran member tetap sama setiap bulan. Rumusnya `slot mingguan × 4 × Rp250.000`; tarif normal pembandingnya Rp300.000 per sesi. Catatan `DATA DUMMY` menandai data simulasi yang tidak memiliki metode atau bukti pembayaran gateway.

### 2. Jalankan Backend API (`server/`)
```bash
cd server
cp .env.example .env
npm install
npm run dev
```

### 3. Jalankan Frontend React
```bash
npm install
npm run dev
```
