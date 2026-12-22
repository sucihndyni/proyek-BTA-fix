import { Router, type Request, type Response } from 'express';
import type { PoolClient } from 'pg';
import { pool } from '../db.js';
import {
  cancelMidtransTransaction,
  getMidtransTransactionStatus,
  isMidtransConfigured,
  mapMidtransTransactionStatus,
} from '../services/midtrans.js';
import { JadwalLapangan } from '../model/JadwalLapangan.js';
import { Pembayaran } from '../model/Pembayaran.js';
import { Sistem } from '../model/Sistem.js';
import { Pesanan, type LockedPaymentRow } from '../model/Pesanan.js';

export const periksaKetersediaanSesi = JadwalLapangan.periksaKetersediaanSesi;
export const tahanSesi = JadwalLapangan.tahanSesi;
export const lepasSesi = JadwalLapangan.lepasSesi;
export const periksaBatasWaktuPembayaran = Pembayaran.periksaBatasWaktuPembayaran;
export const perbaruiStatusPembayaran = Pembayaran.perbaruiStatusPembayaran;
export const simpanPesanan = Pesanan.simpanPesanan;

export const publicRouter = Router();

const DAYS_ORDER = [
  'senin',
  'selasa',
  'rabu',
  'kamis',
  'jumat',
  'sabtu',
  'minggu',
] as const;

export function isValidDateStr(dateStr: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return false;
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  );
}

export function getHariFromDateStr(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  const jsDay = dt.getUTCDay(); // 0=Sun..6=Sat
  const map = ['minggu', 'senin', 'selasa', 'rabu', 'kamis', 'jumat', 'sabtu'];
  return map[jsDay];
}

function addDays(dateStr: string, days: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  return dt.toISOString().slice(0, 10);
}

function getCurrentMondayIso(): string {
  const now = new Date();
  const today = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
  const day = today.getUTCDay();
  today.setUTCDate(today.getUTCDate() - (day === 0 ? 6 : day - 1));
  return today.toISOString().slice(0, 10);
}

function isValidIndonesianWhatsapp(value: string): boolean {
  const cleaned = value.replace(/[\s-]/g, '');
  return /^(\+62|62|0)8[0-9]{7,12}$/.test(cleaned);
}

export function validasiDataPemesan(
  namaPemesan: unknown,
  noWhatsapp: unknown,
): boolean {
  return (
    typeof namaPemesan === 'string' &&
    namaPemesan.trim().length >= 2 &&
    typeof noWhatsapp === 'string' &&
    isValidIndonesianWhatsapp(noWhatsapp)
  );
}


// SD-UC04-01 pesan 25 & SD-UC04-05 pesan 20-21: menahan sesi 10 menit; ditolak bila
// sesi sudah terisi atau sedang ditahan untuk pembayaran pengunjung lain.

export function kirimKonfirmasiPembayaran<T>(gatewayPayload: T): T {
  return gatewayPayload;
}



export function ubahStatusSesi<T>(jadwal: T): T {
  return jadwal;
}



export function pilihOke<T>(nilai: T): T {
  return nilai;
}



export async function finalizePaidTransaction(
  client: PoolClient,
  pay: LockedPaymentRow,
  gatewayPayload: unknown,
  referensiGateway?: string | null,
) {
  if (pay.status !== 'paid') {
    const conflictActive = await client.query(
      `SELECT id_pemesanan
       FROM pesanan
       WHERE id_jadwal = $1 AND tanggal_main = $2 AND status_pesanan = 'aktif' AND id_pembayaran <> $3
       LIMIT 1`,
      [pay.id_jadwal, pay.tanggal_main_str, pay.id_pembayaran],
    );
    if (conflictActive.rows.length > 0) {
      throw new Error('Slot sudah terisi oleh pesanan aktif lain.');
    }

    const updatedPayment = await Pembayaran.perbaruiStatusPembayaran(
      client,
      pay.id_pembayaran,
      pay.status,
      'paid',
      {
        referensiGateway: referensiGateway || pay.referensi_gateway || null,
        responsGateway: gatewayPayload ?? null,
      },
    );
    if (!updatedPayment) {
      throw new Error('Status pembayaran berubah sebelum transaksi dapat difinalisasi.');
    }
  }

  const pesanan = await Pesanan.simpanPesanan(client, pay);

  return {
    ...pesanan,
    status_pembayaran: 'Lunas',
    nominal: Number(pay.nominal),
    nama_lapangan: pay.nama_lapangan,
    nama_sesi: pay.nama_sesi,
    durasi_jam: Number(pay.durasi_jam),
  };
}

/**
 * Validasi transaksi pending yang melewati kedaluwarsa_pada terhadap Midtrans sebelum melepas slot,
 * sehingga transaksi yang sudah settlement tidak pernah berubah menjadi expired.
 */
export async function syncExpiredPendingPaymentsWithGateway(): Promise<void> {
  const overdueRes = await pool.query<{ id_pembayaran: number; order_id: string }>(
    `SELECT id_pembayaran, order_id
     FROM pembayaran
     WHERE status = 'pending' AND kedaluwarsa_pada < CURRENT_TIMESTAMP`,
  );

  for (const row of overdueRes.rows) {
    let outcome: ReturnType<typeof mapMidtransTransactionStatus> = 'expired';
    let gatewayStatus: Awaited<ReturnType<typeof getMidtransTransactionStatus>> = null;

    if (isMidtransConfigured()) {
      try {
        gatewayStatus = await getMidtransTransactionStatus(row.order_id);
        if (gatewayStatus) {
          outcome = mapMidtransTransactionStatus(
            gatewayStatus.transaction_status,
            gatewayStatus.fraud_status,
          );
          if (outcome === 'pending') {
            // Jika di Midtrans masih pending padahal kedaluwarsa_pada lokal sudah habis, lepas slot menjadi expired
            outcome = 'expired';
          }
        }
      } catch (err) {
        console.warn(`Gagal memvalidasi status Midtrans untuk ${row.order_id}:`, err);
        continue;
      }
    }

    const client = await pool.connect();
    let txStarted = false;
    try {
      await client.query('BEGIN');
      txStarted = true;

      const payRes = await client.query<LockedPaymentRow>(
        `SELECT p.*, TO_CHAR(p.tanggal_main, 'YYYY-MM-DD') AS tanggal_main_str,
                l.nama_lapangan, s.nama_sesi, s.durasi_jam
         FROM pembayaran p
         JOIN jadwal_lapangan j ON j.id_jadwal = p.id_jadwal
         JOIN lapangan l ON l.id_lapangan = j.id_lapangan
         JOIN sesi s ON s.id_sesi = j.id_sesi
         WHERE p.id_pembayaran = $1
         FOR UPDATE OF p`,
        [row.id_pembayaran],
      );
      const locked = payRes.rows[0];
      if (!locked || locked.status !== 'pending') {
        await client.query('COMMIT');
        continue;
      }

      if (outcome === 'paid') {
        await finalizePaidTransaction(
          client,
          locked,
          gatewayStatus,
          gatewayStatus?.transaction_id ?? null,
        );
      } else {
        const nextStatus =
          outcome === 'dibatalkan' || outcome === 'failed' ? outcome : 'expired';
        const updated = await Pembayaran.perbaruiStatusPembayaran(
          client,
          row.id_pembayaran,
          'pending',
          nextStatus,
          { responsGateway: gatewayStatus },
        );
        if (updated && !(await JadwalLapangan.lepasSesi(client, row.id_pembayaran))) {
          throw new Error('Hold pembayaran belum berhasil dilepas.');
        }
      }
      await client.query('COMMIT');
    } catch (err) {
      if (txStarted) {
        await client.query('ROLLBACK').catch(() => {});
      }
      console.error(`Gagal sinkronisasi pembayaran ${row.order_id}:`, err);
    } finally {
      client.release();
    }
  }
}

// GET /api/public/bootstrap — profil, kontak_whatsapp, layanan, fasilitas, jumlah_lapangan
publicRouter.get('/bootstrap', async (_req, res) => {
  try {
    const [profilRes, kontakRes, layananRes, fasilitasRes, lapanganCountRes, pengaturanRes] =
      await Promise.all([
        pool.query('SELECT * FROM profil_lapangan WHERE id_profil = 1'),
        pool.query('SELECT * FROM kontak_whatsapp WHERE id_kontak = 1'),
        pool.query('SELECT * FROM layanan WHERE tampil = 1 ORDER BY urutan ASC, id_layanan ASC'),
        pool.query('SELECT * FROM fasilitas_lapangan WHERE tampil = 1 ORDER BY urutan ASC, id_fasilitas ASC'),
        pool.query('SELECT COUNT(*)::int AS total FROM lapangan WHERE aktif = 1'),
        pool.query('SELECT kunci, nilai FROM pengaturan'),
      ]);

    const pengaturan: Record<string, string> = {};
    for (const row of pengaturanRes.rows) {
      pengaturan[row.kunci] = row.nilai;
    }

    res.json({
      source: 'postgresql',
      profil: profilRes.rows[0] || null,
      kontak: kontakRes.rows[0] || null,
      layanan: layananRes.rows,
      fasilitas: fasilitasRes.rows,
      jumlah_lapangan: lapanganCountRes.rows[0]?.total ?? 3,
      pengaturan,
    });
  } catch (error) {
    console.error('Error /api/public/bootstrap:', error);
    res.status(503).json({
      error: 'Database PostgreSQL belum terhubung.',
      detail: error instanceof Error ? error.message : String(error),
    });
  }
});

// GET /api/public/jadwal?weekStart=YYYY-MM-DD
publicRouter.get('/jadwal', async (req, res) => {
  const weekStart =
    typeof req.query.weekStart === 'string' && isValidDateStr(req.query.weekStart)
      ? req.query.weekStart
      : getCurrentMondayIso();

  const weekEnd = addDays(weekStart, 6);

  try {
    await syncExpiredPendingPaymentsWithGateway();

    const [lapanganRes, sesiRes, jadwalRes, pembayaranPendingRes, pesananAktifRes, pengaturanRes] =
      await Promise.all([
        pool.query('SELECT * FROM lapangan WHERE aktif = 1 ORDER BY id_lapangan ASC'),
        pool.query('SELECT * FROM sesi ORDER BY jam_mulai ASC'),
        pool.query(
          `SELECT j.id_jadwal, j.id_lapangan, j.id_sesi, j.hari, j.id_member, j.status, j.catatan,
                  m.nama_member
           FROM jadwal_lapangan j
           LEFT JOIN member m ON m.id_member = j.id_member AND m.status = 'aktif'`,
        ),
        pool.query(
          `SELECT id_pembayaran, id_jadwal, TO_CHAR(tanggal_main, 'YYYY-MM-DD') AS tanggal_main,
                  nama_pemesan, order_id, kedaluwarsa_pada
           FROM pembayaran
           WHERE status = 'pending' AND tanggal_main BETWEEN $1 AND $2`,
          [weekStart, weekEnd],
        ),
        pool.query(
          `SELECT id_pemesanan, kode_pemesanan, id_jadwal, TO_CHAR(tanggal_main, 'YYYY-MM-DD') AS tanggal_main,
                  nama_pemesan
           FROM pesanan
           WHERE status_pesanan = 'aktif' AND tanggal_main BETWEEN $1 AND $2`,
          [weekStart, weekEnd],
        ),
        pool.query("SELECT nilai FROM pengaturan WHERE kunci = 'tarif_visit_per_jam'"),
      ]);

    const tarifPerJam = Number(pengaturanRes.rows[0]?.nilai ?? 60000);

    const pendingMap = new Map<string, (typeof pembayaranPendingRes.rows)[number]>();
    for (const p of pembayaranPendingRes.rows) {
      pendingMap.set(`${p.id_jadwal}:${p.tanggal_main}`, p);
    }

    const bookedMap = new Map<string, (typeof pesananAktifRes.rows)[number]>();
    for (const b of pesananAktifRes.rows) {
      bookedMap.set(`${b.id_jadwal}:${b.tanggal_main}`, b);
    }

    const datesByHari: Record<string, string> = {};
    DAYS_ORDER.forEach((hari, idx) => {
      datesByHari[hari] = addDays(weekStart, idx);
    });

    const slots = jadwalRes.rows.map((row) => {
      const tanggalMain = datesByHari[row.hari];
      const key = `${row.id_jadwal}:${tanggalMain}`;
      const activeBooking = bookedMap.get(key);
      const pendingPayment = pendingMap.get(key);

      let displayStatus: 'tersedia' | 'terisi_member' | 'terisi_visit' | 'menunggu_pembayaran' =
        'tersedia';
      let labelNama = 'SLOT';
      let labelKeterangan = 'Tersedia';

      if (row.status === 'terisi_member' && row.nama_member) {
        displayStatus = 'terisi_member';
        labelNama = row.nama_member;
        labelKeterangan = 'Member';
      } else if (activeBooking) {
        displayStatus = 'terisi_visit';
        labelNama = String(activeBooking.nama_pemesan || 'VISIT').trim().toUpperCase();
        labelKeterangan = 'Visit';
      } else if (pendingPayment) {
        displayStatus = 'menunggu_pembayaran';
        labelNama = 'MENUNGGU';
        labelKeterangan = 'Pembayaran';
      }

      return {
        id_jadwal: row.id_jadwal,
        id_lapangan: row.id_lapangan,
        id_sesi: row.id_sesi,
        hari: row.hari,
        tanggal_main: tanggalMain,
        display_status: displayStatus,
        label_nama: labelNama,
        label_keterangan: labelKeterangan,
      };
    });

    res.json({
      source: 'postgresql',
      weekStart,
      weekEnd,
      tarif_per_jam: tarifPerJam,
      lapangan: lapanganRes.rows,
      sesi: sesiRes.rows,
      datesByHari,
      slots,
    });
  } catch (error) {
    console.error('Error /api/public/jadwal:', error);
    res.status(503).json({
      error: 'Gagal memuat jadwal lapangan dari PostgreSQL.',
    });
  }
});

// POST /api/public/pembayaran — tahan slot 10 menit & buat transaksi QRIS Midtrans Sandbox
publicRouter.post('/pembayaran', (req, res) =>
  Sistem.kirimDataPemesan(req, res, { isValidDateStr, getHariFromDateStr, validasiDataPemesan, syncExpiredPendingPaymentsWithGateway }),
);

// POST /api/public/midtrans/webhook — Payment Notification URL dari Midtrans Sandbox
// SD-UC04-01 pesan 30: terimaKonfirmasiPembayaran()
export function terimaKonfirmasiPembayaran(req: Request, res: Response): Promise<void> {
  return Sistem.terimaKonfirmasiPembayaran(req, res, { finalizePaidTransaction });
}

publicRouter.post('/midtrans/webhook', terimaKonfirmasiPembayaran);

// GET /api/public/pembayaran/:orderId/status — polling otomatis status transaksi oleh halaman pelanggan
publicRouter.get('/pembayaran/:orderId/status', async (req, res) => {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  const { orderId } = req.params;

  try {
    // 1. Baca status awal TANPA lock agar tidak memblokir webhook atau polling lain
    const initialRes = await pool.query<LockedPaymentRow>(
      `SELECT p.*, TO_CHAR(p.tanggal_main, 'YYYY-MM-DD') AS tanggal_main_str,
              l.nama_lapangan, s.nama_sesi, s.durasi_jam
       FROM pembayaran p
       JOIN jadwal_lapangan j ON j.id_jadwal = p.id_jadwal
       JOIN lapangan l ON l.id_lapangan = j.id_lapangan
       JOIN sesi s ON s.id_sesi = j.id_sesi
       WHERE p.order_id = $1`,
      [orderId],
    );

    const initialPay = initialRes.rows[0];
    if (!initialPay) {
      res.status(404).json({ error: 'Transaksi pembayaran tidak ditemukan.' });
      return;
    }

    if (initialPay.status !== 'pending' && initialPay.status !== 'paid') {
      res.json({ status: initialPay.status, remaining_seconds: 0 });
      return;
    }

    // 2. Cek status ke Midtrans di luar transaksi database
    let gatewayStatus: Awaited<ReturnType<typeof getMidtransTransactionStatus>> = null;
    let outcome: ReturnType<typeof mapMidtransTransactionStatus> = 'pending';
    let gatewayCheckFailed = false;

    if (initialPay.status === 'pending' && isMidtransConfigured()) {
      try {
        gatewayStatus = await getMidtransTransactionStatus(orderId);
        if (gatewayStatus) {
          outcome = mapMidtransTransactionStatus(
            gatewayStatus.transaction_status,
            gatewayStatus.fraud_status,
          );
        }
      } catch (err) {
        gatewayCheckFailed = true;
        console.warn(`Polling gagal cek status Midtrans ${orderId}:`, err);
      }
    }

    const remainingSeconds = Pembayaran.periksaBatasWaktuPembayaran(initialPay.kedaluwarsa_pada);
    const dbExpired = remainingSeconds === 0;
    // Jangan tandai expired jika pengecekan ke Midtrans gagal (error jaringan/API sementara)
    const resolvedExpired =
      outcome === 'expired' || (outcome === 'pending' && dbExpired && !gatewayCheckFailed);

    if (
      initialPay.status === 'pending' &&
      outcome !== 'paid' &&
      !resolvedExpired &&
      outcome !== 'dibatalkan' &&
      outcome !== 'failed'
    ) {
      res.json({
        status: 'pending',
        kedaluwarsa_pada: initialPay.kedaluwarsa_pada,
        remaining_seconds: remainingSeconds,
      });
      return;
    }

    // 3. Buka transaksi & lock baris hanya saat perlu update atau finalisasi paid
    const client = await pool.connect();
    let txStarted = false;
    try {
      await client.query('BEGIN');
      txStarted = true;

      const payRes = await client.query<LockedPaymentRow>(
        `SELECT p.*, TO_CHAR(p.tanggal_main, 'YYYY-MM-DD') AS tanggal_main_str,
                l.nama_lapangan, s.nama_sesi, s.durasi_jam
         FROM pembayaran p
         JOIN jadwal_lapangan j ON j.id_jadwal = p.id_jadwal
         JOIN lapangan l ON l.id_lapangan = j.id_lapangan
         JOIN sesi s ON s.id_sesi = j.id_sesi
         WHERE p.order_id = $1
         FOR UPDATE OF p`,
        [orderId],
      );

      const pay = payRes.rows[0];
      if (!pay) {
        await client.query('ROLLBACK');
        res.status(404).json({ error: 'Transaksi pembayaran tidak ditemukan.' });
        return;
      }

      if (pay.status === 'paid' || outcome === 'paid') {
        const booking = await finalizePaidTransaction(
          client,
          pay,
          outcome === 'paid' ? gatewayStatus : null,
          outcome === 'paid' ? (gatewayStatus?.transaction_id ?? null) : pay.referensi_gateway,
        );
        await client.query('COMMIT');
        res.json({ status: 'paid', pemesanan: booking });
        return;
      }

      if (pay.status !== 'pending') {
        await client.query('COMMIT');
        res.json({ status: pay.status, remaining_seconds: 0 });
        return;
      }

      const nextStatus =
        outcome === 'dibatalkan' || outcome === 'failed' ? outcome : 'expired';
      const updated = await Pembayaran.perbaruiStatusPembayaran(
        client,
        pay.id_pembayaran,
        'pending',
        nextStatus,
        { responsGateway: gatewayStatus },
      );
      if (updated && !(await JadwalLapangan.lepasSesi(client, pay.id_pembayaran))) {
        throw new Error('Hold pembayaran belum berhasil dilepas.');
      }
      await client.query('COMMIT');
      res.json({ status: nextStatus, remaining_seconds: 0 });
    } catch (txError) {
      if (txStarted) {
        await client.query('ROLLBACK').catch(() => {});
      }
      throw txError;
    } finally {
      client.release();
    }
  } catch (error) {
    console.error('Error GET /api/public/pembayaran/:orderId/status:', error);
    res.status(503).json({ error: 'Gagal memeriksa status pembayaran.' });
  }
});

// POST /api/public/pembayaran/:orderId/batalkan
publicRouter.post('/pembayaran/:orderId/batalkan', async (req, res) => {
  const { orderId } = req.params;
  try {
    const existingRes = await pool.query<{ id_pembayaran: number; status: string }>(
      'SELECT id_pembayaran, status FROM pembayaran WHERE order_id = $1',
      [orderId],
    );
    const existingPayment = existingRes.rows[0];
    const currentStatus = existingPayment?.status;
    if (!currentStatus) {
      res.status(404).json({ error: 'Pembayaran pending tidak ditemukan.' });
      return;
    }
    if (currentStatus === 'paid') {
      res.status(409).json({
        error: 'Pembayaran sudah berhasil terkonfirmasi dan tidak dapat dibatalkan.',
      });
      return;
    }
    if (currentStatus !== 'pending') {
      res.status(404).json({ error: 'Pembayaran pending tidak ditemukan.' });
      return;
    }

    // Pastikan transaksi belum terbayar di Midtrans sebelum membatalkan
    if (isMidtransConfigured()) {
      const gatewayStatus = await getMidtransTransactionStatus(orderId);
      if (
        gatewayStatus &&
        mapMidtransTransactionStatus(
          gatewayStatus.transaction_status,
          gatewayStatus.fraud_status,
        ) === 'paid'
      ) {
        const client = await pool.connect();
        let txStarted = false;
        try {
          await client.query('BEGIN');
          txStarted = true;

          const payRes = await client.query<LockedPaymentRow>(
            `SELECT p.*, TO_CHAR(p.tanggal_main, 'YYYY-MM-DD') AS tanggal_main_str,
                    l.nama_lapangan, s.nama_sesi, s.durasi_jam
             FROM pembayaran p
             JOIN jadwal_lapangan j ON j.id_jadwal = p.id_jadwal
             JOIN lapangan l ON l.id_lapangan = j.id_lapangan
             JOIN sesi s ON s.id_sesi = j.id_sesi
             WHERE p.order_id = $1
             FOR UPDATE OF p`,
            [orderId],
          );
          const pay = payRes.rows[0];
          if (pay) {
            const booking = await finalizePaidTransaction(
              client,
              pay,
              gatewayStatus,
              gatewayStatus.transaction_id ?? null,
            );
            await client.query('COMMIT');
            res.status(409).json({
              error: 'Pembayaran sudah berhasil terkonfirmasi di Midtrans dan tidak dapat dibatalkan.',
              status: 'paid',
              pemesanan: booking,
            });
            return;
          }
          await client.query('ROLLBACK');
        } catch (txError) {
          if (txStarted) {
            await client.query('ROLLBACK').catch(() => {});
          }
          throw txError;
        } finally {
          client.release();
        }
      }
    }

    await cancelMidtransTransaction(orderId);

    const result = await Pembayaran.perbaruiStatusPembayaran(
      pool,
      existingPayment.id_pembayaran,
      'pending',
      'dibatalkan',
    );

    if (!result) {
      const existing = await pool.query('SELECT status FROM pembayaran WHERE order_id = $1', [
        orderId,
      ]);
      if (existing.rows[0]?.status === 'paid') {
        res.status(409).json({
          error: 'Pembayaran sudah berhasil terkonfirmasi dan tidak dapat dibatalkan.',
        });
        return;
      }
      res.status(404).json({ error: 'Pembayaran pending tidak ditemukan.' });
      return;
    }

    if (!(await JadwalLapangan.lepasSesi(pool, existingPayment.id_pembayaran))) {
      throw new Error('Hold pembayaran belum berhasil dilepas.');
    }

    res.json({ source: 'postgresql', status: 'dibatalkan' });
  } catch (error) {
    console.error('Error batalkan pembayaran:', error);
    res.status(503).json({ error: 'Gagal membatalkan pembayaran.' });
  }
});
