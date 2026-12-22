import type { AdminNotificationItem } from '../types/admin';

export class HalamanNotifikasi {
  static tampilkanDaftarNotifikasi(
    daftar: AdminNotificationItem[],
    tampil: (daftar: AdminNotificationItem[]) => void,
  ): void {
    tampil(daftar);
  }

  static tampilkanKeteranganTidakAdaNotifikasi(tampil: (keterangan: string) => void): void {
    tampil('Tidak ada notifikasi pengingat.');
  }
}
