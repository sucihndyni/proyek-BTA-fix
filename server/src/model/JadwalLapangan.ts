type PaymentQueryExecutor = Pick<PoolClient, 'query'>;
import type { Pool, PoolClient } from 'pg';

const DAYS_ORDER = [
  'senin',
  'selasa',
  'rabu',
  'kamis',
  'jumat',
  'sabtu',
  'minggu',
] as const;

function tambahHari(tanggal: string, hari: number): string {
  const d = new Date(`${tanggal}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + hari);
  return d.toISOString().slice(0, 10);
}

export class JadwalLapangan {
  static periksaBentrok(input: {
    sudahTerisiMember: boolean;
    adaBookingAktif?: boolean;
    sedangDitahanPembayaran: boolean;
  }): boolean {
    return (
      input.sudahTerisiMember ||
      input.adaBookingAktif === true ||
      input.sedangDitahanPembayaran
    );
  }

  // Slot tersedia menjadi terisi oleh member
  static async ubahStatusSlot(
    client: PoolClient,
    idJadwal: number[],
    idMember: number,
  ): Promise<void> {
    await client.query(
      `UPDATE jadwal_lapangan
       SET id_member = $1, status = 'terisi_member'
       WHERE id_jadwal = ANY($2::int[])`,
      [idMember, idJadwal],
    );
  }

  static async lepasJadwalMember(client: PoolClient, idMember: number): Promise<void> {
    await client.query(
      `UPDATE jadwal_lapangan SET id_member = NULL, status = 'kosong' WHERE id_member = $1`,
      [idMember],
    );
  }

  static async ambilJadwalMingguan(db: Pool, weekStart: string, weekEnd: string) {
      const [lapanganRes, sesiRes, jadwalRes, pendingRes, bookedRes, membersRes, memberPayRes] =
        await Promise.all([
          db.query('SELECT id_lapangan, kode, nama_lapangan FROM lapangan WHERE aktif = 1 ORDER BY id_lapangan ASC'),
          db.query('SELECT id_sesi, nama_sesi, durasi_jam::float8 AS durasi_jam FROM sesi ORDER BY jam_mulai ASC'),
          db.query(
            `SELECT j.id_jadwal, j.id_lapangan, l.nama_lapangan, j.id_sesi, s.nama_sesi,
                    s.durasi_jam::float8 AS durasi_jam,
                    j.hari, j.id_member, j.status, j.catatan,
                    m.nama_member, m.nama_penanggung_jawab, m.kontak AS member_kontak, m.status AS member_status
             FROM jadwal_lapangan j
             JOIN lapangan l ON l.id_lapangan = j.id_lapangan AND l.aktif = 1
             JOIN sesi s ON s.id_sesi = j.id_sesi
             LEFT JOIN member m ON m.id_member = j.id_member`,
          ),
          db.query(
            `SELECT id_pembayaran, id_jadwal, TO_CHAR(tanggal_main, 'YYYY-MM-DD') AS tanggal_main,
                    nama_pemesan, no_whatsapp, order_id, kedaluwarsa_pada
             FROM pembayaran
             WHERE status = 'pending' AND tanggal_main BETWEEN $1 AND $2`,
            [weekStart, weekEnd],
          ),
          db.query(
            `SELECT pm.id_pemesanan, pm.kode_pemesanan, pm.id_jadwal,
                    TO_CHAR(pm.tanggal_main, 'YYYY-MM-DD') AS tanggal_main,
                    pm.nama_pemesan, pm.no_whatsapp, pm.status_pesanan, pm.status_pembayaran,
                    pb.nominal::float8 AS nominal
             FROM pesanan pm
             JOIN pembayaran pb ON pb.id_pembayaran = pm.id_pembayaran
             WHERE pm.status_pesanan = 'aktif' AND pm.tanggal_main BETWEEN $1 AND $2`,
            [weekStart, weekEnd],
          ),
          db.query(
            `SELECT id_member, nama_member, status FROM member WHERE status = 'aktif' ORDER BY nama_member ASC`,
          ),
          db.query(
            `SELECT DISTINCT ON (id_member) id_member, status, metode_bayar
             FROM pembayaran_member
             ORDER BY id_member, periode DESC, id_pembayaran_member DESC`,
          ),
        ]);

      const datesByHari: Record<string, string> = {};
      DAYS_ORDER.forEach((hari, idx) => {
        datesByHari[hari] = tambahHari(weekStart, idx);
      });

      const pendingMap = new Map<string, (typeof pendingRes.rows)[number]>();
      for (const p of pendingRes.rows) {
        pendingMap.set(`${p.id_jadwal}:${p.tanggal_main}`, p);
      }

      const bookedMap = new Map<string, (typeof bookedRes.rows)[number]>();
      for (const b of bookedRes.rows) {
        bookedMap.set(`${b.id_jadwal}:${b.tanggal_main}`, b);
      }

      const memberPayMap = new Map<number, (typeof memberPayRes.rows)[number]>();
      for (const mp of memberPayRes.rows) {
        memberPayMap.set(mp.id_member, mp);
      }

      const slots = jadwalRes.rows.map((row) => {
        const tanggalMain = datesByHari[row.hari];
        const key = `${row.id_jadwal}:${tanggalMain}`;
        const booked = bookedMap.get(key);
        const pending = pendingMap.get(key);

        let displayStatus: 'tersedia' | 'terisi_member' | 'terisi_visit' | 'menunggu_pembayaran' =
          'tersedia';
        let labelNama = 'SLOT';
        let labelKeterangan = 'Tersedia';

        if (row.status === 'terisi_member' && row.nama_member && row.member_status === 'aktif') {
          displayStatus = 'terisi_member';
          labelNama = row.nama_member;
          labelKeterangan = 'Member';
        } else if (booked) {
          displayStatus = 'terisi_visit';
          labelNama = String(booked.nama_pemesan || 'VISIT').trim().toUpperCase();
          labelKeterangan = 'Visit';
        } else if (pending) {
          displayStatus = 'menunggu_pembayaran';
          labelNama = 'MENUNGGU';
          labelKeterangan = 'Pembayaran';
        }

        return {
          id_jadwal: row.id_jadwal,
          id_lapangan: row.id_lapangan,
          nama_lapangan: row.nama_lapangan,
          id_sesi: row.id_sesi,
          nama_sesi: row.nama_sesi,
          durasi_jam: row.durasi_jam,
          hari: row.hari,
          tanggal_main: tanggalMain,
          id_member: row.id_member,
          nama_member: row.nama_member,
          catatan: row.catatan,
          display_status: displayStatus,
          label_nama: labelNama,
          label_keterangan: labelKeterangan,
          member_detail:
            displayStatus === 'terisi_member' && row.id_member
              ? {
                  nama_penanggung_jawab: row.nama_penanggung_jawab ?? row.nama_member,
                  kontak: row.member_kontak ?? '-',
                  status_pembayaran: memberPayMap.get(row.id_member)?.status ?? 'belum_membayar',
                  metode_bayar: memberPayMap.get(row.id_member)?.metode_bayar ?? null,
                }
              : null,
          pemesanan: booked
            ? {
                id_pemesanan: booked.id_pemesanan,
                kode_pemesanan: booked.kode_pemesanan,
                nama_pemesan: booked.nama_pemesan,
                no_whatsapp: booked.no_whatsapp,
                tanggal_main: booked.tanggal_main,
                durasi_jam: row.durasi_jam,
                nominal: booked.nominal,
                status_pembayaran: 'Lunas',
                status_pesanan: 'Aktif',
                metode: 'QRIS',
              }
            : null,
          pembayaran_pending: pending
            ? {
                id_pembayaran: pending.id_pembayaran,
                order_id: pending.order_id,
                nama_pemesan: pending.nama_pemesan,
                no_whatsapp: pending.no_whatsapp,
                kedaluwarsa_pada: pending.kedaluwarsa_pada,
              }
            : null,
        };
      });

      return { weekStart, weekEnd, lapangan: lapanganRes.rows, sesi: sesiRes.rows, members: membersRes.rows, slots };
  }

  static async simpanJadwal(
    client: PoolClient,
    data: { idJadwal: number; status: string; idMember: number | null; catatan: string | null },
  ): Promise<Record<string, any>> {
    const res = await client.query(
      `UPDATE jadwal_lapangan SET status = $1, id_member = $2, catatan = $3
       WHERE id_jadwal = $4 RETURNING id_jadwal, status, id_member, catatan`,
      [data.status, data.idMember, data.catatan, data.idJadwal],
    );
    return res.rows[0];
  }

static periksaKetersediaanSesi(input: {
  jadwalStatus: string;
  adaPesananAktif: boolean;
  adaTahananPembayaran: boolean;
}): string | null {
  if (input.jadwalStatus === 'terisi_member') {
    return 'Jadwal ini digunakan member tetap.';
  }
  if (input.adaPesananAktif) {
    return 'Slot sudah terisi oleh pemesan lain.';
  }
  if (input.adaTahananPembayaran) {
    return 'Slot sedang dalam proses pembayaran oleh pengunjung lain.';
  }
  return null;
}

static tahanSesi(input: {
  jadwalStatus: string;
  adaPesananAktif: boolean;
  adaTahananPembayaran: boolean;
}): string | null {
  return JadwalLapangan.periksaKetersediaanSesi(input);
}

static async lepasSesi(
  client: PaymentQueryExecutor,
  idPembayaran: number,
): Promise<boolean> {
  const result = await client.query<{ status: string }>(
    `SELECT status FROM pembayaran WHERE id_pembayaran = $1`,
    [idPembayaran],
  );
  return Boolean(result.rows[0] && result.rows[0].status !== 'pending');
}
}
