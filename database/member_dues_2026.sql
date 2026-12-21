-- Idempotent demo dues for October-December 2026.
-- Monthly amount = 4 fixed sessions per weekly slot x Rp250,000 per session.
LOCK TABLE pembayaran_member IN SHARE ROW EXCLUSIVE MODE;

-- Agustus-September dummy dibuat pada rentang sebelumnya; pertahankan transaksi non-dummy.
DELETE FROM notifikasi n
USING pembayaran_member pm
WHERE n.id_pembayaran_member = pm.id_pembayaran_member
  AND pm.periode IN (DATE '2026-08-01', DATE '2026-09-01')
  AND pm.catatan LIKE 'DATA DUMMY%';

DELETE FROM pembayaran_member
WHERE periode IN (DATE '2026-08-01', DATE '2026-09-01')
  AND catatan LIKE 'DATA DUMMY%';

WITH target_periods(periode) AS (
    VALUES (DATE '2026-10-01'), (DATE '2026-11-01'), (DATE '2026-12-01')
), weekly_sessions AS (
    SELECT
        j.id_member,
        COUNT(*)::int AS sessions_per_week
    FROM jadwal_lapangan j
    WHERE j.id_member IS NOT NULL AND j.status = 'terisi_member'
    GROUP BY j.id_member, j.hari
), calculated_dues AS (
    SELECT
        m.id_member,
        p.periode,
        COALESCE(
            MAX(weekly.sessions_per_week) * 4,
            0
        )::int AS monthly_sessions
    FROM member m
    CROSS JOIN target_periods p
    LEFT JOIN weekly_sessions weekly ON weekly.id_member = m.id_member
    GROUP BY m.id_member, p.periode
), ranked_dues AS (
    SELECT
        dues.id_member,
        dues.periode,
        dues.monthly_sessions,
        ROW_NUMBER() OVER (PARTITION BY dues.periode ORDER BY dues.id_member) AS member_rank,
        ((dues.id_member * 7 + EXTRACT(MONTH FROM dues.periode)::int * 3) % 5) < 3 AS default_is_paid,
        (dues.id_member * 7 + EXTRACT(MONTH FROM dues.periode)::int * 3) % 8 AS payment_day_offset
    FROM calculated_dues dues
), missing_dues AS (
    SELECT
        ranked.*,
        CASE
            WHEN ranked.periode = DATE '2026-12-01' THEN ranked.member_rank > 5
            ELSE ranked.default_is_paid
        END AS is_paid,
        ranked.periode = DATE '2026-12-01' AND ranked.member_rank <= 3 AS is_unpaid
    FROM ranked_dues ranked
    WHERE NOT EXISTS (
        SELECT 1
        FROM pembayaran_member existing
        WHERE existing.id_member = ranked.id_member
          AND existing.periode = ranked.periode
    )
)
INSERT INTO pembayaran_member (
    id_member,
    periode,
    nominal,
    jatuh_tempo,
    status,
    tanggal_bayar,
    metode_bayar,
    bukti_pembayaran,
    catatan
)
SELECT
    missing.id_member,
    missing.periode,
    missing.monthly_sessions * 250000,
    CASE WHEN missing.is_unpaid THEN missing.periode + 24 ELSE missing.periode + 14 END,
    CASE
        WHEN missing.is_paid THEN 'sudah_membayar'
        WHEN missing.is_unpaid THEN 'belum_membayar'
        ELSE 'terlambat_membayar'
    END,
    CASE
        WHEN missing.is_paid THEN missing.periode + 4 + missing.payment_day_offset
        ELSE NULL
    END,
    NULL,
    NULL,
    FORMAT(
        'DATA DUMMY (bukan transaksi gateway); %s sesi x Rp250.000',
        missing.monthly_sessions
    )
FROM missing_dues missing
RETURNING periode, status, nominal;

-- Histori Oktober-November yang bertanda dummy dibuat lunas; transaksi lain tetap utuh.
DELETE FROM notifikasi n
USING pembayaran_member pm
WHERE n.id_pembayaran_member = pm.id_pembayaran_member
  AND pm.periode >= DATE '2026-10-01'
  AND pm.periode < DATE '2026-12-01'
  AND (
      pm.catatan LIKE 'DATA DUMMY%'
      OR (
          pm.periode = DATE '2026-11-01'
          AND pm.id_member IN (
              SELECT id_member FROM member
              WHERE nama_member IN (
                  'RTC', 'CTR', 'IVORY TC', 'VIRGINIA TC', 'GTA TENIS',
                  'MTC', 'LAUGH & RALLY', 'TENNIS FAMILY'
              )
          )
      )
  )
  AND pm.status <> 'sudah_membayar';

UPDATE pembayaran_member pm
SET status = 'sudah_membayar',
    tanggal_bayar = COALESCE(
        pm.tanggal_bayar,
        pm.periode + 4 + ((pm.id_member * 7 + EXTRACT(MONTH FROM pm.periode)::int * 3) % 8)
    ),
    catatan = CASE
        WHEN COALESCE(pm.catatan, '') LIKE 'DATA DUMMY%' THEN pm.catatan
        WHEN COALESCE(pm.catatan, '') LIKE 'STATUS DEMO%' THEN pm.catatan
        ELSE 'STATUS DEMO (bukan konfirmasi gateway); ' || COALESCE(pm.catatan, 'histori lunas')
    END
WHERE pm.periode >= DATE '2026-10-01'
  AND pm.periode < DATE '2026-12-01'
  AND (
      pm.catatan LIKE 'DATA DUMMY%'
      OR (
          pm.periode = DATE '2026-11-01'
          AND pm.id_member IN (
              SELECT id_member FROM member
              WHERE nama_member IN (
                  'RTC', 'CTR', 'IVORY TC', 'VIRGINIA TC', 'GTA TENIS',
                  'MTC', 'LAUGH & RALLY', 'TENNIS FAMILY'
              )
          )
      )
  )
  AND pm.status <> 'sudah_membayar';

WITH ranked_december AS (
    SELECT
        pm.id_pembayaran_member,
        ROW_NUMBER() OVER (ORDER BY pm.id_member) AS member_rank
    FROM pembayaran_member pm
    WHERE pm.periode = DATE '2026-12-01'
      AND pm.catatan LIKE 'DATA DUMMY%'
), december_status AS (
    SELECT
        id_pembayaran_member,
        CASE
            WHEN member_rank <= 3 THEN 'belum_membayar'
            WHEN member_rank <= 5 THEN 'terlambat_membayar'
            ELSE 'sudah_membayar'
        END AS status
    FROM ranked_december
)
UPDATE pembayaran_member pm
SET status = december_status.status,
    jatuh_tempo = CASE
        WHEN december_status.status = 'belum_membayar' THEN DATE '2026-12-25'
        ELSE DATE '2026-12-15'
    END,
    tanggal_bayar = CASE
        WHEN december_status.status = 'sudah_membayar'
            THEN COALESCE(pm.tanggal_bayar, DATE '2026-12-05' + (pm.id_member % 8))
        ELSE NULL
    END
FROM december_status
WHERE pm.id_pembayaran_member = december_status.id_pembayaran_member;

DELETE FROM notifikasi n
USING pembayaran_member pm
WHERE n.id_pembayaran_member = pm.id_pembayaran_member
  AND pm.periode = DATE '2026-12-01'
  AND pm.catatan LIKE 'DATA DUMMY%';

INSERT INTO notifikasi (id_pembayaran_member, jenis, pesan)
SELECT
    pm.id_pembayaran_member,
    pm.status,
    FORMAT(
        'Iuran %s %s',
        TRIM(TO_CHAR(pm.periode, 'TMMonth')),
        CASE WHEN pm.status = 'belum_membayar' THEN 'belum dibayar' ELSE 'terlambat dibayar' END
    )
FROM pembayaran_member pm
WHERE pm.periode = DATE '2026-12-01'
  AND pm.catatan LIKE 'DATA DUMMY%'
  AND pm.status IN ('belum_membayar', 'terlambat_membayar');

WITH weekly_sessions AS (
    SELECT id_member, COUNT(*)::int AS sessions_per_week
    FROM jadwal_lapangan
    WHERE id_member IS NOT NULL AND status = 'terisi_member'
    GROUP BY id_member
)
UPDATE pembayaran_member pm
SET nominal = COALESCE(weekly.sessions_per_week, 0) * 4 * 250000
FROM member m
LEFT JOIN weekly_sessions weekly ON weekly.id_member = m.id_member
WHERE pm.id_member = m.id_member
  AND pm.periode >= DATE '2026-10-01'
  AND pm.periode < DATE '2027-01-01';
