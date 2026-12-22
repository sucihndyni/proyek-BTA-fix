import {
  raw,
  Router,
  type ErrorRequestHandler,
  type Request,
  type Response,
  type NextFunction,
} from 'express';
import { randomUUID } from 'node:crypto';
import { mkdir, readFile, unlink, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Pool, PoolClient } from 'pg';
import { pool } from '../db.js';
import { ErrorBisnis } from '../model/ErrorBisnis.js';
import { JadwalLapangan } from '../model/JadwalLapangan.js';
import { DataPembayaranTidakDitemukan } from '../model/PembayaranMember.js';
export { selectRecentMemberPaymentHistory } from '../model/PembayaranMember.js';
import { Sistem, formatMonthYearFromIso, pesanPengingat } from '../model/Sistem.js';
import { verifyAdminPassword } from '../admin/password.js';
import {
  calculateMemberMonthlyDues,
  getCurrentJakartaPeriod,
  getWeeklySessionCount,
} from '../admin/memberDues.js';
import { syncExpiredPendingPaymentsWithGateway } from './public.js';
import {
  ADMIN_COOKIE_NAME,
  ADMIN_COOKIE_PATH,
  ADMIN_SESSION_TTL_SECONDS,
  createAdminSessionToken,
  isAdminSessionConfigured,
  readAdminCookie,
  verifyAdminSessionToken,
  type AdminIdentity,
} from '../admin/session.js';

interface AdminRecord extends AdminIdentity {
  password_hash?: string;
  aktif?: number;
}

interface AdminQueryResult {
  rows: AdminRecord[];
}

export type AdminQuery = (
  text: string,
  values?: unknown[],
) => Promise<AdminQueryResult>;

const databaseQuery: AdminQuery = (text, values) =>
  pool.query<AdminRecord>(text, values);

declare global {
  namespace Express {
    interface Request {
      admin?: AdminIdentity;
    }
  }
}


const MEMBER_PAYMENT_PROOF_MAX_BYTES = 5 * 1024 * 1024;
const MEMBER_PAYMENT_PROOF_DIRECTORY = fileURLToPath(
  new URL('../../uploads/member-payment-proofs/', import.meta.url),
);
const MEMBER_PAYMENT_PROOF_REFERENCE_PREFIX = 'bta-upload:';

type MemberPaymentProofFormat = {
  extension: 'png' | 'jpg';
  mimeType: 'image/png' | 'image/jpeg';
};

export function validateMemberPaymentProof(
  contentType: string,
  file: Uint8Array,
): MemberPaymentProofFormat | null {
  if (file.byteLength === 0 || file.byteLength > MEMBER_PAYMENT_PROOF_MAX_BYTES) {
    return null;
  }

  const normalizedType = contentType.split(';', 1)[0].trim().toLowerCase();
  const isPng =
    normalizedType === 'image/png' &&
    file.byteLength >= 8 &&
    Buffer.from(file.subarray(0, 8)).equals(
      Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    );
  if (isPng) return { extension: 'png', mimeType: 'image/png' };

  const isJpeg =
    normalizedType === 'image/jpeg' &&
    file.byteLength >= 3 &&
    file[0] === 0xff &&
    file[1] === 0xd8 &&
    file[2] === 0xff;
  if (isJpeg) return { extension: 'jpg', mimeType: 'image/jpeg' };
  return null;
}

function getStoredMemberPaymentProofFilename(reference: string | null): string | null {
  const match = /^bta-upload:(proof-[a-f0-9-]{36}\.(?:png|jpg))$/i.exec(
    reference ?? '',
  );
  return match?.[1] ?? null;
}

async function removeStoredMemberPaymentProof(reference: string | null): Promise<void> {
  const filename = getStoredMemberPaymentProofFilename(reference);
  if (!filename) return;

  try {
    await unlink(join(MEMBER_PAYMENT_PROOF_DIRECTORY, filename));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') {
      console.warn('Gagal menghapus bukti pembayaran member lama:', error);
    }
  }
}

const memberPaymentProofBodyErrorHandler: ErrorRequestHandler = (
  error,
  _request,
  response,
  next,
) => {
  if ((error as { type?: string })?.type === 'entity.too.large') {
    response.status(413).json({
      error: 'Ukuran bukti pembayaran maksimal 5 MiB.',
    });
    return;
  }
  next(error);
};

const BULAN_ID = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

function addDaysIso(dateStr: string, days: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  return dt.toISOString().slice(0, 10);
}

function getTodayIso(): string {
  // Gunakan zona waktu WIB (UTC+7)
  const now = new Date(Date.now() + 7 * 60 * 60 * 1000);
  return now.toISOString().slice(0, 10);
}

function getCurrentMondayIso(): string {
  const todayIso = getTodayIso();
  const [year, month, day] = todayIso.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  const jsDay = date.getUTCDay();
  date.setUTCDate(date.getUTCDate() - (jsDay === 0 ? 6 : jsDay - 1));
  return date.toISOString().slice(0, 10);
}

function getHariFromDateStr(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  const map = ['minggu', 'senin', 'selasa', 'rabu', 'kamis', 'jumat', 'sabtu'];
  return map[dt.getUTCDay()];
}

export function konfirmasiNonaktifkanMember<T>(member: T): T {
  return member;
}

function setSessionCookie(response: Response, token: string): void {
  response.cookie(ADMIN_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    path: ADMIN_COOKIE_PATH,
    maxAge: ADMIN_SESSION_TTL_SECONDS * 1000,
  });
}

function clearSessionCookie(response: Response): void {
  response.clearCookie(ADMIN_COOKIE_NAME, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    path: ADMIN_COOKIE_PATH,
  });
}

function createRequireAdmin(query: AdminQuery) {
  return async (request: Request, response: Response, next: NextFunction) => {
    if (!isAdminSessionConfigured()) {
      response.status(503).json({
        error: 'Autentikasi administrator belum dikonfigurasi.',
      });
      return;
    }

    const token = readAdminCookie(request.headers.cookie);
    const session = token ? verifyAdminSessionToken(token) : null;
    if (!session) {
      response.status(401).json({ error: 'Sesi administrator tidak valid.' });
      return;
    }

    try {
      const result = await query(
        `SELECT id_admin, nama_lengkap, username
         FROM administrator
         WHERE id_admin = $1 AND aktif = 1`,
        [session.id_admin],
      );
      const admin = result.rows[0];
      if (!admin) {
        clearSessionCookie(response);
        response.status(401).json({ error: 'Sesi administrator tidak valid.' });
        return;
      }

      request.admin = {
        id_admin: admin.id_admin,
        nama_lengkap: admin.nama_lengkap,
        username: admin.username,
      };
      next();
    } catch (error) {
      console.error('Error memverifikasi sesi administrator:', error);
      response.status(503).json({
        error: 'Tidak dapat memverifikasi sesi administrator.',
      });
    }
  };
}

export function createAdminRouter(
  query: AdminQuery = databaseQuery,
  connectClient: () => Promise<PoolClient> = () => pool.connect(),
): Router {
  const router = Router();
  const requireAdmin = createRequireAdmin(query);

  router.post('/login', async (request, response) => {
    if (!isAdminSessionConfigured()) {
      response.status(503).json({
        error: 'Autentikasi administrator belum dikonfigurasi.',
      });
      return;
    }

    const username =
      typeof request.body?.username === 'string'
        ? request.body.username.trim()
        : '';
    const password =
      typeof request.body?.password === 'string'
        ? request.body.password
        : '';
    if (!username || !password) {
      response.status(401).json({ error: 'Username atau kata sandi tidak valid.' });
      return;
    }

    try {
      const result = await query(
        `SELECT id_admin, nama_lengkap, username, password_hash
         FROM administrator
         WHERE username = $1 AND aktif = 1
         LIMIT 1`,
        [username],
      );
      const admin = result.rows[0];
      const passwordMatches =
        admin?.password_hash !== undefined &&
        (await verifyAdminPassword(password, admin.password_hash));

      if (!admin || !passwordMatches) {
        response.status(401).json({
          error: 'Username atau kata sandi tidak valid.',
        });
        return;
      }

      const identity: AdminIdentity = {
        id_admin: admin.id_admin,
        nama_lengkap: admin.nama_lengkap,
        username: admin.username,
      };
      setSessionCookie(response, createAdminSessionToken(identity));
      response.json({ admin: identity });
    } catch (error) {
      console.error('Error login administrator:', error);
      response.status(503).json({
        error: 'Login tidak dapat diproses karena layanan database tidak tersedia.',
      });
    }
  });

  router.get('/session', requireAdmin, (request, response) => {
    response.json({ admin: request.admin });
  });

  router.post('/logout', (_request, response) => {
    clearSessionCookie(response);
    response.status(204).end();
  });

  router.use(requireAdmin);

  // GET /api/admin/dashboard
  router.get('/dashboard', async (_request, response) => {
    try {
      await Sistem.sinkronkanNotifikasi(pool);

      const todayIso = getTodayIso();
      const todayHari = getHariFromDateStr(todayIso);

      const [
        memberAktifRes,
        jadwalTodayRes,
        bookedTodayRes,
        paymentStatsRes,
        notifRes,
        notifCountRes,
      ] = await Promise.all([
        pool.query("SELECT COUNT(*)::int AS total FROM member WHERE status = 'aktif'"),
        pool.query(
          `SELECT j.id_jadwal, j.status, l.nama_lapangan, s.nama_sesi, m.status AS member_status
           FROM jadwal_lapangan j
           JOIN lapangan l ON l.id_lapangan = j.id_lapangan AND l.aktif = 1
           JOIN sesi s ON s.id_sesi = j.id_sesi
           LEFT JOIN member m ON m.id_member = j.id_member
           WHERE j.hari = $1
           ORDER BY s.jam_mulai ASC, l.id_lapangan ASC`,
          [todayHari],
        ),
        pool.query(
          `SELECT id_jadwal FROM pesanan WHERE tanggal_main = $1 AND status_pesanan = 'aktif'`,
          [todayIso],
        ),
        pool.query(
          `SELECT
             COUNT(*) FILTER (WHERE status = 'belum_membayar')::int AS belum_membayar,
             COUNT(*) FILTER (WHERE status = 'terlambat_membayar')::int AS terlambat_membayar
           FROM pembayaran_member`,
        ),
        pool.query(
          `SELECT DISTINCT ON (pm.id_pembayaran_member)
                  n.id_notifikasi, n.id_pembayaran_member, pm.status AS jenis, n.pesan,
                  TO_CHAR(pm.jatuh_tempo, 'YYYY-MM-DD') AS jatuh_tempo,
                  m.nama_member
           FROM notifikasi n
           JOIN pembayaran_member pm ON pm.id_pembayaran_member = n.id_pembayaran_member
           JOIN member m ON m.id_member = pm.id_member
           WHERE pm.status IN ('belum_membayar', 'terlambat_membayar')
           ORDER BY pm.id_pembayaran_member, n.id_notifikasi DESC`,
        ),
        pool.query(
          `SELECT COUNT(*)::int AS total
           FROM pembayaran_member
           WHERE status IN ('belum_membayar', 'terlambat_membayar')`,
        ),
      ]);

      const bookedSet = new Set(bookedTodayRes.rows.map((r) => r.id_jadwal));
      const jadwalHariIni = jadwalTodayRes.rows.map((row) => {
        const occupied =
          (row.status === 'terisi_member' && row.member_status === 'aktif') ||
          bookedSet.has(row.id_jadwal);
        return {
          id_jadwal: row.id_jadwal,
          nama_lapangan: row.nama_lapangan,
          nama_sesi: row.nama_sesi,
          status: occupied ? ('Terisi' as const) : ('Tersedia' as const),
        };
      });

      const slotTerisiHariIni = jadwalHariIni.filter((j) => j.status === 'Terisi').length;

      response.json({
        tanggal_hari_ini: todayIso,
        statistik: {
          member_aktif: memberAktifRes.rows[0]?.total ?? 0,
          slot_terisi_hari_ini: slotTerisiHariIni,
          total_slot_hari_ini: jadwalHariIni.length,
          belum_membayar: paymentStatsRes.rows[0]?.belum_membayar ?? 0,
          terlambat_membayar: paymentStatsRes.rows[0]?.terlambat_membayar ?? 0,
        },
        jadwal_hari_ini: jadwalHariIni,
        notifikasi_pengingat: notifRes.rows,
        total_notifikasi: notifCountRes.rows[0]?.total ?? 0,
      });
    } catch (error) {
      console.error('Error GET /api/admin/dashboard:', error);
      response.status(500).json({ error: 'Gagal memuat ringkasan dashboard.' });
    }
  });

  // GET /api/admin/notifications/count
  router.get('/notifications/count', async (_request, response) => {
    try {
      await Sistem.sinkronkanNotifikasi(pool);
      const countRes = await pool.query(
        `SELECT COUNT(*)::int AS total
         FROM pembayaran_member
         WHERE status IN ('belum_membayar', 'terlambat_membayar')`,
      );
      response.json({ count: countRes.rows[0]?.total ?? 0 });
    } catch (error) {
      console.error('Error GET /api/admin/notifications/count:', error);
      response.status(500).json({ error: 'Gagal memuat jumlah notifikasi.' });
    }
  });

  // GET /api/admin/notifikasi
  router.get('/notifikasi', async (_request, response) => {
    try {
      await Sistem.lihatNotifikasi(pool, (items) => {
        response.json({ items });
      });
    } catch (error) {
      console.error('Error GET /api/admin/notifikasi:', error);
      response.status(500).json({ error: 'Gagal memuat daftar notifikasi.' });
    }
  });

  // GET /api/admin/members
  router.get('/members/duplicate-check', async (request, response) => {
    const namaMember = typeof request.query.nama_member === 'string' ? request.query.nama_member.trim() : '';
    const kontak = typeof request.query.kontak === 'string' ? request.query.kontak.replace(/\D/g, '') : '';
    const excludeId = Number(request.query.exclude_id) || 0;
    try {
      const result = await pool.query(
        `SELECT
           EXISTS (
             SELECT 1 FROM member
             WHERE LOWER(TRIM(nama_member)) = LOWER($1) AND id_member <> $3
           ) AS nama_member,
           EXISTS (
             SELECT 1 FROM member
             WHERE REGEXP_REPLACE(kontak, '[^0-9]', '', 'g') = $2 AND id_member <> $3
           ) AS kontak`,
        [namaMember, kontak, excludeId],
      );
      response.json({ duplicate_fields: result.rows[0] });
    } catch (error) {
      console.error('Error GET /api/admin/members/duplicate-check:', error);
      response.status(500).json({ error: 'Gagal memeriksa duplikasi data member.' });
    }
  });

  router.get('/members', async (request, response) => {
    const q = typeof request.query.q === 'string' ? request.query.q.trim() : '';
    try {
      const [lapanganRes, sesiRes, allJadwalRes] = await Promise.all([
        pool.query('SELECT id_lapangan, kode, nama_lapangan FROM lapangan WHERE aktif = 1 ORDER BY id_lapangan ASC'),
        pool.query('SELECT id_sesi, nama_sesi, durasi_jam::float8 AS durasi_jam FROM sesi ORDER BY jam_mulai ASC'),
        pool.query(
            `SELECT j.id_jadwal, j.id_lapangan, l.nama_lapangan, j.id_sesi, s.nama_sesi,
                    j.hari, j.id_member, j.status
             FROM jadwal_lapangan j
             JOIN lapangan l ON l.id_lapangan = j.id_lapangan AND l.aktif = 1
             JOIN sesi s ON s.id_sesi = j.id_sesi
             ORDER BY l.id_lapangan ASC,
                      CASE j.hari
                        WHEN 'senin' THEN 1 WHEN 'selasa' THEN 2 WHEN 'rabu' THEN 3
                        WHEN 'kamis' THEN 4 WHEN 'jumat' THEN 5 WHEN 'sabtu' THEN 6 ELSE 7
                      END,
                      s.jam_mulai ASC`,
          ),
      ]);

      const kirim = (members: Record<string, any>[]) => {
        response.json({
          members,
          lapangan: lapanganRes.rows,
          sesi: sesiRes.rows,
          jadwal_options: allJadwalRes.rows,
        });
      };
      if (q) await Sistem.cariMember(pool, q, kirim);
      else await Sistem.lihatDataMember(pool, kirim);
    } catch (error) {
      console.error('Error GET /api/admin/members:', error);
      response.status(500).json({ error: 'Gagal memuat daftar member.' });
    }
  });

  // POST /api/admin/members
  router.post('/members', async (request, response) => {
    try {
      await Sistem.simpanDataMember(connectClient, request.body ?? {}, (member) => {
        response.status(201).json({ member });
      });
    } catch (error) {
      if (error instanceof ErrorBisnis) {
        response.status(error.status).json(error.body);
        return;
      }
      console.error('Error POST /api/admin/members:', error);
      response.status(500).json({ error: 'Gagal menambahkan member baru.' });
    }
  });

  // PUT /api/admin/members/:id
  router.put('/members/:id', async (request, response) => {
    const idMember = Number(request.params.id);
    if (!Number.isInteger(idMember) || idMember <= 0) {
      response.status(400).json({ error: 'ID member tidak valid.' });
      return;
    }

    const {
      nama_member,
      jenis_member,
      nama_penanggung_jawab,
      kontak,
      tanggal_bergabung,
      iuran_bulanan,
      jadwal_ids,
    } = request.body ?? {};

    if (
      !nama_member?.trim() ||
      !jenis_member ||
      !nama_penanggung_jawab?.trim() ||
      !kontak?.trim() ||
      !tanggal_bergabung ||
      iuran_bulanan === undefined ||
      Number(iuran_bulanan) < 0
    ) {
      response.status(400).json({ error: 'Lengkapi seluruh data wajib member dengan benar.' });
      return;
    }

    const slotIds: number[] = Array.isArray(jadwal_ids)
      ? Array.from(new Set(jadwal_ids.map(Number).filter((n) => Number.isInteger(n) && n > 0)))
      : [];

    const client = await connectClient();
    try {
      await client.query('BEGIN');

      const existingRes = await client.query('SELECT id_member FROM member WHERE id_member = $1', [
        idMember,
      ]);
      if (existingRes.rows.length === 0) {
        await client.query('ROLLBACK');
        response.status(404).json({ error: 'Member tidak ditemukan.' });
        return;
      }

      const normalizedContact = kontak.replace(/\D/g, '');
      const dupRes = await client.query(
        `SELECT id_member, nama_member, kontak FROM member
         WHERE (LOWER(TRIM(nama_member)) = LOWER($1)
            OR REGEXP_REPLACE(kontak, '[^0-9]', '', 'g') = $2)
           AND id_member <> $3`,
        [nama_member.trim(), normalizedContact, idMember],
      );
      if (!Sistem.periksaKeunikanData(nama_member, kontak, dupRes.rows)) {
        await client.query('ROLLBACK');
        response.status(409).json({
          error: 'Nama member atau nomor kontak sudah digunakan oleh member lain.',
          duplicate_fields: {
            nama_member: dupRes.rows.some(
              (member) => member.nama_member?.trim().toLowerCase() === nama_member.trim().toLowerCase(),
            ),
            kontak: dupRes.rows.some(
              (member) => member.kontak?.replace(/\D/g, '') === normalizedContact,
            ),
          },
        });
        return;
      }

      if (slotIds.length > 0) {
        const conflictJadwal = await client.query(
          `SELECT id_jadwal FROM jadwal_lapangan
           WHERE id_jadwal = ANY($1::int[])
             AND status = 'terisi_member'
             AND (id_member IS NULL OR id_member <> $2)`,
          [slotIds, idMember],
        );
        if (conflictJadwal.rows.length > 0) {
          await client.query('ROLLBACK');
          response.status(409).json({
            error: 'Salah satu jadwal yang dipilih sudah ditempati member lain.',
          });
          return;
        }
      }

      let scheduleDays: string[] = [];
      if (slotIds.length > 0) {
        const selectedJadwalRes = await client.query<{ hari: string }>(
          'SELECT hari FROM jadwal_lapangan WHERE id_jadwal = ANY($1::int[])',
          [slotIds],
        );
        if (selectedJadwalRes.rows.length !== slotIds.length) {
          await client.query('ROLLBACK');
          response.status(400).json({ error: 'Salah satu jadwal yang dipilih tidak ditemukan.' });
          return;
        }
        scheduleDays = selectedJadwalRes.rows.map((slot) => slot.hari);
      }
      const feePeriod = getCurrentJakartaPeriod();
      const nominalIuran = calculateMemberMonthlyDues(scheduleDays);

      const updateRes = await client.query(
        `UPDATE member
         SET nama_member = $1,
             jenis_member = $2,
             nama_penanggung_jawab = $3,
             kontak = $4,
             tanggal_bergabung = $5,
             iuran_bulanan = $6
         WHERE id_member = $7
         RETURNING id_member, nama_member, jenis_member, nama_penanggung_jawab, kontak,
                   TO_CHAR(tanggal_bergabung, 'YYYY-MM-DD') AS tanggal_bergabung,
                   iuran_bulanan::float8 AS iuran_bulanan, status`,
        [
          nama_member.trim(),
          jenis_member,
          nama_penanggung_jawab.trim(),
          kontak.trim(),
          tanggal_bergabung,
          nominalIuran,
          idMember,
        ],
      );

      // Lepas jadwal lama member lalu pasang jadwal baru
      await client.query(
        `UPDATE jadwal_lapangan SET id_member = NULL, status = 'kosong' WHERE id_member = $1`,
        [idMember],
      );

      if (slotIds.length > 0) {
        await client.query(
          `UPDATE jadwal_lapangan SET id_member = $1, status = 'terisi_member' WHERE id_jadwal = ANY($2::int[])`,
          [idMember, slotIds],
        );
      }

      await client.query(
        `UPDATE pembayaran_member
         SET nominal = $1
         WHERE id_member = $2 AND periode = $3
           AND status IN ('belum_membayar', 'terlambat_membayar')`,
        [nominalIuran, idMember, feePeriod],
      );

      await client.query('COMMIT');
      response.json({ member: updateRes.rows[0] });
    } catch (error) {
      await client.query('ROLLBACK');
      const databaseError = error as { code?: string; constraint?: string };
      if (
        databaseError.code === '23505' &&
        (databaseError.constraint === 'member_nama_member_key' ||
          databaseError.constraint === 'member_kontak_key')
      ) {
        response.status(409).json({
          error: 'Nama member atau nomor kontak sudah digunakan oleh member lain.',
          duplicate_fields: {
            nama_member: databaseError.constraint === 'member_nama_member_key',
            kontak: databaseError.constraint === 'member_kontak_key',
          },
        });
        return;
      }
      console.error('Error PUT /api/admin/members/:id:', error);
      response.status(500).json({ error: 'Gagal memperbarui data member.' });
    } finally {
      client.release();
    }
  });

  // PATCH /api/admin/members/:id/status
  router.patch('/members/:id/status', async (request, response) => {
    const idMember = Number(request.params.id);
    const status = request.body?.status;
    if (!Number.isInteger(idMember) || idMember <= 0 || !['aktif', 'nonaktif'].includes(status)) {
      response.status(400).json({ error: 'Parameter status member tidak valid.' });
      return;
    }

    try {
      if (status === 'aktif') await Sistem.aktifkanMember(connectClient, idMember);
      else await Sistem.nonaktifkanMember(connectClient, idMember);
      response.json({ member: { id_member: idMember, status } });
    } catch (error) {
      if (error instanceof ErrorBisnis) {
        response.status(error.status).json(error.body);
        return;
      }
      console.error('Error PATCH /api/admin/members/:id/status:', error);
      response.status(500).json({ error: 'Gagal mengubah status member.' });
    }
  });

  // GET /api/admin/jadwal?weekStart=YYYY-MM-DD
  router.get('/jadwal', async (request, response) => {
    const weekStart =
      typeof request.query.weekStart === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(request.query.weekStart)
        ? request.query.weekStart
        : getCurrentMondayIso();
    const weekEnd = addDaysIso(weekStart, 6);

    try {
      await syncExpiredPendingPaymentsWithGateway();

      response.json(await Sistem.lihatJadwalPenyewaan(pool, weekStart, weekEnd));
    } catch (error) {
      console.error('Error GET /api/admin/jadwal:', error);
      response.status(500).json({ error: 'Gagal memuat jadwal penyewaan lapangan.' });
    }
  });

  // PUT /api/admin/jadwal/:idJadwal — tambah/ubah/kosongkan slot jadwal member
  router.put('/jadwal/:idJadwal', async (request, response) => {
    const idJadwal = Number(request.params.idJadwal);
    const { status, id_member, catatan, tanggal_main } = request.body ?? {};
    if (!Number.isInteger(idJadwal) || idJadwal <= 0 || !['kosong', 'terisi_member'].includes(status)) {
      response.status(400).json({ error: 'Data slot jadwal tidak valid.' });
      return;
    }

    if (
      status === 'terisi_member' &&
      (!Sistem.periksaKelengkapanData({ id_member }) ||
        !id_member ||
        !Number.isInteger(Number(id_member)))
    ) {
      response.status(400).json({ error: 'Pilih member pengguna slot terlebih dahulu.' });
      return;
    }

    try {
      await syncExpiredPendingPaymentsWithGateway();
      const jadwal = await Sistem.simpanSlot(() => pool.connect(), {
        idJadwal,
        status,
        idMember: status === 'terisi_member' ? Number(id_member) : null,
        catatan: typeof catatan === 'string' && catatan.trim() ? catatan.trim() : null,
        tanggalMain: tanggal_main,
      });
      response.json({ jadwal });
    } catch (error) {
      if (error instanceof ErrorBisnis) {
        response.status(error.status).json(error.body);
        return;
      }
      console.error('Error PUT /api/admin/jadwal/:idJadwal:', error);
      response.status(500).json({ error: 'Gagal menyimpan perubahan slot jadwal.' });
    }
  });

  // POST /api/admin/pesanan/:idpesanan/batalkan
  router.post('/pemesanan/:idpesanan/batalkan', async (request, response) => {
    const idpesanan = Number(request.params.idpesanan);
    const catatanPembatalan =
      typeof request.body?.catatan_pembatalan === 'string'
        ? request.body.catatan_pembatalan.trim()
        : '';

    if (!Number.isInteger(idpesanan) || idpesanan <= 0) {
      response.status(400).json({ error: 'ID pesanan tidak valid.' });
      return;
    }

    try {
      const pemesanan = await Sistem.batalkanPesanan(pool, idpesanan, catatanPembatalan);
      if (!pemesanan) {
        response.status(404).json({ error: 'pesanan aktif tidak ditemukan.' });
        return;
      }
      response.json({ pemesanan });
    } catch (error) {
      console.error('Error POST /api/admin/pemesanan/:idpesanan/batalkan:', error);
      response.status(500).json({ error: 'Gagal membatalkan pemesanan.' });
    }
  });

  // GET /api/admin/pembayaran-member/:id/bukti — bukti privat untuk transaksi member
  router.get('/pembayaran-member/:id/bukti', async (request, response) => {
    const idPembayaranMember = Number(request.params.id);
    if (!Number.isInteger(idPembayaranMember) || idPembayaranMember <= 0) {
      response.status(400).json({ error: 'ID pembayaran member tidak valid.' });
      return;
    }

    try {
      const result = await pool.query<{ bukti_pembayaran: string | null }>(
        `SELECT bukti_pembayaran
         FROM pembayaran_member
         WHERE id_pembayaran_member = $1`,
        [idPembayaranMember],
      );
      const filename = getStoredMemberPaymentProofFilename(
        result.rows[0]?.bukti_pembayaran ?? null,
      );
      if (!filename) {
        response.status(404).json({ error: 'Bukti gambar pembayaran tidak ditemukan.' });
        return;
      }

      const image = await readFile(join(MEMBER_PAYMENT_PROOF_DIRECTORY, filename));
      const mimeType = filename.endsWith('.png') ? 'image/png' : 'image/jpeg';
      response.setHeader('Cache-Control', 'private, no-store');
      response.setHeader('X-Content-Type-Options', 'nosniff');
      response.setHeader('Content-Disposition', `inline; filename="${filename}"`);
      response.type(mimeType).send(image);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
        response.status(404).json({ error: 'File bukti pembayaran tidak tersedia.' });
        return;
      }
      console.error('Error GET /api/admin/pembayaran-member/:id/bukti:', error);
      response.status(500).json({ error: 'Gagal membuka bukti pembayaran member.' });
    }
  });

  // PUT /api/admin/pembayaran-member/:id/bukti — validasi dan simpan gambar bukti
  router.put(
    '/pembayaran-member/:id/bukti',
    raw({ type: '*/*', limit: MEMBER_PAYMENT_PROOF_MAX_BYTES }),
    async (request: Request, response: Response) => {
      const idPembayaranMember = Number(request.params.id);
      if (!Number.isInteger(idPembayaranMember) || idPembayaranMember <= 0) {
        response.status(400).json({ error: 'ID pembayaran member tidak valid.' });
        return;
      }

      if (!Buffer.isBuffer(request.body)) {
        response.status(400).json({ error: 'File bukti pembayaran harus disertakan.' });
        return;
      }

      const format = validateMemberPaymentProof(
        request.get('content-type') ?? '',
        request.body,
      );
      if (!format) {
        response.status(415).json({
          error: 'File harus berupa gambar JPG, JPEG, atau PNG berukuran maksimal 5 MiB.',
        });
        return;
      }

      let filename: string | null = null;
      try {
        const existing = await pool.query<{ bukti_pembayaran: string | null }>(
          `SELECT bukti_pembayaran
           FROM pembayaran_member
           WHERE id_pembayaran_member = $1`,
          [idPembayaranMember],
        );
        if (existing.rows.length === 0) {
          response.status(404).json({ error: 'Data pembayaran member tidak ditemukan.' });
          return;
        }

        filename = `proof-${randomUUID()}.${format.extension}`;
        const reference = `${MEMBER_PAYMENT_PROOF_REFERENCE_PREFIX}${filename}`;
        await mkdir(MEMBER_PAYMENT_PROOF_DIRECTORY, { recursive: true });
        await writeFile(
          join(MEMBER_PAYMENT_PROOF_DIRECTORY, filename),
          request.body,
          { flag: 'wx', mode: 0o600 },
        );

        const updated = await pool.query(
          `UPDATE pembayaran_member
           SET bukti_pembayaran = $1
           WHERE id_pembayaran_member = $2
           RETURNING id_pembayaran_member, bukti_pembayaran`,
          [reference, idPembayaranMember],
        );
        if (updated.rows.length === 0) {
          await unlink(join(MEMBER_PAYMENT_PROOF_DIRECTORY, filename));
          response.status(404).json({ error: 'Data pembayaran member tidak ditemukan.' });
          return;
        }

        await removeStoredMemberPaymentProof(
          existing.rows[0].bukti_pembayaran ?? null,
        );
        response.json({ bukti_pembayaran: reference });
      } catch (error) {
        if (filename) {
          await removeStoredMemberPaymentProof(
            `${MEMBER_PAYMENT_PROOF_REFERENCE_PREFIX}${filename}`,
          );
        }
        console.error('Error PUT /api/admin/pembayaran-member/:id/bukti:', error);
        response.status(500).json({ error: 'Gagal menyimpan bukti pembayaran member.' });
      }
    },
    memberPaymentProofBodyErrorHandler,
  );

  // GET /api/admin/pembayaran-member
  router.get('/pembayaran-member', async (request, response) => {
    const q = typeof request.query.q === 'string' ? request.query.q.trim() : '';
    const statusFilter =
      typeof request.query.status === 'string' ? request.query.status.trim() : '';
    const periodeFilter =
      typeof request.query.periode === 'string' ? request.query.periode.trim() : '';

    try {
      const periodesRes = await pool.query(
        `SELECT DISTINCT TO_CHAR(periode, 'YYYY-MM-DD') AS periode
         FROM pembayaran_member
         ORDER BY periode DESC`,
      );

      const summaryWhereSql = periodeFilter && /^\d{4}-\d{2}-\d{2}$/.test(periodeFilter) ? 'WHERE periode = $1' : '';
      const summaryParams = periodeFilter && /^\d{4}-\d{2}-\d{2}$/.test(periodeFilter) ? [periodeFilter] : [];

      const summaryRes = await pool.query(
          `SELECT
             COUNT(*) FILTER (WHERE status = 'sudah_membayar')::int AS sudah_membayar,
             COUNT(*) FILTER (WHERE status = 'belum_membayar')::int AS belum_membayar,
             COUNT(*) FILTER (WHERE status = 'terlambat_membayar')::int AS terlambat_membayar
           FROM pembayaran_member
           ${summaryWhereSql}`,
          summaryParams,
        );
      await Sistem.lihatPembayaranMember(
        pool,
        { q, status: statusFilter, periode: periodeFilter },
        (items) => {
          response.json({
            summary: summaryRes.rows[0] || {
              sudah_membayar: 0,
              belum_membayar: 0,
              terlambat_membayar: 0,
            },
            periodes: periodesRes.rows.map((r) => r.periode),
            items,
          });
        },
      );
    } catch (error) {
      console.error('Error GET /api/admin/pembayaran-member:', error);
      response.status(500).json({ error: 'Gagal memuat data pembayaran member.' });
    }
  });

  // PUT /api/admin/pembayaran-member/:id
  router.put('/pembayaran-member/:id', async (request, response) => {
    const idPembayaranMember = Number(request.params.id);
    const { status, tanggal_bayar, metode_bayar, bukti_pembayaran, catatan } = request.body ?? {};

    if (
      !Number.isInteger(idPembayaranMember) ||
      idPembayaranMember <= 0 ||
      !['sudah_membayar', 'belum_membayar', 'terlambat_membayar'].includes(status)
    ) {
      response.status(400).json({ error: 'Status pembayaran member tidak valid.' });
      return;
    }

    if (status === 'sudah_membayar' && !tanggal_bayar) {
      response.status(400).json({ error: 'Tanggal bayar wajib diisi jika status Sudah Membayar.' });
      return;
    }

    if (metode_bayar && !['qris', 'transfer', 'tunai'].includes(metode_bayar)) {
      response.status(400).json({ error: 'Metode bayar tidak valid.' });
      return;
    }

    try {
      await Sistem.simpanStatusPembayaran(pool, idPembayaranMember, {
        status,
        tanggal_bayar,
        metode_bayar,
        bukti_pembayaran,
        catatan,
        idAdmin: request.admin?.id_admin ?? null,
      });
      response.json({ pembayaran_member: { id_pembayaran_member: idPembayaranMember, status } });
    } catch (error) {
      if (error instanceof DataPembayaranTidakDitemukan) {
        response.status(404).json({ error: 'Data pembayaran member tidak ditemukan.' });
        return;
      }
      console.error('Error PUT /api/admin/pembayaran-member/:id:', error);
      response.status(500).json({ error: 'Gagal memperbarui status pembayaran member.' });
    }
  });

  return router;
}

export const adminRouter = createAdminRouter();
