import assert from 'node:assert/strict';
import test from 'node:test';
import express from 'express';
import { createAdminRouter, } from './admin.js';
import { ADMIN_COOKIE_NAME, createAdminSessionToken, } from '../admin/session.js';
process.env.ADMIN_SESSION_SECRET = 'member-route-tests-only-secret-long-enough';
const testAdmin = { id_admin: 77, nama_lengkap: 'Admin Tes', username: 'admin-tes' };
const validPayload = {
    nama_member: 'Member Tes',
    jenis_member: 'klub',
    nama_penanggung_jawab: 'Penguji',
    kontak: '081234567890',
    tanggal_bergabung: '2026-12-20',
    iuran_bulanan: 0,
    jadwal_ids: [81, 82],
};
function makeClient(options = {}) {
    const statements = [];
    const client = {
        query: async (sql, values) => {
            statements.push({ sql, values });
            if (/SELECT id_jadwal, hari, status\s+FROM jadwal_lapangan/i.test(sql)) {
                return {
                    rows: [
                        { id_jadwal: 81, hari: 'senin', status: options.occupiedMemberSlot ? 'terisi_member' : 'kosong' },
                        { id_jadwal: 82, hari: 'selasa', status: 'kosong' },
                    ],
                };
            }
            if (/FROM pesanan/i.test(sql)) {
                return { rows: options.activeBooking ? [{ id_pemesanan: 501 }] : [] };
            }
            if (/FROM pembayaran\s/i.test(sql)) {
                return { rows: options.pendingPayment ? [{ id_pembayaran: 601 }] : [] };
            }
            if (/FROM member/i.test(sql) && /REGEXP_REPLACE/i.test(sql)) {
                return { rows: options.duplicates ?? [] };
            }
            if (/SELECT id_member FROM member/i.test(sql)) {
                return { rows: [{ id_member: 10 }] };
            }
            if (/INSERT INTO member/i.test(sql)) {
                return {
                    rows: [{
                            id_member: 9010,
                            nama_member: 'Member Tes',
                            jenis_member: 'klub',
                            nama_penanggung_jawab: 'Penguji',
                            kontak: '081234567890',
                            tanggal_bergabung: '2026-12-20',
                            iuran_bulanan: 0,
                            status: 'aktif',
                        }],
                };
            }
            if (/INSERT INTO pembayaran_member/i.test(sql)) {
                return { rows: [{ id_pembayaran_member: 701 }] };
            }
            if (/UPDATE member\s+SET/i.test(sql)) {
                if (options.uniqueRaceOnUpdate) {
                    throw Object.assign(new Error('duplicate'), {
                        code: '23505',
                        constraint: 'member_kontak_key',
                    });
                }
                return { rows: [{ id_member: 10, ...validPayload, status: 'aktif' }] };
            }
            return { rows: [] };
        },
        release: () => undefined,
    };
    return { client: client, statements };
}
async function postOrPut(method, path, body, options = {}) {
    const { client, statements } = makeClient(options);
    const adminQuery = async () => ({ rows: [testAdmin] });
    const app = express();
    app.use(express.json());
    app.use('/api/admin', createAdminRouter(adminQuery, async () => client));
    const server = app.listen(0, '127.0.0.1');
    await new Promise((resolve) => server.once('listening', resolve));
    const address = server.address();
    assert.ok(address && typeof address !== 'string');
    try {
        const response = await fetch(`http://127.0.0.1:${address.port}/api/admin${path}`, {
            method,
            headers: {
                'Content-Type': 'application/json',
                Cookie: `${ADMIN_COOKIE_NAME}=${createAdminSessionToken(testAdmin)}`,
            },
            body: JSON.stringify(body),
        });
        return { response, statements };
    }
    finally {
        await new Promise((resolve, reject) => server.close((error) => (error ? reject(error) : resolve())));
    }
}
test('tambah member mengunci jadwal lalu menyimpan relasi, tagihan, dan notifikasi dalam transaksi', async () => {
    const { response, statements } = await postOrPut('POST', '/members', validPayload);
    assert.equal(response.status, 201);
    const lockIndex = statements.findIndex(({ sql }) => /FOR UPDATE/i.test(sql));
    const bookingIndex = statements.findIndex(({ sql }) => /FROM pesanan/i.test(sql));
    const memberInsertIndex = statements.findIndex(({ sql }) => /INSERT INTO member/i.test(sql));
    assert.ok(lockIndex >= 0 && bookingIndex > lockIndex && memberInsertIndex > bookingIndex);
    assert.ok(statements.some(({ sql }) => /FROM pembayaran\s/i.test(sql)));
    assert.ok(statements.some(({ sql }) => /UPDATE jadwal_lapangan/i.test(sql)));
    assert.ok(statements.some(({ sql }) => /INSERT INTO pembayaran_member/i.test(sql)));
    assert.ok(statements.some(({ sql }) => /INSERT INTO notifikasi/i.test(sql)));
    assert.ok(statements.some(({ sql }) => sql === 'COMMIT'));
});
test('edit member menolak nomor duplikat meski format penulisannya berbeda dan mengecualikan dirinya', async () => {
    const { response, statements } = await postOrPut('PUT', '/members/10', { ...validPayload, nama_member: 'Nama Baru', kontak: '0812-3456-7890', jadwal_ids: [] }, { duplicates: [{ id_member: 11, nama_member: 'Member Lain', kontak: '081234567890' }] });
    assert.equal(response.status, 409);
    assert.deepEqual((await response.json()).duplicate_fields, { nama_member: false, kontak: true });
    const check = statements.find(({ sql }) => /REGEXP_REPLACE/i.test(sql));
    assert.ok(check?.sql.includes('id_member <> $3'));
    assert.equal(check?.values?.[1], '081234567890');
    assert.equal(check?.values?.[2], 10);
    assert.ok(statements.some(({ sql }) => sql === 'ROLLBACK'));
    assert.ok(!statements.some(({ sql }) => /UPDATE member\s+SET/i.test(sql)));
});
test('edit member dapat menyimpan nomor miliknya sendiri setelah normalisasi', async () => {
    const { response, statements } = await postOrPut('PUT', '/members/10', { ...validPayload, nama_member: 'Nama Tetap', kontak: '0812-3456-7890', jadwal_ids: [] });
    assert.equal(response.status, 200);
    const check = statements.find(({ sql }) => /REGEXP_REPLACE/i.test(sql));
    assert.ok(check?.sql.includes('id_member <> $3'));
    assert.equal(check?.values?.[2], 10);
    assert.ok(statements.some(({ sql }) => sql === 'COMMIT'));
    assert.ok(!statements.some(({ sql }) => sql === 'ROLLBACK'));
});
test('edit member memetakan unique race menjadi HTTP 409', async () => {
    const { response, statements } = await postOrPut('PUT', '/members/10', { ...validPayload, jadwal_ids: [] }, { uniqueRaceOnUpdate: true });
    assert.equal(response.status, 409);
    assert.deepEqual((await response.json()).duplicate_fields, { nama_member: false, kontak: true });
    assert.ok(statements.some(({ sql }) => sql === 'ROLLBACK'));
});
for (const conflict of ['booking aktif', 'pembayaran pending', 'jadwal member']) {
    test(`tambah member rollback tanpa penulisan parsial saat ada ${conflict}`, async () => {
        const options = conflict === 'booking aktif'
            ? { activeBooking: true }
            : conflict === 'pembayaran pending'
                ? { pendingPayment: true }
                : { occupiedMemberSlot: true };
        const { response, statements } = await postOrPut('POST', '/members', { ...validPayload, nama_member: `Member Konflik ${conflict}`, jadwal_ids: [81, 82] }, options);
        assert.equal(response.status, 409);
        assert.ok(statements.some(({ sql }) => /FOR UPDATE/i.test(sql)));
        assert.ok(statements.some(({ sql }) => sql === 'ROLLBACK'));
        assert.ok(!statements.some(({ sql }) => sql === 'COMMIT'));
        assert.ok(!statements.some(({ sql }) => /INSERT INTO member|INSERT INTO pembayaran_member|INSERT INTO notifikasi|UPDATE jadwal_lapangan/i.test(sql)));
    });
}
