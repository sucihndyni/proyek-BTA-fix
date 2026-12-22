import type { AdminMemberItem, AdminMemberListResponse } from '../types/admin';

export class HalamanDataMember {
  static tampilkanDaftarMember(
    data: AdminMemberListResponse,
    tampil: (data: AdminMemberListResponse) => void,
  ): void {
    tampil(data);
  }

  static tampilkanDataMember(
    data: AdminMemberListResponse,
    tampil: (data: AdminMemberListResponse) => void,
  ): void {
    tampil(data);
  }

  static tampilkanFormDataMember(mode: 'create', tampil: (mode: 'create') => void): void {
    tampil(mode);
  }

  static tampilkanPilihanTindakan(
    idMember: number,
    tampil: (idMember: number) => void,
  ): void {
    tampil(idMember);
  }

  static tampilkanKonfirmasiNonaktif(
    member: AdminMemberItem,
    tampil: (member: AdminMemberItem) => void,
  ): void {
    tampil(member);
  }

  static tampilkanKonfirmasiAktifkan(
    member: AdminMemberItem,
    tampil: (member: AdminMemberItem) => void,
  ): void {
    tampil(member);
  }

  static tampilkanNotifikasiBerhasil(pesan: string, tampil: (pesan: string) => void): void {
    tampil(pesan);
  }

  static tampilkanPemberitahuanMemberTidakDitemukan(tampil: (pesan: string) => void): void {
    tampil('Member tidak ditemukan.');
  }

  static tampilkanPeringatanDataDuplikat(tampil: (pesan: string) => void): void {
    tampil('Nama member atau nomor kontak sudah terdaftar. Periksa kembali data.');
  }

  static tampilkanPesanDataWajibBelumLengkap(tampil: (pesan: string) => void): void {
    tampil('Data wajib belum lengkap.');
  }
}
