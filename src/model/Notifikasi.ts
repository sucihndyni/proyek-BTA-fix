import { fetchAdminNotifikasi } from '../services/adminApi';
import type { AdminNotificationItem } from '../types/admin';

export class Notifikasi {
  static ambilDaftarNotifikasi(): Promise<AdminNotificationItem[]> {
    return fetchAdminNotifikasi();
  }
}
