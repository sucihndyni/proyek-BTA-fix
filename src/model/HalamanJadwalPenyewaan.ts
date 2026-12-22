import type { AdminJadwalResponse, AdminJadwalSlot } from '../types/admin';

export class HalamanJadwalPenyewaan {
  static tampilkanDetailPemesanan(detail: AdminJadwalSlot, tampil: (detail: AdminJadwalSlot) => void): void {
    tampil(detail);
  }

  static tampilkanFormTambahSlot(slot: AdminJadwalSlot, tampil: (slot: AdminJadwalSlot) => void): void {
    tampil(slot);
  }

  static tampilkanJadwalMingguan(data: AdminJadwalResponse, tampil: (data: AdminJadwalResponse) => void): void {
    tampil(data);
  }

  static tampilkanKonfirmasiPembatalan(buka: boolean, tampil: (buka: boolean) => void): void {
    tampil(buka);
  }

  static tampilkanNotifikasiBerhasil(pesan: string, tampil: (pesan: string) => void): void {
    tampil(pesan);
  }

  static tampilkanPemberitahuanSlotSedangDipesan(pesan: string, tampil: (pesan: string) => void): void {
    tampil(pesan);
  }

  static tampilkanPesanDataWajibBelumLengkap(pesan: string, tampil: (pesan: string) => void): void {
    tampil(pesan);
  }
}
