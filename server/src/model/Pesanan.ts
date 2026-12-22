import type { PoolClient } from 'pg';
type StatusPembayaranTersimpan = 'pending' | 'dibatalkan' | 'expired' | 'failed' | 'paid';

export interface LockedPaymentRow {
  id_pembayaran: number;
  id_jadwal: number;
  tanggal_main_str: string;
  nama_pemesan: string;
  no_whatsapp: string;
  order_id: string;
  nominal: string | number;
  status: StatusPembayaranTersimpan;
  referensi_gateway: string | null;
  kedaluwarsa_pada: Date | string;
  remaining_seconds?: number;
  nama_lapangan: string;
  nama_sesi: string;
  durasi_jam: string | number;
}
import type { Pool } from 'pg';

export class Pesanan {
  // Mengembalikan null bila tidak ada pesanan aktif dengan id tersebut
  static async catatPembatalan(db: Pool, idPemesanan: number, catatan: string) {
    const res = await db.query(
      `UPDATE pesanan
       SET status_pesanan = 'dibatalkan', dibatalkan_pada = CURRENT_TIMESTAMP, catatan_pembatalan = $1
       WHERE id_pemesanan = $2 AND status_pesanan = 'aktif'
       RETURNING id_pemesanan, kode_pemesanan, status_pesanan`,
      [catatan || 'Dibatalkan oleh Administrator', idPemesanan],
    );
    return res.rows[0] ?? null;
  }

static async simpanPesanan(client: PoolClient, pay: LockedPaymentRow) {
  const existingBooking = await client.query(
    `SELECT *, TO_CHAR(tanggal_main, 'YYYY-MM-DD') AS tanggal_main
     FROM pesanan WHERE id_pembayaran = $1`,
    [pay.id_pembayaran],
  );
  if (existingBooking.rows[0]) return existingBooking.rows[0];

  const tanggalIso = pay.tanggal_main_str;
  const tanggalRaw = tanggalIso.slice(2).replace(/-/g, '');
  const countRes = await client.query<{ total: number }>(
    `SELECT COUNT(*)::int AS total FROM pesanan WHERE tanggal_main = $1`,
    [tanggalIso],
  );
  const seq = String((countRes.rows[0]?.total ?? 0) + 1).padStart(3, '0');
  let kodepesanan = `BTA-${tanggalRaw}-${seq}`;
  const insertBooking = (code: string) =>
    client.query(
      `INSERT INTO pesanan (
         kode_pemesanan, id_pembayaran, id_jadwal, tanggal_main,
         nama_pemesan, no_whatsapp, status_pesanan, status_pembayaran
       )
       VALUES ($1, $2, $3, $4, $5, $6, 'aktif', 'lunas')
       ON CONFLICT (id_pembayaran) DO NOTHING
       RETURNING *, TO_CHAR(tanggal_main, 'YYYY-MM-DD') AS tanggal_main`,
      [
        code,
        pay.id_pembayaran,
        pay.id_jadwal,
        tanggalIso,
        pay.nama_pemesan,
        pay.no_whatsapp,
      ],
    );

  await client.query('SAVEPOINT sp_insert_booking');
  let pesanan: Record<string, unknown> | undefined;
  try {
    const inserted = await insertBooking(kodepesanan);
    pesanan = inserted.rows[0];
    await client.query('RELEASE SAVEPOINT sp_insert_booking');
  } catch (error: unknown) {
    await client.query('ROLLBACK TO SAVEPOINT sp_insert_booking');
    if ((error as { code?: string } | null)?.code !== '23505') {
      await client.query('RELEASE SAVEPOINT sp_insert_booking');
      throw error;
    }

    kodepesanan = `BTA-${tanggalRaw}-${String(pay.id_pembayaran).padStart(4, '0')}`;
    try {
      const retry = await insertBooking(kodepesanan);
      pesanan = retry.rows[0];
      await client.query('RELEASE SAVEPOINT sp_insert_booking');
    } catch (retryError) {
      await client.query('ROLLBACK TO SAVEPOINT sp_insert_booking');
      await client.query('RELEASE SAVEPOINT sp_insert_booking');
      throw retryError;
    }
  }

  if (!pesanan) {
    const refetched = await client.query(
      `SELECT *, TO_CHAR(tanggal_main, 'YYYY-MM-DD') AS tanggal_main
       FROM pesanan WHERE id_pembayaran = $1`,
      [pay.id_pembayaran],
    );
    pesanan = refetched.rows[0];
  }
  if (!pesanan) throw new Error('Pesanan tidak berhasil disimpan.');
  return pesanan;
}
}
