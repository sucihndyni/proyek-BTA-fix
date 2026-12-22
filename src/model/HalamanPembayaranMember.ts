import type { AdminMemberPaymentItem, AdminMemberPaymentResponse } from '../types/admin';

export class HalamanPembayaranMember {
  static tampilkanDaftarPembayaran(
    data: AdminMemberPaymentResponse,
    tampil: (data: AdminMemberPaymentResponse) => void,
  ): void {
    tampil(data);
  }

  static tampilkanInformasiPembayaran(
    item: AdminMemberPaymentItem,
    tampil: (item: AdminMemberPaymentItem) => void,
  ): void {
    tampil(item);
  }

  static tampilkanStatusPembayaran(
    status: AdminMemberPaymentItem['status'],
    tampil: (status: AdminMemberPaymentItem['status']) => void,
  ): void {
    tampil(status);
  }

  static tampilkanPemberitahuanBerhasil(
    pesan: string,
    tampil: (pesan: string) => void,
  ): void {
    tampil(pesan);
  }
}
