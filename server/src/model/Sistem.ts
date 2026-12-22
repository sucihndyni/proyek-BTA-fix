import type { Request, Response } from 'express';
import type * as publik from '../routes/public.js';
import { pool } from '../db.js';
import { isMidtransConfigured, mapMidtransTransactionStatus } from '../services/midtrans.js';
import { Pembayaran } from './Pembayaran.js';
import { type LockedPaymentRow } from './Pesanan.js';
import type { Pool, PoolClient } from 'pg';
import { calculateMemberMonthlyDues } from '../admin/memberDues.js';
import { ErrorBisnis } from './ErrorBisnis.js';
import { JadwalLapangan } from './JadwalLapangan.js';
import { Member } from './Member.js';
import { Pesanan } from './Pesanan.js';
import { Notifikasi, type DataNotifikasi } from './Notifikasi.js';
import {
  PembayaranMember,
  type DataUbahStatus,
  type FilterPembayaran,
} from './PembayaranMember.js';

const BULAN_ID = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
];

export function formatMonthYearFromIso(periodeIso: string): string {
  const [y, m] = periodeIso.split('-').map(Number);
  return `${BULAN_ID[(m || 1) - 1]} ${y}`;
}

export function pesanPengingat(status: string, periodeIso: string): string {
  const label = formatMonthYearFromIso(periodeIso);
  return status === 'terlambat_membayar'
    ? `Iuran ${label} melewati jatuh tempo`
    : `Iuran ${label} belum dibayar`;
}

export class Sistem {
  static identifikasiMemberPerluDiingatkan(status: string): boolean {
    return status === 'belum_membayar' || status === 'terlambat_membayar';
  }

  // Melengkapi notifikasi bagi iuran yang belum/terlambat dibayar (dipakai juga oleh dashboard)
  static async sinkronkanNotifikasi(db: Pool | PoolClient): Promise<void> {
    const pending = await db.query(
      `SELECT pm.id_pembayaran_member, TO_CHAR(pm.periode, 'YYYY-MM-DD') AS periode, pm.status
       FROM pembayaran_member pm
       LEFT JOIN notifikasi n ON n.id_pembayaran_member = pm.id_pembayaran_member
       WHERE pm.status IN ('belum_membayar', 'terlambat_membayar') AND n.id_notifikasi IS NULL`,
    );
    for (const row of pending.rows) {
      if (!Sistem.identifikasiMemberPerluDiingatkan(row.status)) continue;
      await Notifikasi.simpanNotifikasi(
        db,
        row.id_pembayaran_member,
        row.status,
        pesanPengingat(row.status, row.periode),
      );
    }
  }

  static async lihatNotifikasi(
    db: Pool | PoolClient,
    tampilkan: (daftar: DataNotifikasi[]) => void,
  ): Promise<void> {
    if (!(await PembayaranMember.periksaStatusPembayaran(db))) {
      tampilkan([]);
      return;
    }
    await Sistem.sinkronkanNotifikasi(db);
    tampilkan(await Notifikasi.ambilDaftarNotifikasi(db));
  }

  static async lihatPembayaranMember(
    db: Pool | PoolClient,
    filter: FilterPembayaran,
    tampilkan: (daftar: Record<string, any>[]) => void,
  ): Promise<void> {
    tampilkan(await PembayaranMember.ambilDaftarPembayaran(db, filter));
  }

  static async simpanStatusPembayaran(
    pool: Pool,
    idPembayaranMember: number,
    data: DataUbahStatus,
  ): Promise<void> {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      await PembayaranMember.ubahStatusPembayaran(client, idPembayaranMember, data);
      await client.query('COMMIT');
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  static periksaKelengkapanData(input: Record<string, unknown>): boolean {
    return Object.entries(input).every(([key, value]) => {
      if (key === 'iuran_bulanan') {
        const numberValue = Number(value);
        return Number.isFinite(numberValue) && numberValue >= 0;
      }
      return typeof value === 'string'
        ? value.trim().length > 0
        : value !== undefined && value !== null;
    });
  }

  static periksaKeunikanData(
    namaMember: string,
    kontak: string,
    existingMembers: Array<{ nama_member?: string; kontak?: string }>,
  ): boolean {
    const normalizedName = namaMember.trim().toLowerCase();
    const normalizedContact = kontak.replace(/\D/g, '');
    return !existingMembers.some(
      (member) =>
        member.nama_member?.trim().toLowerCase() === normalizedName ||
        member.kontak?.replace(/\D/g, '') === normalizedContact,
    );
  }

  static async lihatDataMember(
    db: Pool,
    tampil: (daftar: Record<string, any>[]) => void,
  ): Promise<void> {
    tampil(await Member.ambilDaftarMember(db));
  }

  static async cariMember(
    db: Pool,
    q: string,
    tampil: (daftar: Record<string, any>[]) => void,
  ): Promise<void> {
    tampil(await Member.cariDataMember(db, q));
  }

  static async simpanDataMember(
    connect: () => Promise<PoolClient>,
    input: Record<string, any>,
    tampil: (member: Record<string, any>) => void,
  ): Promise<void> {
    const {
      nama_member,
      jenis_member,
      nama_penanggung_jawab,
      kontak,
      tanggal_bergabung,
      iuran_bulanan,
      jadwal_ids,
    } = input;

    if (
      !Sistem.periksaKelengkapanData({
        nama_member,
        jenis_member,
        nama_penanggung_jawab,
        kontak,
        tanggal_bergabung,
        iuran_bulanan,
      })
    ) {
      throw new ErrorBisnis(400, { error: 'Lengkapi seluruh data wajib member dengan benar.' });
    }

    const slotIds: number[] = Array.isArray(jadwal_ids)
      ? Array.from(new Set(jadwal_ids.map(Number).filter((n) => Number.isInteger(n) && n > 0)))
      : [];

    const client = await connect();
    try {
      await client.query('BEGIN');
      let scheduleDays: string[] = [];
      const normalizedContact = kontak.replace(/\D/g, '');

      const dupRes = await client.query(
        `SELECT id_member, nama_member, kontak FROM member
         WHERE LOWER(TRIM(nama_member)) = LOWER($1)
            OR REGEXP_REPLACE(kontak, '[^0-9]', '', 'g') = $2`,
        [nama_member.trim(), normalizedContact],
      );
      if (!Sistem.periksaKeunikanData(nama_member, kontak, dupRes.rows)) {
        throw new ErrorBisnis(409, {
          error: 'Nama member atau nomor kontak sudah terdaftar.',
          duplicate_fields: {
            nama_member: dupRes.rows.some(
              (member) => member.nama_member?.trim().toLowerCase() === nama_member.trim().toLowerCase(),
            ),
            kontak: dupRes.rows.some(
              (member) => member.kontak?.replace(/\D/g, '') === normalizedContact,
            ),
          },
        });
      }

      if (slotIds.length > 0) {
        const selectedJadwalRes = await client.query<{
          id_jadwal: number;
          hari: string;
          status: string;
        }>(
          `SELECT id_jadwal, hari, status
           FROM jadwal_lapangan
           WHERE id_jadwal = ANY($1::int[])
           ORDER BY id_jadwal
           FOR UPDATE`,
          [slotIds],
        );
        if (selectedJadwalRes.rows.length !== slotIds.length) {
          throw new ErrorBisnis(400, { error: 'Salah satu jadwal yang dipilih tidak ditemukan.' });
        }

        const bookedCheck = await client.query(
          `SELECT id_pemesanan FROM pesanan
           WHERE id_jadwal = ANY($1::int[])
             AND status_pesanan = 'aktif'
             AND tanggal_main >= CURRENT_DATE
           LIMIT 1`,
          [slotIds],
        );
        const pendingCheck = await client.query(
          `SELECT id_pembayaran FROM pembayaran
           WHERE id_jadwal = ANY($1::int[])
             AND status = 'pending'
             AND tanggal_main >= CURRENT_DATE
           LIMIT 1`,
          [slotIds],
        );
        if (
          JadwalLapangan.periksaBentrok({
            sudahTerisiMember: selectedJadwalRes.rows.some(
              (slot) => slot.status === 'terisi_member',
            ),
            adaBookingAktif: bookedCheck.rows.length > 0,
            sedangDitahanPembayaran: pendingCheck.rows.length > 0,
          })
        ) {
          throw new ErrorBisnis(409, {
            error: 'Salah satu jadwal sudah terisi atau sedang digunakan pengunjung.',
          });
        }

        scheduleDays = selectedJadwalRes.rows.map((slot) => slot.hari);
      }

      const periodeDate = `${String(tanggal_bergabung).slice(0, 7)}-01`;
      const nominalIuran = calculateMemberMonthlyDues(scheduleDays);

      const member = new Member({
        nama_member,
        jenis_member,
        nama_penanggung_jawab,
        kontak,
        tanggal_bergabung,
        iuran_bulanan: nominalIuran,
      });
      if (!(await member.simpanMember(client))) {
        throw new Error('Member baru tidak berhasil disimpan.');
      }
      const newMember = member.hasilSimpan();

      if (slotIds.length > 0) {
        await JadwalLapangan.ubahStatusSlot(client, slotIds, newMember.id_member);
      }

      // Buat tagihan iuran periode bulan berjalan
      const jatuhTempoDate = `${String(tanggal_bergabung).slice(0, 7)}-10`;
      const payInsert = await client.query(
        `INSERT INTO pembayaran_member (id_member, periode, nominal, jatuh_tempo, status)
         VALUES ($1, $2, $3, $4, 'belum_membayar')
         RETURNING id_pembayaran_member`,
        [newMember.id_member, periodeDate, nominalIuran, jatuhTempoDate],
      );

      await client.query(
        `INSERT INTO notifikasi (id_pembayaran_member, jenis, pesan)
         VALUES ($1, 'belum_membayar', $2)`,
        [
          payInsert.rows[0].id_pembayaran_member,
          `Iuran ${formatMonthYearFromIso(periodeDate)} belum dibayar`,
        ],
      );

      await client.query('COMMIT');
      tampil(newMember);
    } catch (error) {
      await client.query('ROLLBACK');
      const databaseError = error as { code?: string; constraint?: string };
      if (
        databaseError.code === '23505' &&
        (databaseError.constraint === 'member_nama_member_key' ||
          databaseError.constraint === 'member_kontak_key')
      ) {
        throw new ErrorBisnis(409, {
          error: 'Nama member atau nomor kontak sudah terdaftar.',
          duplicate_fields: {
            nama_member: databaseError.constraint === 'member_nama_member_key',
            kontak: databaseError.constraint === 'member_kontak_key',
          },
        });
      }
      throw error;
    } finally {
      client.release();
    }
  }

  static async nonaktifkanMember(connect: () => Promise<PoolClient>, idMember: number): Promise<void> {
    await Sistem.ubahStatusDanJadwal(connect, idMember, 'nonaktif');
  }

  static async aktifkanMember(connect: () => Promise<PoolClient>, idMember: number): Promise<void> {
    await Sistem.ubahStatusDanJadwal(connect, idMember, 'aktif');
  }

  private static async ubahStatusDanJadwal(
    connect: () => Promise<PoolClient>,
    idMember: number,
    status: 'aktif' | 'nonaktif',
  ): Promise<void> {
    const client = await connect();
    try {
      await client.query('BEGIN');
      await Member.ubahStatusMember(client, idMember, status);
      if (status === 'nonaktif') {
        // Lepas slot jadwal tetap; riwayat pembayaran dipertahankan
        await JadwalLapangan.lepasJadwalMember(client, idMember);
      }
      await client.query('COMMIT');
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  static lihatJadwalPenyewaan(db: Pool, weekStart: string, weekEnd: string) {
    return JadwalLapangan.ambilJadwalMingguan(db, weekStart, weekEnd);
  }

  static async simpanSlot(
    connect: () => Promise<PoolClient>,
    data: {
      idJadwal: number;
      status: string;
      idMember: number | null;
      catatan: string | null;
      tanggalMain?: string;
    },
  ): Promise<Record<string, any>> {
    const client = await connect();
    try {
      await client.query('BEGIN');
      const slot = await client.query(
        'SELECT id_jadwal FROM jadwal_lapangan WHERE id_jadwal = $1 FOR UPDATE',
        [data.idJadwal],
      );
      if (slot.rows.length === 0) {
        throw new ErrorBisnis(404, { error: 'Slot jadwal tidak ditemukan.' });
      }
      if (data.status === 'terisi_member') {
        const filter = data.tanggalMain ? 'AND tanggal_main = $2' : 'AND tanggal_main >= CURRENT_DATE';
        const params = data.tanggalMain ? [data.idJadwal, data.tanggalMain] : [data.idJadwal];
        const booked = await client.query(
          `SELECT id_pemesanan FROM pesanan WHERE id_jadwal = $1 AND status_pesanan = 'aktif' ${filter} LIMIT 1`,
          params,
        );
        const pending = await client.query(
          `SELECT id_pembayaran FROM pembayaran WHERE id_jadwal = $1 AND status = 'pending' ${filter} LIMIT 1`,
          params,
        );
        if (
          JadwalLapangan.periksaBentrok({
            sudahTerisiMember: false,
            adaBookingAktif: booked.rows.length > 0,
            sedangDitahanPembayaran: pending.rows.length > 0,
          })
        ) {
          throw new ErrorBisnis(409, {
            error: 'Slot sudah terisi atau sedang ditahan untuk pembayaran pengunjung.',
          });
        }
      }
      const jadwal = await JadwalLapangan.simpanJadwal(client, data);
      await client.query('COMMIT');
      return jadwal;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  static batalkanPesanan(db: Pool, idPemesanan: number, catatan: string) {
    return Pesanan.catatPembatalan(db, idPemesanan, catatan);
  }

  static async kirimDataPemesan(
    req: Request,
    res: Response,
    deps: { isValidDateStr: typeof publik.isValidDateStr; getHariFromDateStr: typeof publik.getHariFromDateStr; validasiDataPemesan: typeof publik.validasiDataPemesan; syncExpiredPendingPaymentsWithGateway: typeof publik.syncExpiredPendingPaymentsWithGateway },
  ): Promise<void> {
    const { isValidDateStr, getHariFromDateStr, validasiDataPemesan, syncExpiredPendingPaymentsWithGateway } = deps;
  const { id_jadwal, tanggal_main, nama_pemesan, no_whatsapp } = req.body ?? {};
  if (
    !id_jadwal ||
    typeof tanggal_main !== 'string' ||
    !isValidDateStr(tanggal_main) ||
    !validasiDataPemesan(nama_pemesan, no_whatsapp)
  ) {
    res.status(400).json({ error: 'Data pemesan dan slot jadwal wajib diisi dengan benar.' });
    return;
  }

  if (!isMidtransConfigured()) {
    res.status(503).json({ error: 'Konfigurasi Midtrans Server Key belum tersedia di server.' });
    return;
  }

  // Jalankan sebelum pool.connect() agar tidak menahan koneksi DB saat helper memakai pool
  try {
    await syncExpiredPendingPaymentsWithGateway();
  } catch (err) {
    console.warn('Gagal menjalankan sinkronisasi pembayaran kedaluwarsa:', err);
  }

  const client = await pool.connect();
  let txStarted = false;
  try {
    await client.query('BEGIN');
    txStarted = true;

    const jadwalRes = await client.query(
      `SELECT j.id_jadwal, j.status, j.hari, l.nama_lapangan, s.nama_sesi, s.durasi_jam
       FROM jadwal_lapangan j
       JOIN lapangan l ON l.id_lapangan = j.id_lapangan
       JOIN sesi s ON s.id_sesi = j.id_sesi
       WHERE j.id_jadwal = $1
       FOR UPDATE OF j`,
      [id_jadwal],
    );

    const jadwal = jadwalRes.rows[0];
    if (!jadwal) {
      await client.query('ROLLBACK');
      res.status(404).json({ error: 'Slot jadwal tidak ditemukan.' });
      return;
    }

    if (jadwal.hari !== getHariFromDateStr(tanggal_main)) {
      await client.query('ROLLBACK');
      res.status(400).json({ error: 'Tanggal bermain tidak sesuai dengan hari jadwal.' });
      return;
    }

    const existingBooking = await client.query(
      `SELECT id_pemesanan FROM pesanan WHERE id_jadwal = $1 AND tanggal_main = $2 AND status_pesanan = 'aktif'`,
      [id_jadwal, tanggal_main],
    );
    const existingHold = await client.query(
      `SELECT id_pembayaran FROM pembayaran WHERE id_jadwal = $1 AND tanggal_main = $2 AND status = 'pending'`,
      [id_jadwal, tanggal_main],
    );
    const ketersediaanError = JadwalLapangan.tahanSesi({
      jadwalStatus: jadwal.status,
      adaPesananAktif: existingBooking.rows.length > 0,
      adaTahananPembayaran: existingHold.rows.length > 0,
    });
    if (ketersediaanError) {
      await client.query('ROLLBACK');
      res.status(409).json({ error: ketersediaanError });
      return;
    }

    const tarifRes = await client.query(
      "SELECT nilai FROM pengaturan WHERE kunci = 'tarif_visit_per_jam'",
    );
    const batasRes = await client.query(
      "SELECT nilai FROM pengaturan WHERE kunci = 'batas_pembayaran_menit'",
    );

    const tarifPerJam = Number(tarifRes.rows[0]?.nilai ?? 60000);
    const batasMenit = Number(batasRes.rows[0]?.nilai ?? 10);
    const nominal = Math.round(Number(jadwal.durasi_jam) * tarifPerJam);
    const orderId = `BTA-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`;

    const charge = await Pembayaran.mintaPembayaranQRIS({
      orderId,
      grossAmount: nominal,
      customerName: nama_pemesan.trim(),
      customerPhone: no_whatsapp.trim(),
      itemName: `${jadwal.nama_lapangan} (${jadwal.nama_sesi})`,
      expiryMinutes: batasMenit,
    });

    const insertRes = await client.query(
      `INSERT INTO pembayaran (
         id_jadwal, tanggal_main, nama_pemesan, no_whatsapp,
         order_id, referensi_gateway, nominal, status, qris_data, kedaluwarsa_pada, respons_gateway
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, 'pending', $8, CURRENT_TIMESTAMP + ($9 || ' minutes')::INTERVAL, $10::jsonb)
       RETURNING id_pembayaran, id_jadwal, TO_CHAR(tanggal_main, 'YYYY-MM-DD') AS tanggal_main,
                 nama_pemesan, no_whatsapp, order_id, referensi_gateway, nominal::float8 AS nominal,
                 status, qris_data, kedaluwarsa_pada,
                 GREATEST(0, CEIL(EXTRACT(EPOCH FROM (kedaluwarsa_pada - CURRENT_TIMESTAMP))))::int AS remaining_seconds`,
      [
        id_jadwal,
        tanggal_main,
        nama_pemesan.trim(),
        no_whatsapp.trim(),
        orderId,
        charge.raw.transaction_id ?? null,
        nominal,
        charge.qrCodeUrl,
        String(batasMenit),
        JSON.stringify(charge.raw),
      ],
    );

    await client.query('COMMIT');
    res.status(201).json({
      source: 'postgresql',
      pembayaran: {
        ...insertRes.rows[0],
        nama_lapangan: jadwal.nama_lapangan,
        nama_sesi: jadwal.nama_sesi,
        durasi_jam: Number(jadwal.durasi_jam),
      },
    });
  } catch (error) {
    if (txStarted) {
      await client.query('ROLLBACK').catch(() => {});
    }
    console.error('Error POST /api/public/pembayaran:', error);
    res.status(502).json({
      error:
        error instanceof Error
          ? error.message
          : 'Gagal membuat transaksi pembayaran QRIS Midtrans.',
    });
  } finally {
    client.release();
  }
  }

  static async terimaKonfirmasiPembayaran(
    req: Request,
    res: Response,
    deps: { finalizePaidTransaction: typeof publik.finalizePaidTransaction },
  ): Promise<void> {
    const { finalizePaidTransaction } = deps;
  const {
    order_id: orderId,
    status_code: statusCode,
    gross_amount: grossAmount,
    signature_key: signatureKey,
    transaction_status: transactionStatus,
    fraud_status: fraudStatus,
    transaction_id: transactionId,
  } = req.body ?? {};

  if (
    typeof orderId !== 'string' ||
    !orderId.trim() ||
    statusCode === undefined ||
    statusCode === null ||
    String(statusCode).trim() === '' ||
    grossAmount === undefined ||
    grossAmount === null ||
    String(grossAmount).trim() === '' ||
    typeof signatureKey !== 'string' ||
    !signatureKey.trim()
  ) {
    res.status(400).json({ error: 'Payload notifikasi Midtrans tidak lengkap.' });
    return;
  }

  const isSignatureValid = Pembayaran.verifikasiKonfirmasiPembayaran({
    orderId,
    statusCode: String(statusCode),
    grossAmount: String(grossAmount),
    signatureKey,
  });
  if (!isSignatureValid) {
    console.warn(
      `Webhook Midtrans ditolak (403): signature_key tidak valid untuk order_id=${orderId}. Pastikan MIDTRANS_SIGNATURE_KEY / MIDTRANS_SERVER_KEY sesuai.`,
    );
    res.status(403).json({ error: 'Signature key tidak valid.' });
    return;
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
       WHERE p.order_id = $1
       FOR UPDATE OF p`,
      [orderId],
    );

    const pay = payRes.rows[0];
    if (!pay) {
      await client.query('ROLLBACK');
      res.status(404).json({ error: 'Transaksi tidak ditemukan.' });
      return;
    }

    const parsedGrossAmount = Number(grossAmount);
    if (
      !Number.isFinite(parsedGrossAmount) ||
      Math.round(Number(pay.nominal)) !== Math.round(parsedGrossAmount)
    ) {
      await client.query('ROLLBACK');
      res.status(400).json({ error: 'Nominal pembayaran tidak sesuai.' });
      return;
    }

    const mappedOutcome = mapMidtransTransactionStatus(
      typeof transactionStatus === 'string' ? transactionStatus : undefined,
      typeof fraudStatus === 'string' ? fraudStatus : undefined,
    );

    if (mappedOutcome === 'paid') {
      await finalizePaidTransaction(
        client,
        pay,
        req.body,
        typeof transactionId === 'string' ? transactionId : null,
      );
      await client.query('COMMIT');
      res.json({ ok: true, order_id: orderId, status: 'paid' });
      return;
    }

    if (pay.status === 'paid') {
      // Transaksi yang sudah berhasil tidak boleh diturunkan menjadi expired/failed
      await client.query('COMMIT');
      res.json({ ok: true, order_id: orderId, status: 'paid' });
      return;
    }

    if (mappedOutcome === 'expired' || mappedOutcome === 'dibatalkan' || mappedOutcome === 'failed') {
      const updated = await Pembayaran.perbaruiStatusPembayaran(
        client,
        pay.id_pembayaran,
        'pending',
        mappedOutcome,
        {
          referensiGateway: typeof transactionId === 'string' ? transactionId : null,
          responsGateway: req.body,
        },
      );
      if (!updated) {
        await client.query('COMMIT');
        res.json({ ok: true, order_id: orderId, status: pay.status });
        return;
      }
      if (!(await JadwalLapangan.lepasSesi(client, pay.id_pembayaran))) {
        throw new Error('Hold pembayaran belum berhasil dilepas.');
      }
      await client.query('COMMIT');
      res.json({ ok: true, order_id: orderId, status: mappedOutcome });
      return;
    }

    await client.query(
      `UPDATE pembayaran
       SET referensi_gateway = COALESCE($2, referensi_gateway),
           respons_gateway = $3::jsonb
       WHERE id_pembayaran = $1 AND status = 'pending'`,
      [
        pay.id_pembayaran,
        typeof transactionId === 'string' ? transactionId : null,
        JSON.stringify(req.body),
      ],
    );
    await client.query('COMMIT');
    res.json({ ok: true, order_id: orderId, status: pay.status });
  } catch (error) {
    if (txStarted) {
      await client.query('ROLLBACK').catch(() => {});
    }
    console.error('Error POST /api/public/midtrans/webhook:', error);
    res.status(500).json({ error: 'Gagal memproses notifikasi Midtrans.' });
  } finally {
    client.release();
  }
  }
}
