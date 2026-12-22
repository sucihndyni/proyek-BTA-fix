import type { Pool, PoolClient } from 'pg';
import { Notifikasi } from './Notifikasi.js';
import { pesanPengingat } from './Sistem.js';

const STATUS_VALID = ['sudah_membayar', 'belum_membayar', 'terlambat_membayar'];

export function selectRecentMemberPaymentHistory<
  T extends { id_pembayaran_member: number; periode: string },
>(history: T[]): T[] {
  const seenPeriods = new Set<string>();
  return [...history]
    .sort(
      (a, b) =>
        b.periode.localeCompare(a.periode) ||
        b.id_pembayaran_member - a.id_pembayaran_member,
    )
    .filter((item) => {
      if (seenPeriods.has(item.periode)) return false;
      seenPeriods.add(item.periode);
      return true;
    })
    .slice(0, 3);
}

export interface FilterPembayaran {
  q: string;
  status: string;
  periode: string;
}

export interface DataUbahStatus {
  status: string;
  tanggal_bayar: string | null;
  metode_bayar: string | null;
  bukti_pembayaran: unknown;
  catatan: unknown;
  idAdmin: number | null;
}

export class DataPembayaranTidakDitemukan extends Error {}

export class PembayaranMember {
  // true bila seluruh data iuran memiliki status yang dapat ditentukan
  static async periksaStatusPembayaran(db: Pool | PoolClient): Promise<boolean> {
    const res = await db.query(
      'SELECT COUNT(*)::int AS total FROM pembayaran_member WHERE status <> ALL($1::text[])',
      [STATUS_VALID],
    );
    return res.rows[0].total === 0;
  }

  static async ambilDaftarPembayaran(
    db: Pool | PoolClient,
    filter: FilterPembayaran,
  ): Promise<Record<string, any>[]> {
    const { q, status: statusFilter, periode: periodeFilter } = filter;
      const allHistoryRes = await db.query(
        `SELECT id_pembayaran_member, id_member, TO_CHAR(periode, 'YYYY-MM-DD') AS periode,
                nominal::float8 AS nominal,
                TO_CHAR(tanggal_bayar, 'YYYY-MM-DD') AS tanggal_bayar,
                status
         FROM pembayaran_member
         ORDER BY tanggal_bayar DESC NULLS LAST, periode DESC, id_pembayaran_member DESC`,
      );

      const historyByMember = new Map<number, typeof allHistoryRes.rows>();
      for (const h of allHistoryRes.rows) {
        const list = historyByMember.get(h.id_member) || [];
        list.push(h);
        historyByMember.set(h.id_member, list);
      }

      const conditions: string[] = [];
      const params: unknown[] = [];
      let idx = 1;

      if (q) {
        conditions.push(`(m.nama_member ILIKE $${idx} OR m.kontak ILIKE $${idx} OR m.nama_penanggung_jawab ILIKE $${idx})`);
        params.push(`%${q}%`);
        idx++;
      }
      if (statusFilter && ['sudah_membayar', 'belum_membayar', 'terlambat_membayar'].includes(statusFilter)) {
        conditions.push(`pm.status = $${idx}`);
        params.push(statusFilter);
        idx++;
      }
      if (periodeFilter && /^\d{4}-\d{2}-\d{2}$/.test(periodeFilter)) {
        conditions.push(`pm.periode = $${idx}`);
        params.push(periodeFilter);
        idx++;
      }

      const whereSql = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const itemsRes = await db.query(
          `SELECT pm.id_pembayaran_member, pm.id_member,
                  m.nama_member, m.nama_penanggung_jawab, m.kontak,
                  TO_CHAR(pm.periode, 'YYYY-MM-DD') AS periode,
                  pm.nominal::float8 AS nominal,
                  TO_CHAR(pm.jatuh_tempo, 'YYYY-MM-DD') AS jatuh_tempo,
                  pm.status,
                  TO_CHAR(pm.tanggal_bayar, 'YYYY-MM-DD') AS tanggal_bayar,
                  pm.metode_bayar, pm.bukti_pembayaran, pm.catatan,
                  a.nama_lengkap AS nama_admin_pencatat
           FROM pembayaran_member pm
           JOIN member m ON m.id_member = pm.id_member
           LEFT JOIN administrator a ON a.id_admin = pm.id_admin_pencatat
           ${whereSql}
           ORDER BY pm.periode DESC,
                    CASE pm.status
                      WHEN 'terlambat_membayar' THEN 0
                      WHEN 'belum_membayar' THEN 1
                      ELSE 2
                    END,
                    pm.jatuh_tempo ASC, pm.id_pembayaran_member DESC`,
          params,
        );
    return itemsRes.rows.map((item) => ({
      ...item,
      riwayat: selectRecentMemberPaymentHistory(historyByMember.get(item.id_member) || []),
    }));
  }

  static async ubahStatusPembayaran(
    client: PoolClient,
    idPembayaranMember: number,
    data: DataUbahStatus,
  ): Promise<void> {
    const {
      status, tanggal_bayar, metode_bayar, bukti_pembayaran, catatan, idAdmin,
    } = data;
    const updateRes = await client.query(
      `UPDATE pembayaran_member
       SET status = $1,
           tanggal_bayar = $2,
           metode_bayar = $3,
           bukti_pembayaran = $4,
           catatan = $5,
           id_admin_pencatat = $6
       WHERE id_pembayaran_member = $7
       RETURNING TO_CHAR(periode, 'YYYY-MM-DD') AS periode`,
      [
        status,
        status === 'sudah_membayar' ? tanggal_bayar : null,
        metode_bayar || null,
        typeof bukti_pembayaran === 'string' && bukti_pembayaran.trim()
          ? bukti_pembayaran.trim()
          : null,
        typeof catatan === 'string' && catatan.trim() ? catatan.trim() : null,
        idAdmin,
        idPembayaranMember,
      ],
    );
    if (updateRes.rows.length === 0) throw new DataPembayaranTidakDitemukan();

    if (status === 'sudah_membayar') {
      // Notifikasi otomatis hilang saat status berubah menjadi sudah membayar
      await Notifikasi.hapusDataNotifikasi(client, idPembayaranMember);
      return;
    }
    const pesan = pesanPengingat(status, updateRes.rows[0].periode);
    const existing = await client.query(
      'SELECT id_notifikasi FROM notifikasi WHERE id_pembayaran_member = $1',
      [idPembayaranMember],
    );
    if (existing.rows.length > 0) {
      await client.query(
        'UPDATE notifikasi SET jenis = $1, pesan = $2 WHERE id_pembayaran_member = $3',
        [status, pesan, idPembayaranMember],
      );
    } else {
      await Notifikasi.simpanNotifikasi(client, idPembayaranMember, status, pesan);
    }
  }
}
