import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  selectRecentMemberPaymentHistory,
  validateMemberPaymentProof,
} from '../routes/admin.js';

const pngSignature = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
]);

test('validasi menerima signature PNG dan JPEG dengan MIME yang sesuai', () => {
  assert.deepEqual(
    validateMemberPaymentProof('image/png', pngSignature),
    { extension: 'png', mimeType: 'image/png' },
  );
  assert.deepEqual(
    validateMemberPaymentProof(
      'image/jpeg',
      Buffer.from([0xff, 0xd8, 0xff, 0x00]),
    ),
    { extension: 'jpg', mimeType: 'image/jpeg' },
  );
});

test('validasi menolak MIME yang tidak cocok, format lain, dan ukuran di atas 5 MiB', () => {
  assert.equal(validateMemberPaymentProof('image/jpeg', pngSignature), null);
  assert.equal(validateMemberPaymentProof('application/pdf', pngSignature), null);
  assert.equal(validateMemberPaymentProof('image/png', Buffer.alloc(0)), null);
  assert.equal(
    validateMemberPaymentProof(
      'image/png',
      Buffer.alloc(5 * 1024 * 1024 + 1),
    ),
    null,
  );
});

test('riwayat menampilkan tiga periode terbaru termasuk periode pembayaran terkini', () => {
  const history = [
    { id_pembayaran_member: 10, periode: '2026-10-01' },
    { id_pembayaran_member: 9, periode: '2026-09-01' },
    { id_pembayaran_member: 8, periode: '2026-08-01' },
    { id_pembayaran_member: 7, periode: '2026-07-01' },
    { id_pembayaran_member: 6, periode: '2026-06-01' },
    { id_pembayaran_member: 12, periode: '2026-12-01' },
    { id_pembayaran_member: 11, periode: '2026-11-01' },
  ];

  assert.deepEqual(
    selectRecentMemberPaymentHistory(history).map((item) => item.id_pembayaran_member),
    [12, 11, 10],
  );
});
