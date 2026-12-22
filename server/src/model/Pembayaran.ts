import type { PoolClient } from 'pg';
import { mintaPembayaranQRIS, verifikasiKonfirmasiPembayaran } from '../services/midtrans.js';

type PaymentQueryExecutor = Pick<PoolClient, 'query'>;
type StatusPembayaranFinal = 'paid' | 'dibatalkan' | 'expired' | 'failed';
type StatusPembayaranSebelumnya = 'pending' | 'dibatalkan' | 'expired' | 'failed';

export class Pembayaran {
  static mintaPembayaranQRIS(...a: Parameters<typeof mintaPembayaranQRIS>) {
    return mintaPembayaranQRIS(...a);
  }

  static verifikasiKonfirmasiPembayaran(...a: Parameters<typeof verifikasiKonfirmasiPembayaran>) {
    return verifikasiKonfirmasiPembayaran(...a);
  }

static periksaBatasWaktuPembayaran(
  kedaluwarsaPada: Date | string,
  now: Date = new Date(),
): number {
  const deadline = new Date(kedaluwarsaPada).getTime();
  return Math.max(0, Math.ceil((deadline - now.getTime()) / 1000));
}

static async perbaruiStatusPembayaran(
  client: PaymentQueryExecutor,
  idPembayaran: number,
  statusSaatIni: StatusPembayaranSebelumnya,
  status: StatusPembayaranFinal,
  options: { referensiGateway?: string | null; responsGateway?: unknown } = {},
): Promise<{ id_pembayaran: number; status: string } | null> {
  if (status !== 'paid' && statusSaatIni !== 'pending') return null;
  const result = await client.query<{ id_pembayaran: number; status: string }>(
    `UPDATE pembayaran
     SET status = $2::varchar,
         dibayar_pada = CASE WHEN $2::varchar = 'paid' THEN COALESCE(dibayar_pada, CURRENT_TIMESTAMP) ELSE dibayar_pada END,
         referensi_gateway = COALESCE($3, referensi_gateway),
         respons_gateway = COALESCE($4::jsonb, respons_gateway)
     WHERE id_pembayaran = $1 AND status = $5
     RETURNING id_pembayaran, status`,
    [
      idPembayaran,
      status,
      options.referensiGateway ?? null,
      options.responsGateway == null ? null : JSON.stringify(options.responsGateway),
      statusSaatIni,
    ],
  );
  return result.rows[0] ?? null;
}
}
