import * as api from '../services/publicApi';
import { fetchAdminJadwal, saveAdminJadwalSlot } from '../services/adminApi';
import type { AdminJadwalResponse } from '../types/admin';

export class JadwalLapangan {
  static ambilJadwalMingguan(weekStart: string): Promise<AdminJadwalResponse> {
    return fetchAdminJadwal(weekStart);
  }

  static simpanJadwal(
    idJadwal: number,
    payload: Parameters<typeof saveAdminJadwalSlot>[1],
  ): Promise<void> {
    return saveAdminJadwalSlot(idJadwal, payload);
  }
  static batalkanPilihanSesi(...a: Parameters<typeof api.batalkanPilihanSesi>) {
    return api.batalkanPilihanSesi(...a);
  }
  static tahanSesi(...a: Parameters<typeof api.tahanSesi>) {
    return api.tahanSesi(...a);
  }

  static ambilJadwalTanggal(...a: Parameters<typeof api.ambilJadwalTanggal>) {
    return api.ambilJadwalTanggal(...a);
  }

  static tandaiSesiDipilih(...a: Parameters<typeof api.tandaiSesiDipilih>) {
    return api.tandaiSesiDipilih(...a);
  }

  static periksaKetersediaanSesi(...a: Parameters<typeof api.periksaKetersediaanSesi>) {
    return api.periksaKetersediaanSesi(...a);
  }
}
