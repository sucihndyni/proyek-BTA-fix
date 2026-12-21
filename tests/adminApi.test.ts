import assert from 'node:assert/strict';
import test from 'node:test';
import { simpanDataMember } from '../src/services/adminApi';
import { periksaBentrok, periksaKeunikanData, simpanMember } from '../server/src/routes/admin';

const memberPayload = {
  nama_member: 'Uji Kontrak Service',
  jenis_member: 'klub' as const,
  nama_penanggung_jawab: 'Penguji',
  kontak: '081234567890',
  tanggal_bergabung: '2026-12-20',
  iuran_bulanan: 0,
  jadwal_ids: [84],
};

test('simpanDataMember mengirim payload JSON ke endpoint tambah member', async () => {
  const originalFetch = globalThis.fetch;
  let captured: { url: string; init?: RequestInit } | undefined;
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    captured = { url: String(input), init };
    return new Response(JSON.stringify({ member: { id_member: 9001 } }), {
      status: 201,
      headers: { 'Content-Type': 'application/json' },
    });
  }) as typeof fetch;

  try {
    await simpanDataMember(memberPayload);
    assert.equal(captured?.url, '/api/admin/members');
    assert.equal(captured?.init?.method, 'POST');
    assert.equal(captured?.init?.headers && (captured.init.headers as Record<string, string>)['Content-Type'], 'application/json');
    assert.deepEqual(JSON.parse(String(captured?.init?.body)), memberPayload);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('simpanDataMember meneruskan field duplikat dari respons HTTP gagal', async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = (async () =>
    new Response(
      JSON.stringify({
        error: 'Nama member atau nomor kontak sudah terdaftar.',
        duplicate_fields: { nama_member: false, kontak: true },
      }),
      { status: 409, headers: { 'Content-Type': 'application/json' } },
    )) as typeof fetch;

  try {
    await assert.rejects(simpanDataMember(memberPayload), (error: unknown) => {
      assert.ok(error instanceof Error);
      assert.equal(error.message, 'Nama member atau nomor kontak sudah terdaftar.');
      assert.deepEqual(
        (error as Error & { duplicateFields?: unknown }).duplicateFields,
        { nama_member: false, kontak: true },
      );
      return true;
    });
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('pemeriksaan member menormalkan nama dan nomor kontak sebelum cek duplikat', () => {
  const existing = [{ nama_member: 'Klub Lama', kontak: '0812-3456-7890' }];
  assert.equal(periksaKeunikanData(' klub lama ', '089999999999', existing), false);
  assert.equal(periksaKeunikanData('Klub Baru', '081234567890', existing), false);
  assert.equal(periksaKeunikanData('Klub Baru', '089999999999', existing), true);
});

test('pemeriksaan bentrok menolak booking aktif dan hold pembayaran', () => {
  assert.equal(periksaBentrok({ sudahTerisiMember: true, sedangDitahanPembayaran: false }), true);
  assert.equal(periksaBentrok({ sudahTerisiMember: false, adaBookingAktif: true, sedangDitahanPembayaran: false }), true);
  assert.equal(periksaBentrok({ sudahTerisiMember: false, sedangDitahanPembayaran: true }), true);
  assert.equal(periksaBentrok({ sudahTerisiMember: false, sedangDitahanPembayaran: false }), false);
});

test('simpanMember menjalankan INSERT member melalui transaksi pemanggil', async () => {
  let statement = '';
  let values: unknown[] = [];
  const client = {
    query: async (sql: string, params: unknown[]) => {
      statement = sql;
      values = params;
      return {
        rows: [
          {
            id_member: 9010,
            nama_member: 'Uji Kontrak Service',
            jenis_member: 'klub',
            nama_penanggung_jawab: 'Penguji',
            kontak: '081234567890',
            tanggal_bergabung: '2026-12-20',
            iuran_bulanan: 0,
            status: 'aktif',
          },
        ],
      };
    },
  } as never;

  const member = await simpanMember(client, {
    ...memberPayload,
    nama_member: ' Uji Kontrak Service ',
    nama_penanggung_jawab: ' Penguji ',
  });
  assert.match(statement, /INSERT INTO member/);
  assert.deepEqual(values, [
    'Uji Kontrak Service',
    'klub',
    'Penguji',
    '081234567890',
    '2026-12-20',
    0,
  ]);
  assert.equal(member.id_member, 9010);
});

