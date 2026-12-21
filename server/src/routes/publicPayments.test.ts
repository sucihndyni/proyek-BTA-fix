import assert from 'node:assert/strict';
import test from 'node:test';
import {
  lepasSesi,
  perbaruiStatusPembayaran,
  simpanPesanan,
} from './public.js';

type QueryCall = { sql: string; values?: unknown[] };
type QueryResult = { rows: Array<Record<string, unknown>> };
type FakeClient = {
  calls: QueryCall[];
  query: (sql: string, values?: unknown[]) => Promise<QueryResult>;
};

function clientWith(handler: (sql: string, values?: unknown[]) => QueryResult): FakeClient {
  const fake: FakeClient = {
    calls: [],
    async query(sql, values) {
      fake.calls.push({ sql, values });
      return handler(sql, values);
    },
  };
  return fake;
}

const payment = {
  id_pembayaran: 71,
  id_jadwal: 8,
  tanggal_main_str: '2026-12-25',
  nama_pemesan: 'Penguji',
  no_whatsapp: '081234567890',
  order_id: 'BTA-TEST-71',
  nominal: 120000,
  status: 'paid' as const,
  referensi_gateway: null,
  kedaluwarsa_pada: new Date('2026-12-25T12:00:00Z'),
  nama_lapangan: 'Lapangan 1',
  nama_sesi: '08.00–10.00',
  durasi_jam: 2,
};

test('perbaruiStatusPembayaran hanya mengubah pembayaran dari status yang diharapkan', async () => {
  const fake = clientWith((sql) =>
    sql.includes('UPDATE pembayaran')
      ? { rows: [{ id_pembayaran: 71, status: 'expired' }] }
      : { rows: [] },
  );

  const result = await perbaruiStatusPembayaran(
    fake as never,
    71,
    'pending',
    'expired',
    { responsGateway: { transaction_status: 'expire' } },
  );

  assert.deepEqual(result, { id_pembayaran: 71, status: 'expired' });
  assert.match(fake.calls[0].sql, /SET status = \$2::varchar/);
  assert.match(fake.calls[0].sql, /CASE WHEN \$2::varchar = 'paid'/);
  assert.match(fake.calls[0].sql, /WHERE id_pembayaran = \$1 AND status = \$5/);
  assert.deepEqual(fake.calls[0].values?.slice(0, 2), [71, 'expired']);
});

test('perbaruiStatusPembayaran menolak perubahan status terminal selain paid', async () => {
  const fake = clientWith(() => ({ rows: [] }));

  const result = await perbaruiStatusPembayaran(
    fake as never,
    71,
    'expired',
    'dibatalkan',
  );

  assert.equal(result, null);
  assert.equal(fake.calls.length, 0);
});

test('lepasSesi hanya menyatakan hold selesai setelah payment bukan pending', async () => {
  const released = clientWith(() => ({ rows: [{ status: 'expired' }] }));
  const held = clientWith(() => ({ rows: [{ status: 'pending' }] }));

  assert.equal(await lepasSesi(released as never, 71), true);
  assert.equal(await lepasSesi(held as never, 71), false);
  assert.match(released.calls[0].sql, /SELECT status FROM pembayaran/);
});

test('simpanPesanan memasukkan booking dalam transaksi pemanggil dan mengembalikan row tersimpan', async () => {
  const savedBooking = {
    id_pemesanan: 901,
    id_pembayaran: 71,
    kode_pemesanan: 'BTA-261225-001',
    status_pesanan: 'aktif',
    status_pembayaran: 'lunas',
  };
  const fake = clientWith((sql) => {
    if (sql.includes('FROM pesanan WHERE id_pembayaran')) return { rows: [] };
    if (sql.includes('COUNT(*)::int')) return { rows: [{ total: 0 }] };
    if (sql.includes('INSERT INTO pesanan')) return { rows: [savedBooking] };
    return { rows: [] };
  });

  const result = await simpanPesanan(fake as never, payment);

  assert.deepEqual(result, savedBooking);
  assert.ok(fake.calls.some((call) => call.sql === 'SAVEPOINT sp_insert_booking'));
  assert.ok(fake.calls.some((call) => call.sql.includes('INSERT INTO pesanan')));
  assert.ok(fake.calls.some((call) => call.sql === 'RELEASE SAVEPOINT sp_insert_booking'));
  assert.equal(fake.calls.some((call) => call.sql === 'BEGIN' || call.sql === 'COMMIT'), false);
});
