import {
  fetchAdminPembayaranMember,
  updateAdminPembayaranMember,
} from '../services/adminApi';
import type { AdminMemberPaymentItem, AdminMemberPaymentResponse } from '../types/admin';

export class PembayaranMember {
  static ambilDaftarPembayaran(filters: {
    q?: string;
    status?: string;
    periode?: string;
  }): Promise<AdminMemberPaymentResponse> {
    return fetchAdminPembayaranMember(filters);
  }

  static ambilDataPembayaran(item: AdminMemberPaymentItem): AdminMemberPaymentItem {
    return item;
  }

  static ambilStatusPembayaran(item: AdminMemberPaymentItem): AdminMemberPaymentItem['status'] {
    return item.status;
  }

  static ubahStatusPembayaran(
    idPembayaranMember: number,
    payload: Parameters<typeof updateAdminPembayaranMember>[1],
  ): Promise<void> {
    return updateAdminPembayaranMember(idPembayaranMember, payload);
  }
}
