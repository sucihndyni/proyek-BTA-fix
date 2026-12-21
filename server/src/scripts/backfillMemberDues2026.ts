import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { calculateMemberMonthlyDues } from '../admin/memberDues.js';
import { pool } from '../db.js';

const periods = ['2026-10-01', '2026-11-01', '2026-12-01'];
const dryRun = process.argv.includes('--dry-run');
const sql = await readFile(
  fileURLToPath(new URL('../../../database/member_dues_2026.sql', import.meta.url)),
  'utf8',
);

const client = await pool.connect();
try {
  const database = await client.query<{ database: string }>(
    'SELECT current_database() AS database',
  );
  if (database.rows[0]?.database !== 'belalang_tennis_academy') {
    throw new Error(
      `Database target tidak sesuai: ${database.rows[0]?.database ?? 'tidak diketahui'}`,
    );
  }

  await client.query('BEGIN');
  const sqlResults = await client.query(sql) as unknown as Array<{
    command: string;
    rowCount: number | null;
    rows: Array<{
      periode: string;
      status: string;
      nominal: string;
    }>;
  }>;
  const insertResult = sqlResults.find((result) => result.command === 'INSERT');
  const deleteResult = sqlResults.filter((result) => result.command === 'DELETE')[1];

  const incomplete = await client.query<{
    missing: string;
    duplicates: string;
    december_unsettled: string;
    december_unpaid: string;
    december_late: string;
    previous_dummy_unsettled: string;
    legacy_previous_unsettled: string;
  }>(`
    SELECT
      (SELECT COUNT(*) FROM member m CROSS JOIN UNNEST($1::date[]) p(periode)
       WHERE NOT EXISTS (
         SELECT 1 FROM pembayaran_member pm
         WHERE pm.id_member = m.id_member AND pm.periode = p.periode
       ))::text AS missing,
      (SELECT COUNT(*) FROM (
         SELECT id_member, periode FROM pembayaran_member
         WHERE periode = ANY($1::date[])
         GROUP BY id_member, periode HAVING COUNT(*) > 1
       ) duplicate_periods)::text AS duplicates,
      (SELECT COUNT(*) FROM pembayaran_member
       WHERE periode = DATE '2026-12-01'
         AND status IN ('belum_membayar', 'terlambat_membayar'))::text AS december_unsettled,
      (SELECT COUNT(*) FROM pembayaran_member
       WHERE periode = DATE '2026-12-01' AND status = 'belum_membayar')::text AS december_unpaid,
      (SELECT COUNT(*) FROM pembayaran_member
       WHERE periode = DATE '2026-12-01' AND status = 'terlambat_membayar')::text AS december_late,
      (SELECT COUNT(*) FROM pembayaran_member
       WHERE periode >= DATE '2026-10-01' AND periode < DATE '2026-12-01'
         AND catatan LIKE 'DATA DUMMY%' AND status <> 'sudah_membayar')::text AS previous_dummy_unsettled,
      (SELECT COUNT(*) FROM pembayaran_member
       WHERE periode >= DATE '2026-10-01' AND periode < DATE '2026-12-01'
         AND COALESCE(catatan, '') NOT LIKE 'DATA DUMMY%'
         AND status <> 'sudah_membayar')::text AS legacy_previous_unsettled
  `, [periods]);

  const verification = incomplete.rows[0];
  if (
    verification?.missing !== '0' ||
    verification.duplicates !== '0' ||
    verification.december_unsettled !== '5' ||
    verification.december_unpaid !== '3' ||
    verification.december_late !== '2' ||
    verification.previous_dummy_unsettled !== '0' ||
    verification.legacy_previous_unsettled !== '0'
  ) {
    throw new Error(
      `Validasi periode gagal: ${JSON.stringify(verification)}.`,
    );
  }

  const members = await client.query<{
    periode: string;
    nominal: number;
    jadwal_hari: string[];
  }>(`
    SELECT TO_CHAR(pm.periode, 'YYYY-MM-DD') AS periode,
           pm.nominal::float8 AS nominal,
           COALESCE(ARRAY_AGG(j.hari) FILTER (WHERE j.id_jadwal IS NOT NULL), '{}') AS jadwal_hari
    FROM pembayaran_member pm
    LEFT JOIN jadwal_lapangan j
      ON j.id_member = pm.id_member AND j.status = 'terisi_member'
    WHERE pm.periode = ANY($1::date[])
    GROUP BY pm.id_pembayaran_member
  `, [periods]);

  const invalidAmounts = members.rows.filter(
    (row) => calculateMemberMonthlyDues(row.jadwal_hari) !== row.nominal,
  ).length;
  if (invalidAmounts > 0) {
    throw new Error(`${invalidAmounts} nominal tidak sesuai dengan jadwal mingguan.`);
  }

  if (dryRun) {
    await client.query('ROLLBACK');
  } else {
    await client.query('COMMIT');
  }
  const distribution = (insertResult?.rows ?? []).reduce<Record<string, number>>((counts, row) => {
    counts[row.status] = (counts[row.status] ?? 0) + 1;
    return counts;
  }, {});
  console.log(
    JSON.stringify({
      database: database.rows[0].database,
      dry_run: dryRun,
      removed_old_dummy_rows: deleteResult?.rowCount ?? 0,
      inserted: insertResult?.rowCount ?? 0,
      normalized_previous_rows:
        sqlResults.filter((result) => result.command === 'UPDATE')[0]?.rowCount ?? 0,
      status_distribution: distribution,
      validated_member_periods: members.rows.length,
      missing: verification.missing,
      duplicates: verification.duplicates,
      invalid_amounts: invalidAmounts,
      legacy_previous_unsettled: verification.legacy_previous_unsettled,
    }),
  );
} catch (error) {
  await client.query('ROLLBACK').catch(() => undefined);
  throw error;
} finally {
  client.release();
  await pool.end();
}
