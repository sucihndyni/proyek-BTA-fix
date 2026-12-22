import type { Pool, PoolClient } from 'pg';

export interface DataNotifikasi {
  id_notifikasi: number;
  id_pembayaran_member: number;
  jenis: string;
  pesan: string;
  id_member: number;
  periode: string;
  jatuh_tempo: string;
  nominal: number;
  nama_member: string;
  nama_penanggung_jawab: string;
}

export class Notifikasi {
  static async simpanNotifikasi(
    db: Pool | PoolClient,
    idPembayaranMember: number,
    jenis: string,
    pesan: string,
  ): Promise<void> {
    await db.query(
      `INSERT INTO notifikasi (id_pembayaran_member, jenis, pesan)
       VALUES ($1, $2, $3)`,
      [idPembayaranMember, jenis, pesan],
    );
  }

  static async hapusDataNotifikasi(
    db: Pool | PoolClient,
    idPembayaranMember: number,
  ): Promise<void> {
    await db.query('DELETE FROM notifikasi WHERE id_pembayaran_member = $1', [
      idPembayaranMember,
    ]);
  }

  static async ambilDaftarNotifikasi(db: Pool | PoolClient): Promise<DataNotifikasi[]> {
    const res = await db.query<DataNotifikasi>(
      `SELECT DISTINCT ON (pm.id_pembayaran_member)
              n.id_notifikasi, n.id_pembayaran_member, pm.status AS jenis, n.pesan,
              pm.id_member, TO_CHAR(pm.periode, 'YYYY-MM-DD') AS periode,
              TO_CHAR(pm.jatuh_tempo, 'YYYY-MM-DD') AS jatuh_tempo,
              pm.nominal::float8 AS nominal,
              m.nama_member, m.nama_penanggung_jawab
       FROM notifikasi n
       JOIN pembayaran_member pm ON pm.id_pembayaran_member = n.id_pembayaran_member
       JOIN member m ON m.id_member = pm.id_member
       WHERE pm.status IN ('belum_membayar', 'terlambat_membayar')
       ORDER BY pm.id_pembayaran_member, n.id_notifikasi DESC`,
    );
    return res.rows;
  }
}
