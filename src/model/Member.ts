import {
  createAdminMember,
  fetchAdminMembers,
  toggleAdminMemberStatus,
} from '../services/adminApi';
import type { AdminMemberListResponse } from '../types/admin';

export class Member {
  static ambilDaftarMember(): Promise<AdminMemberListResponse> {
    return fetchAdminMembers('');
  }

  static cariDataMember(q: string): Promise<AdminMemberListResponse> {
    return fetchAdminMembers(q);
  }

  static async simpanMember(payload: Parameters<typeof createAdminMember>[0]): Promise<boolean> {
    await createAdminMember(payload);
    return true;
  }

  static ubahStatusMember(idMember: number, status: 'aktif' | 'nonaktif'): Promise<void> {
    return toggleAdminMemberStatus(idMember, status);
  }
}
