import * as api from '../services/publicApi';
import type { PublicScheduleResponse } from '../types/public';

export class HalamanJadwalLapangan {
  static arahkanKeWhatsApp(tautan: string): void {
    window.open(tautan, '_blank', 'noopener,noreferrer');
  }
  static tampilkanJadwal(...a: Parameters<typeof api.tampilkanJadwal>) {
    return api.tampilkanJadwal(...a);
  }
  static tampilkanRingkasanSlot(...a: Parameters<typeof api.tampilkanRingkasanSlot>) {
    return api.tampilkanRingkasanSlot(...a);
  }
  static tampilkanFormDataPemesan(...a: Parameters<typeof api.tampilkanFormDataPemesan>) {
    return api.tampilkanFormDataPemesan(...a);
  }
  static tampilkanQRIS(...a: Parameters<typeof api.tampilkanQRIS>) {
    return api.tampilkanQRIS(...a);
  }
static tampilkanPemberitahuanSesiTerisi(
  message = 'Sesi ini sudah tidak tersedia. Silakan pilih sesi lain yang masih tersedia.',
): { title: string; message: string } {
  return { title: 'Sesi sudah tidak tersedia', message };
}

static tampilkanPesanDataTidakValid(
  message: string,
): string {
  return message;
}

static tampilkanKonfirmasiPembatalan(
  open: boolean,
): boolean {
  return open;
}

static tampilkanPemberitahuanWaktuHabis(
  message = 'Waktu pembayaran telah habis.',
): string {
  return message;
}

  static perbaruiJadwal(schedule: PublicScheduleResponse): PublicScheduleResponse {
    return HalamanJadwalLapangan.tampilkanJadwal(schedule);
  }

  static kirimBerkasBukti(berkas: { blob: Blob; filename: string }): void {
    const url = URL.createObjectURL(berkas.blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = berkas.filename;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  static tampilkanNotifikasiUnduhBerhasil(message = 'Bukti pemesanan berhasil diunduh.'): string {
    return message;
  }

  static tampilkanPembayaranBerhasil<T>(booking: T, tampil: (booking: T) => void): void {
    tampil(booking);
  }
}
