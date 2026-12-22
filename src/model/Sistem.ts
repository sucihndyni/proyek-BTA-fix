import { Pembayaran } from './Pembayaran';
import * as api from '../services/publicApi';
import { HalamanJadwalLapangan } from './HalamanJadwalLapangan';
import type { PublicScheduleResponse } from '../types/public';
import type {
  AdminJadwalResponse,
  AdminJadwalSlot,
  AdminMemberItem,
  AdminMemberListResponse,
  AdminMemberPaymentItem,
  AdminMemberPaymentResponse,
  AdminNotificationItem,
} from '../types/admin';
import type { PublicBootstrapData } from '../types/public';
import { FasilitasLapangan } from './FasilitasLapangan';
import { HalamanWebsite, type Tampil } from './HalamanWebsite';
import { HalamanDataMember } from './HalamanDataMember';
import { HalamanNotifikasi } from './HalamanNotifikasi';
import { HalamanPembayaranMember } from './HalamanPembayaranMember';
import { KontakWhatsApp } from './KontakWhatsApp';
import { Member } from './Member';
import { HalamanJadwalPenyewaan } from './HalamanJadwalPenyewaan';
import { JadwalLapangan } from './JadwalLapangan';
import { Pesanan } from './Pesanan';
import { DataSlotBelumLengkapError, periksaKelengkapanData } from '../services/adminApi';
import { Notifikasi } from './Notifikasi';
import { PembayaranMember } from './PembayaranMember';
import { ProfilLapangan } from './ProfilLapangan';

export class Sistem {
  static bukaHalamanUtama(bootstrap: PublicBootstrapData, tampil: Tampil): void {
    HalamanWebsite.tampilkanHalamanUtama(bootstrap, tampil);
  }

  static lihatProfilLapangan(bootstrap: PublicBootstrapData, tampil: Tampil): void {
    const data = ProfilLapangan.ambilProfil(bootstrap);
    HalamanWebsite.tampilkanProfilLapangan(bootstrap, data, tampil);
  }

  static lihatFasilitasLapangan(bootstrap: PublicBootstrapData, tampil: Tampil): void {
    const data = FasilitasLapangan.ambilFasilitas(bootstrap);
    HalamanWebsite.tampilkanFasilitasLapangan(bootstrap, data, tampil);
  }

  static hubungiAdministrator(
    kontak: { tautan_whatsapp: string | null },
    halaman: { arahkanKeWhatsApp(tautan: string): void } = HalamanWebsite,
  ): void {
    halaman.arahkanKeWhatsApp(KontakWhatsApp.ambilTautan(kontak));
  }

  static async lihatNotifikasi(
    tampilDaftar: (daftar: AdminNotificationItem[]) => void,
    tampilKeterangan: (keterangan: string) => void,
  ): Promise<void> {
    const daftar = await Notifikasi.ambilDaftarNotifikasi();
    HalamanNotifikasi.tampilkanDaftarNotifikasi(daftar, tampilDaftar);
    if (daftar.length === 0) {
      HalamanNotifikasi.tampilkanKeteranganTidakAdaNotifikasi(tampilKeterangan);
    }
  }

  static async lihatPembayaranMember(
    filters: { q?: string; status?: string; periode?: string },
    tampil: (data: AdminMemberPaymentResponse) => void,
  ): Promise<void> {
    const data = await PembayaranMember.ambilDaftarPembayaran(filters);
    HalamanPembayaranMember.tampilkanDaftarPembayaran(data, tampil);
  }

  static pilihMember(
    item: AdminMemberPaymentItem,
    tampil: (item: AdminMemberPaymentItem) => void,
  ): void {
    const data = PembayaranMember.ambilDataPembayaran(item);
    HalamanPembayaranMember.tampilkanInformasiPembayaran(data, tampil);
  }

  static async simpanStatusPembayaran(
    idPembayaranMember: number,
    payload: Parameters<typeof PembayaranMember.ubahStatusPembayaran>[1],
    pesanBerhasil: string,
    tampilBerhasil: (pesan: string) => void,
  ): Promise<void> {
    await PembayaranMember.ubahStatusPembayaran(idPembayaranMember, payload);
    HalamanPembayaranMember.tampilkanPemberitahuanBerhasil(pesanBerhasil, tampilBerhasil);
  }

  static batalkanPembaruan(
    item: AdminMemberPaymentItem,
    tampilStatus: (status: AdminMemberPaymentItem['status']) => void,
  ): void {
    const status = PembayaranMember.ambilStatusPembayaran(item);
    HalamanPembayaranMember.tampilkanStatusPembayaran(status, tampilStatus);
  }

  static async lihatDataMember(
    tampil: (data: AdminMemberListResponse) => void,
  ): Promise<void> {
    HalamanDataMember.tampilkanDaftarMember(await Member.ambilDaftarMember(), tampil);
  }

  static async lihatSemuaMember(
    tampil: (data: AdminMemberListResponse) => void,
  ): Promise<void> {
    HalamanDataMember.tampilkanDaftarMember(await Member.ambilDaftarMember(), tampil);
  }

  static async cariMember(
    q: string,
    tampil: (data: AdminMemberListResponse) => void,
    tampilTidakDitemukan: (pesan: string) => void,
  ): Promise<void> {
    const data = await Member.cariDataMember(q);
    HalamanDataMember.tampilkanDataMember(data, tampil);
    if (data.members.length === 0) {
      HalamanDataMember.tampilkanPemberitahuanMemberTidakDitemukan(tampilTidakDitemukan);
    }
  }

  static tambahMember(tampil: (mode: 'create') => void): void {
    HalamanDataMember.tampilkanFormDataMember('create', tampil);
  }

  static async simpanDataMember(
    payload: Parameters<typeof Member.simpanMember>[0],
    tampilBerhasil: (pesan: string) => void,
  ): Promise<void> {
    if (await Member.simpanMember(payload)) {
      HalamanDataMember.tampilkanNotifikasiBerhasil('Data member berhasil ditambahkan', tampilBerhasil);
    }
  }

  static async batalkanPengisian(
    tampil: (data: AdminMemberListResponse) => void,
  ): Promise<void> {
    HalamanDataMember.tampilkanDaftarMember(await Member.ambilDaftarMember(), tampil);
  }

  static nonaktifkanMember(idMember: number): Promise<void> {
    return Member.ubahStatusMember(idMember, 'nonaktif');
  }

  static aktifkanMember(idMember: number): Promise<void> {
    return Member.ubahStatusMember(idMember, 'aktif');
  }

  static async lihatJadwalPenyewaan(
    weekStart: string,
    tampil: (data: AdminJadwalResponse) => void,
  ): Promise<void> {
    const data = await JadwalLapangan.ambilJadwalMingguan(weekStart);
    HalamanJadwalPenyewaan.tampilkanJadwalMingguan(data, tampil);
  }

  static pilihSlot(slot: AdminJadwalSlot, tampil: (slot: AdminJadwalSlot) => void): void {
    HalamanJadwalPenyewaan.tampilkanFormTambahSlot(slot, tampil);
  }

  static async simpanSlot(
    idJadwal: number,
    payload: Parameters<typeof JadwalLapangan.simpanJadwal>[1],
  ): Promise<void> {
    if (payload.status === 'terisi_member' && !periksaKelengkapanData({ id_member: payload.id_member })) {
      throw new DataSlotBelumLengkapError();
    }
    await JadwalLapangan.simpanJadwal(idJadwal, payload);
  }

  static async batalkanPerubahan(
    tutup: () => void,
    weekStart: string,
    tampil: (data: AdminJadwalResponse) => void,
  ): Promise<void> {
    tutup();
    await Sistem.lihatJadwalPenyewaan(weekStart, tampil);
  }

  static lihatDetailPemesanan(slot: AdminJadwalSlot, tampil: (slot: AdminJadwalSlot) => void): void {
    HalamanJadwalPenyewaan.tampilkanDetailPemesanan(Pesanan.ambilDetailPemesan(slot), tampil);
  }

  static async tutupDetailPemesanan(
    tutup: () => void,
    weekStart: string,
    tampil: (data: AdminJadwalResponse) => void,
  ): Promise<void> {
    tutup();
    await Sistem.lihatJadwalPenyewaan(weekStart, tampil);
  }

  static async batalkanPesanan(idPemesanan: number, catatan: string): Promise<void> {
    await Pesanan.catatPembatalan(idPemesanan, catatan);
  }
  static pilihTanggal(...a: Parameters<typeof api.pilihTanggal>) {
    return JadwalLapangan.ambilJadwalTanggal(...a);
  }
  static pilihSesi(...a: Parameters<typeof api.pilihSesi>) {
    if (a[0].display_status !== 'tersedia') return null;
    return JadwalLapangan.tandaiSesiDipilih(...a);
  }
  static tutupRingkasanSlot() {
    return JadwalLapangan.batalkanPilihanSesi();
  }
  static pesanSekarang(...a: Parameters<typeof api.pesanSekarang>) {
    return api.pesanSekarang(...a);
  }
  static periksaKetersediaanSesi(...a: Parameters<typeof api.periksaKetersediaanSesi>) {
    return JadwalLapangan.periksaKetersediaanSesi(...a);
  }
  static validasiDataPemesan(...a: Parameters<typeof api.validasiDataPemesan>) {
    return api.validasiDataPemesan(...a);
  }
  static kirimDataPemesan(...a: Parameters<typeof api.createQrisPayment>) {
    return Pembayaran.mintaPembayaranQRIS(...a);
  }
  static batalkanPemesanan(...a: Parameters<typeof api.batalkanPemesanan>) {
    return api.batalkanPemesanan(...a);
  }

  static lihatJadwalLapangan(schedule: PublicScheduleResponse): PublicScheduleResponse {
    return HalamanJadwalLapangan.tampilkanJadwal(schedule);
  }

  static konfirmasiPembatalan(orderId: string): Promise<void> {
    return Sistem.batalkanPemesanan(orderId);
  }

  static async unduhBuktiPemesanan(
    booking: Parameters<typeof Pesanan.siapkanBuktiPemesanan>[0],
  ): Promise<void> {
    HalamanJadwalLapangan.kirimBerkasBukti(await Pesanan.siapkanBuktiPemesanan(booking));
  }
}
