import type { Pool, PoolClient } from 'pg';
import { calculateMemberMonthlyDues, getCurrentJakartaPeriod, getWeeklySessionCount } from '../admin/memberDues.js';
import { ErrorBisnis } from './ErrorBisnis.js';

export interface DataBaruMember {
  nama_member: string;
  jenis_member: 'klub' | 'perorangan' | 'instansi';
  nama_penanggung_jawab: string;
  kontak: string;
  tanggal_bergabung: string;
  iuran_bulanan: number;
}

export interface DataMember extends DataBaruMember {
  id_member: number;
  status: string;
}

export class Member {
  private hasil: DataMember | null = null;

  constructor(private readonly data: DataBaruMember) {}

  hasilSimpan(): DataMember {
    if (!this.hasil) throw new Error('Member belum disimpan.');
    return this.hasil;
  }

  async simpanMember(client: PoolClient): Promise<boolean> {
    const member = this.data;
    const result = await client.query(
      `INSERT INTO member (
         nama_member, jenis_member, nama_penanggung_jawab, kontak,
         tanggal_bergabung, iuran_bulanan, status
       )
       VALUES ($1, $2, $3, $4, $5, $6, 'aktif')
       RETURNING id_member, nama_member, jenis_member, nama_penanggung_jawab, kontak,
                 TO_CHAR(tanggal_bergabung, 'YYYY-MM-DD') AS tanggal_bergabung,
                 iuran_bulanan::float8 AS iuran_bulanan, status`,
      [
        member.nama_member.trim(),
        member.jenis_member,
        member.nama_penanggung_jawab.trim(),
        member.kontak.trim(),
        member.tanggal_bergabung,
        member.iuran_bulanan,
      ],
    );
    this.hasil = result.rows[0] ?? null;
    return this.hasil !== null;
  }

  static async ambilDaftarMember(db: Pool): Promise<Record<string, any>[]> {
    return Member.cariDataMember(db, '');
  }

  static async cariDataMember(db: Pool, q: string): Promise<Record<string, any>[]> {
    const params: unknown[] = [];
    let whereClause = '';
    if (q) {
      params.push(`%${q}%`);
      whereClause = `WHERE m.nama_member ILIKE $1 OR m.kontak ILIKE $1 OR m.nama_penanggung_jawab ILIKE $1`;
    }
    const [membersRes, memberSchedulesRes] = await Promise.all([
      db.query(
        `SELECT m.id_member, m.nama_member, m.jenis_member, m.nama_penanggung_jawab,
                m.kontak, TO_CHAR(m.tanggal_bergabung, 'YYYY-MM-DD') AS tanggal_bergabung,
                m.iuran_bulanan::float8 AS iuran_bulanan, m.status
         FROM member m
         ${whereClause}
         ORDER BY CASE WHEN m.status = 'aktif' THEN 0 ELSE 1 END, m.id_member DESC`,
        params,
      ),
      db.query(
        `SELECT j.id_jadwal, j.id_member, j.id_lapangan, l.nama_lapangan,
                j.id_sesi, s.nama_sesi, j.hari
         FROM jadwal_lapangan j
         JOIN lapangan l ON l.id_lapangan = j.id_lapangan
         JOIN sesi s ON s.id_sesi = j.id_sesi
         WHERE j.id_member IS NOT NULL AND j.status = 'terisi_member'
         ORDER BY l.id_lapangan ASC, s.jam_mulai ASC`,
      ),
    ]);

    const scheduleMap = new Map<number, typeof memberSchedulesRes.rows>();
    for (const s of memberSchedulesRes.rows) {
      const list = scheduleMap.get(s.id_member) || [];
      list.push(s);
      scheduleMap.set(s.id_member, list);
    }

    const currentPeriod = getCurrentJakartaPeriod();
    return membersRes.rows.map((m) => {
      const jadwal = scheduleMap.get(m.id_member) || [];
      const scheduleDays = jadwal.map((slot) => slot.hari);
      return {
        ...m,
        jadwal,
        sesi_per_minggu: getWeeklySessionCount(scheduleDays),
        periode_iuran_ini: currentPeriod,
        iuran_periode_ini: calculateMemberMonthlyDues(scheduleDays),
      };
    });
  }

  static async ubahStatusMember(
    client: PoolClient,
    idMember: number,
    status: 'aktif' | 'nonaktif',
  ): Promise<void> {
    const res = await client.query(
      `UPDATE member SET status = $1 WHERE id_member = $2 RETURNING id_member`,
      [status, idMember],
    );
    if (res.rows.length === 0) throw new ErrorBisnis(404, { error: 'Member tidak ditemukan.' });
  }
}
