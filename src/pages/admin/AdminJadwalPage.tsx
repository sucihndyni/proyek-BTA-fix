import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, CircleAlert, X } from 'lucide-react';
import { AdminToast, type AdminToastState } from '../../components/admin/AdminToast';
import { CalendarPickerModal } from '../../components/public/CalendarPickerModal';
import {
  ambilDetailPemesan,
  batalkanPerubahan,
  batalkanPesanan,
  DataSlotBelumLengkapError,
  catatPembatalan,
  lihatDetailPemesanan,
  lihatJadwalPenyewaan,
  pilihSlot,
  simpanSlot,
  tampilkanDetailPemesanan,
  tampilkanKonfirmasiPembatalan,
  tampilkanNotifikasiBerhasil,
  tampilkanFormTambahSlot,
  tampilkanJadwalMingguan,
  tampilkanPemberitahuanSlotSedangDipesan,
  tampilkanPesanDataWajibBelumLengkap,
  tutupDetailPemesanan,
  ubahStatusSlot,
} from '../../services/adminApi';
import type { AdminJadwalResponse, AdminJadwalSlot } from '../../types/admin';
import type { HariKey } from '../../types/public';
import {
  HARI_LIST,
  addDaysIso,
  formatFullDateId,
  getCurrentMondayIso,
  getMondayOfWeek,
} from '../../utils/dateFormat';

const SHORT_BULAN_ID = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
];

function formatShortWeekRange(weekStart: string): string {
  const [y1, m1, d1] = weekStart.split('-').map(Number);
  const weekEnd = addDaysIso(weekStart, 6);
  const [y2, m2, d2] = weekEnd.split('-').map(Number);
  if (y1 === y2 && m1 === m2) {
    return `${d1}–${d2} ${SHORT_BULAN_ID[(m1 || 1) - 1]} ${y1}`;
  }
  if (y1 === y2) {
    return `${d1} ${SHORT_BULAN_ID[(m1 || 1) - 1]} – ${d2} ${SHORT_BULAN_ID[(m2 || 1) - 1]} ${y1}`;
  }
  return `${d1} ${SHORT_BULAN_ID[(m1 || 1) - 1]} ${y1} – ${d2} ${SHORT_BULAN_ID[(m2 || 1) - 1]} ${y2}`;
}

function getHariTitle(hari: HariKey): string {
  const item = HARI_LIST.find((h) => h.key === hari);
  return item?.short ?? hari;
}

export const AdminJadwalPage: React.FC = () => {
  const [weekStart, setWeekStart] = useState<string>(() => getCurrentMondayIso());
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [data, setData] = useState<AdminJadwalResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [toast, setToast] = useState<AdminToastState | null>(null);

  // Selected slot drawer state
  const [selectedSlot, setSelectedSlot] = useState<AdminJadwalSlot | null>(null);
  const [isEditingMemberSlot, setIsEditingMemberSlot] = useState(false);
  const [selectedMemberId, setSelectedMemberId] = useState<number | ''>('');
  const [slotNote, setSlotNote] = useState('');
  const [drawerError, setDrawerError] = useState('');
  const [showSlotRequiredError, setShowSlotRequiredError] = useState(false);
  const [isSavingSlot, setIsSavingSlot] = useState(false);

  // Cancel visit booking modal state
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [cancelError, setCancelError] = useState('');
  const [isCancelling, setIsCancelling] = useState(false);

  const loadJadwal = useCallback(async (targetWeekStart = weekStart) => {
    setIsLoading(true);
    setErrorMessage('');
    try {
      const response = await lihatJadwalPenyewaan(targetWeekStart);
      setData(tampilkanJadwalMingguan(response));
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : 'Gagal memuat jadwal penyewaan.',
      );
    } finally {
      setIsLoading(false);
    }
  }, [weekStart]);

  useEffect(() => {
    void loadJadwal(weekStart);
  }, [weekStart, loadJadwal]);

  const slotLookup = useMemo(() => {
    const map = new Map<string, AdminJadwalSlot>();
    for (const slot of data?.slots ?? []) {
      map.set(`${slot.id_lapangan}:${slot.id_sesi}:${slot.hari}`, slot);
    }
    return map;
  }, [data]);

  const openSlotDrawer = (slot: AdminJadwalSlot) => {
    setSelectedSlot(
      slot.display_status === 'tersedia'
        ? tampilkanFormTambahSlot(pilihSlot(slot))
        : slot.display_status === 'terisi_visit'
          ? tampilkanDetailPemesanan(ambilDetailPemesan(lihatDetailPemesanan(slot)))
          : slot,
    );
    setIsEditingMemberSlot(slot.display_status === 'tersedia');
    setSelectedMemberId(slot.id_member ?? '');
    setSlotNote(slot.catatan ?? '');
    setDrawerError('');
    setShowSlotRequiredError(false);
    setShowCancelModal(false);
    setCancelReason('');
    setCancelError('');
  };

  const closeDrawer = () => {
    setSelectedSlot(tutupDetailPemesanan(null));
    setIsEditingMemberSlot(false);
    setDrawerError('');
    setShowSlotRequiredError(false);
    setShowCancelModal(false);
  };

  const handleSaveMemberSlot = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!selectedSlot) return;
    setDrawerError('');

    setIsSavingSlot(true);
    try {
      await simpanSlot(selectedSlot.id_jadwal, {
        status: ubahStatusSlot('terisi_member' as const),
        id_member: selectedMemberId ? Number(selectedMemberId) : null,
        catatan: slotNote.trim() || null,
        tanggal_main: selectedSlot.tanggal_main,
      });
      setToast({
        type: 'success',
        variant: 'slot',
        message: tampilkanNotifikasiBerhasil(
          selectedSlot.display_status === 'tersedia'
            ? 'Slot berhasil ditambahkan'
            : 'Slot berhasil diubah',
        ),
      });
      closeDrawer();
      await loadJadwal(weekStart);
    } catch (error) {
      const message = error instanceof Error ? error.message : '';
      if (error instanceof DataSlotBelumLengkapError) {
        setShowSlotRequiredError(true);
      } else if (message.toLowerCase().includes('slot sudah terisi atau sedang ditahan')) {
        setDrawerError(
          tampilkanPemberitahuanSlotSedangDipesan(
            'Slot sedang dipesan atau menunggu pembayaran. Perubahan ditolak.',
          ),
        );
      } else {
        setToast({
          type: 'error',
          variant: 'slot',
          message:
            selectedSlot.display_status === 'tersedia'
              ? 'Slot gagal ditambah. Silakan coba lagi.'
              : 'Slot gagal diubah. Silakan coba lagi.',
        });
      }
    } finally {
      setIsSavingSlot(false);
    }
  };

  const handleClearMemberSlot = async () => {
    if (!selectedSlot) return;
    setDrawerError('');
    setIsSavingSlot(true);
    try {
      await simpanSlot(selectedSlot.id_jadwal, {
        status: 'kosong',
        id_member: null,
        catatan: null,
        tanggal_main: selectedSlot.tanggal_main,
      });
      setToast({
        type: 'success',
        variant: 'slot',
        message: 'Slot berhasil dikosongkan',
      });
      closeDrawer();
      await loadJadwal(weekStart);
    } catch (error) {
      setToast({
        type: 'error',
        variant: 'slot',
        message: 'Slot gagal dikosongkan. Silakan coba lagi.',
      });
    } finally {
      setIsSavingSlot(false);
    }
  };

  const handleConfirmCancelVisit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!selectedSlot?.pemesanan) return;
    setCancelError('');

    setIsCancelling(true);
    try {
      await batalkanPesanan(
        selectedSlot.pemesanan.id_pemesanan,
        catatPembatalan(cancelReason.trim()),
      );
      setToast({ type: 'success', message: tampilkanNotifikasiBerhasil('Pemesanan visit berhasil dibatalkan.') });
      closeDrawer();
      await loadJadwal(weekStart);
    } catch (error) {
      setCancelError(
        error instanceof Error ? error.message : 'Gagal membatalkan pemesanan.',
      );
    } finally {
      setIsCancelling(false);
    }
  };

  return (
    <div className="mx-auto flex max-w-[1136px] flex-col gap-[20px]">
      <AdminToast toast={toast} onClose={() => setToast(null)} />

      <div>
        <h1 className="m-0 text-[26px] font-semibold leading-[1.2] tracking-[-0.02em] text-[var(--color-ink)] md:text-[28px]">
          Jadwal Penyewaan Lapangan
        </h1>
        <p className="mt-2 mb-0 text-[14px] text-[var(--color-muted)]">
          Pantau ketersediaan lapangan dan kelola pemesanan setiap minggu.
        </p>
      </div>

      {/* Week Navigation (Figma 365:12789) */}
      <div className="flex items-center gap-4">
        <button
          type="button"
          aria-label="Minggu sebelumnya"
          onClick={() => setWeekStart((prev) => addDaysIso(prev, -7))}
          className="flex size-[44px] shrink-0 cursor-pointer items-center justify-center rounded-[12px] border border-[#dde1d8] bg-white text-[#14231c] transition-colors hover:bg-[#f4f5f1]"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={() => setCalendarOpen(true)}
          className="min-h-[44px] cursor-pointer border-0 bg-transparent px-4 text-[14px] font-semibold leading-[20px] text-[#14231c] transition-colors hover:text-[#3f5b0a]"
        >
          {formatShortWeekRange(weekStart)}
        </button>

        <button
          type="button"
          aria-label="Minggu berikutnya"
          onClick={() => setWeekStart((prev) => addDaysIso(prev, 7))}
          className="flex size-[44px] shrink-0 cursor-pointer items-center justify-center rounded-[12px] border border-[#dde1d8] bg-white text-[#14231c] transition-colors hover:bg-[#f4f5f1]"
        >
          <ChevronRight className="h-4 w-4" />
        </button>

        <p className="ml-auto m-0 hidden text-[12px] font-semibold leading-[20px] tracking-[0.08em] text-[var(--color-ink)] lg:block">
          LAPANGAN 1 · LAPANGAN 2 · LAPANGAN 3
        </p>
      </div>

      {errorMessage && (
        <div className="rounded-[12px] border border-[#f5c2c0] bg-[#fdecea] px-5 py-4 text-[14px] text-[#b42318]">
          {errorMessage}
        </div>
      )}

      {/* Official BTA Weekly Matrix (Figma 438:6878) */}
      <div className="flex flex-col gap-[24px]">
        {isLoading ? (
          [1, 2, 3].map((item) => (
            <div key={item} className="h-[428px] animate-pulse rounded-[24px] bg-white/70" />
          ))
        ) : (
          (data?.lapangan ?? []).map((court) => (
            <section
              key={court.id_lapangan}
              className="flex flex-col gap-[8px] rounded-[24px] bg-white p-[12px] md:p-[16px]"
            >
              <h2 className="m-0 px-[4px] pt-[4px] text-[14px] font-semibold leading-[20px] text-[var(--color-ink)]">
                {court.nama_lapangan}
              </h2>

              <div className="overflow-x-auto">
                <div className="flex min-w-[820px] flex-col gap-[4px]">
                  {/* Column Headers */}
                  <div className="flex h-[32px] items-center text-[12px] leading-[16px] text-[var(--color-ink)]">
                    <div className="w-[112px] shrink-0 px-[4px]">Waktu</div>
                    {HARI_LIST.map((h) => (
                      <div key={h.key} className="flex-1 text-center font-normal">
                        {h.label}
                      </div>
                    ))}
                  </div>

                  {/* Session Rows */}
                  {(data?.sesi ?? []).map((sesi) => (
                    <div key={sesi.id_sesi} className="flex h-[80px] items-center gap-[4px]">
                      <div className="w-[112px] shrink-0 px-[4px] text-[12px] leading-[16px] text-[var(--color-ink)]">
                        <p className="m-0">{sesi.nama_sesi}</p>
                        <p className="m-0 text-[var(--color-muted)]">
                          {Number(sesi.durasi_jam)} jam
                        </p>
                      </div>

                      {HARI_LIST.map((h) => {
                        const slot = slotLookup.get(
                          `${court.id_lapangan}:${sesi.id_sesi}:${h.key as HariKey}`,
                        );
                        if (!slot) {
                          return <div key={h.key} className="h-[80px] flex-1" />;
                        }

                        const isSelected =
                          selectedSlot?.id_jadwal === slot.id_jadwal &&
                          selectedSlot?.tanggal_main === slot.tanggal_main;

                        let cellClasses =
                          'bg-[var(--color-available-bg)] text-[var(--color-available)] hover:brightness-95';
                        if (isSelected) {
                          cellClasses = 'bg-[var(--color-deep)] text-white';
                        } else if (slot.display_status === 'terisi_member') {
                          cellClasses =
                            'bg-[var(--color-occupied-bg)] text-[var(--color-occupied)] hover:brightness-95';
                        } else if (slot.display_status === 'terisi_visit') {
                          cellClasses =
                            'bg-[var(--color-red-bg)] text-[var(--color-red)] hover:brightness-95';
                        } else if (slot.display_status === 'menunggu_pembayaran') {
                          cellClasses =
                            'bg-[var(--color-amber-bg)] text-[var(--color-amber)] hover:brightness-95';
                        }

                        return (
                          <button
                            key={h.key}
                            type="button"
                            onClick={() => openSlotDrawer(slot)}
                            className={`flex h-[80px] flex-1 cursor-pointer flex-col items-center justify-center gap-[8px] rounded-[12px] p-[8px] text-center text-[12px] leading-[16px] transition-all ${cellClasses}`}
                          >
                            <span className="w-full truncate font-medium">
                              {slot.label_nama}
                            </span>
                            <span className="w-full truncate">
                              {slot.label_keterangan}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  ))}
                </div>
              </div>
            </section>
          ))
        )}
      </div>

      {calendarOpen && (
        <CalendarPickerModal
          selectedDate={weekStart}
          onSelectDate={(isoDate) => setWeekStart(getMondayOfWeek(isoDate))}
          onClose={() => setCalendarOpen(false)}
        />
      )}

      {/* Legend Bottom (Figma 365:12803) */}
      <p className="m-0 text-[12px] leading-[16px] text-[var(--color-muted)]">
        SLOT · Tersedia &nbsp;|&nbsp; Member · Jadwal tetap &nbsp;|&nbsp; Visit · Pemesanan lunas &nbsp;|&nbsp; MENUNGGU · Pembayaran QRIS
      </p>

      {/* Side Drawer */}
      {selectedSlot && (
        <div
          className="fixed inset-0 z-40 flex justify-end bg-[#0d1914]/45"
          onClick={closeDrawer}
        >
          <aside
            onClick={(e) => e.stopPropagation()}
            className="flex h-full w-full max-w-[440px] flex-col border-l border-[#e5dfd2] bg-white shadow-2xl sm:rounded-l-[20px]"
          >
            <div className="flex items-center justify-between px-6 pt-6 pb-2">
              <h2 className="m-0 text-[22px] font-semibold leading-[30px] text-[#14231c]">
                {selectedSlot.display_status === 'tersedia' && 'Tambah Slot'}
                {selectedSlot.display_status === 'terisi_member' &&
                  (isEditingMemberSlot ? 'Ubah Slot' : 'Detail Pemesan')}
                {selectedSlot.display_status === 'terisi_visit' &&
                  'Detail Pemesanan · Visit'}
                {selectedSlot.display_status === 'menunggu_pembayaran' &&
                  'Menunggu Pembayaran'}
              </h2>
              <button
                type="button"
                aria-label="Tutup panel"
                onClick={closeDrawer}
                className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-[10px] text-[#14231c] transition-colors hover:bg-[#f4f5f1]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-4">
              {/* Konteks Slot */}
              <div className="rounded-[16px] bg-[#f4f0e7] p-[18px]">
                <p className="m-0 text-[14px] font-semibold uppercase text-[#14231c]">
                  {selectedSlot.nama_lapangan}
                </p>
                <p className="mt-2 mb-0 text-[14px] leading-[21px] text-[#566359]">
                  {formatFullDateId(selectedSlot.tanggal_main)}
                  <br />
                  {selectedSlot.nama_sesi} ·{' '}
                  {selectedSlot.pemesanan?.durasi_jam ?? selectedSlot.durasi_jam ?? 2} jam
                </p>
              </div>

              {selectedSlot.display_status === 'terisi_member' &&
                !isEditingMemberSlot && (
                  <div className="mt-6 space-y-5">
                    {drawerError && (
                      <div
                        role="alert"
                        className={`rounded-[12px] border px-[16px] py-[18px] text-[14px] leading-[21px] ${drawerError.startsWith('Slot sedang dipesan') ? 'border-[#f4dfad] bg-[#fff3d1] text-[#8b5b08]' : 'border-[#f5c2c0] bg-[#fdecea] text-[#b42318]'}`}
                      >
                        {drawerError}
                      </div>
                    )}
                    <div>
                      <p className="m-0 text-[12px] text-[#566359]">Nama pemesan</p>
                      <p className="mt-1.5 mb-0 text-[14px] font-semibold text-[#14231c]">
                        {selectedSlot.nama_member}
                      </p>
                    </div>
                    <div>
                      <p className="m-0 text-[12px] text-[#566359]">Kontak</p>
                      <p className="mt-1.5 mb-0 text-[14px] text-[#14231c]">
                        {selectedSlot.member_detail?.kontak &&
                        selectedSlot.member_detail.kontak !== '-'
                          ? selectedSlot.member_detail.kontak
                          : 'Belum dicantumkan'}
                      </p>
                    </div>
                    <div>
                      <p className="m-0 text-[12px] text-[#566359]">Status</p>
                      <div className="mt-1.5">
                        <span className="inline-flex rounded-[8px] bg-[#ddf1e4] px-3 py-1 text-[13px] font-medium text-[#1b6b3a]">
                          Member
                        </span>
                      </div>
                    </div>
                    <div>
                      <p className="m-0 text-[12px] text-[#566359]">Durasi</p>
                      <p className="mt-1.5 mb-0 text-[14px] text-[#14231c]">
                        {selectedSlot.durasi_jam ?? 2} jam
                      </p>
                    </div>
                    {selectedSlot.catatan && (
                      <div>
                        <p className="m-0 text-[12px] text-[#566359]">Catatan jadwal</p>
                        <p className="mt-1.5 mb-0 text-[14px] text-[#14231c]">
                          {selectedSlot.catatan}
                        </p>
                      </div>
                    )}
                  </div>
                )}

              {(selectedSlot.display_status === 'tersedia' ||
                (selectedSlot.display_status === 'terisi_member' &&
                  isEditingMemberSlot)) && (
                <form
                  id="slot-member-form"
                  onSubmit={(e) => void handleSaveMemberSlot(e)}
                  className="mt-5 space-y-4"
                >
                  {showSlotRequiredError && !selectedMemberId && (
                    <div
                      role="alert"
                      className="rounded-[12px] border border-[#f5c2c0] bg-[#fdecea] px-[16px] py-[18px] text-[14px] leading-[21px] text-[#b42318]"
                    >
                      {tampilkanPesanDataWajibBelumLengkap('Informasi wajib belum lengkap')}
                    </div>
                  )}
                  {drawerError && (
                      <div
                      role="alert"
                      className={`rounded-[12px] border px-[16px] py-[18px] text-[14px] leading-[21px] ${drawerError.startsWith('Slot sedang dipesan') ? 'border-[#f4dfad] bg-[#fff3d1] text-[#8b5b08]' : 'border-[#f5c2c0] bg-[#fdecea] text-[#b42318]'}`}
                    >
                      {drawerError}
                    </div>
                  )}

                  <div>
                    <label className="block text-[14px] font-semibold text-[#1c2b24]">
                      Nama pengguna slot*
                    </label>
                    <div className="relative mt-[8px]">
                      <select
                        value={selectedMemberId}
                        onChange={(e) => {
                          setSelectedMemberId(e.target.value ? Number(e.target.value) : '');
                          setShowSlotRequiredError(false);
                        }}
                        className={`h-[52px] w-full appearance-none rounded-[12px] border bg-white px-[16px] pr-[48px] text-[15px] text-[#566359] focus:outline-none ${showSlotRequiredError && !selectedMemberId ? 'border-[#e5534b]' : 'border-[#e5dfd2] focus:border-[#294f3a]'}`}
                      >
                        <option value="">Pilih nama member</option>
                        {(data?.members ?? []).map((member) => (
                          <option key={member.id_member} value={member.id_member}>
                            {member.nama_member}
                          </option>
                        ))}
                      </select>
                      <img
                        src="/assets/icon-chevron-figma.svg"
                        alt=""
                        className="pointer-events-none absolute right-[16px] top-[14px] h-[24px] w-[24px]"
                      />
                      {showSlotRequiredError && !selectedMemberId && (
                        <CircleAlert className="pointer-events-none absolute right-[44px] top-[16px] h-[20px] w-[20px] text-[#c0392b]" />
                      )}
                    </div>
                    {showSlotRequiredError && !selectedMemberId && (
                      <p className="mb-0 mt-[8px] text-[12px] leading-[16px] text-[#c0392b]">
                        Nama pengguna slot wajib diisi.
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="block text-[14px] font-medium text-[#14231c]">
                      Status
                    </label>
                    <div className="mt-[8px] flex h-[52px] w-full items-center rounded-[12px] border border-[#e5dfd2] bg-white px-[16px] text-[15px] text-[#566359]">
                      Member
                    </div>
                  </div>

                  <div>
                    <label className="block text-[14px] font-medium text-[#14231c]">
                      Catatan (opsional)
                    </label>
                    <textarea
                      rows={3}
                      value={slotNote}
                      onChange={(e) => setSlotNote(e.target.value)}
                      placeholder="Tambahkan catatan jadwal rutin jika diperlukan"
                      className="mt-[8px] w-full rounded-[12px] border border-[#e5dfd2] bg-white p-[16px] text-[15px] text-[#14231c] placeholder:text-[#68746b] focus:border-[#294f3a] focus:outline-none"
                    />
                  </div>
                  <p className="m-0 border-t border-[#e5dfd2] pt-[16px] text-[12px] leading-[18px] text-[#68746b]">
                    Perubahan berlaku untuk slot ini saja.
                  </p>
                </form>
              )}

              {selectedSlot.display_status === 'terisi_visit' &&
                selectedSlot.pemesanan && (
                  <div className="mt-6 space-y-5">
                    <div>
                      <p className="m-0 text-[12px] text-[#566359]">Kode pemesanan</p>
                      <p className="mt-1.5 mb-0 text-[14px] font-semibold text-[#14231c]">
                        {selectedSlot.pemesanan.kode_pemesanan}
                      </p>
                    </div>
                    <div>
                      <p className="m-0 text-[12px] text-[#566359]">Nama pemesan</p>
                      <p className="mt-1.5 mb-0 text-[14px] font-semibold text-[#14231c]">
                        {selectedSlot.pemesanan.nama_pemesan}
                      </p>
                    </div>
                    <div>
                      <p className="m-0 text-[12px] text-[#566359]">Nomor WhatsApp</p>
                      <p className="mt-1.5 mb-0 text-[14px] text-[#14231c]">
                        {selectedSlot.pemesanan.no_whatsapp}
                      </p>
                    </div>
                    <div>
                      <p className="m-0 text-[12px] text-[#566359]">Tanggal main</p>
                      <p className="mt-1.5 mb-0 text-[14px] text-[#14231c]">
                        {formatFullDateId(selectedSlot.pemesanan.tanggal_main)}
                      </p>
                    </div>
                    <div>
                      <p className="m-0 text-[12px] text-[#566359]">Status pembayaran</p>
                      <div className="mt-1.5 flex h-[36px] w-full items-center rounded-[8px] bg-[#ddf1e4] px-3.5 text-[13px] font-medium text-[#1b6b3a]">
                        Lunas
                      </div>
                    </div>
                    <div>
                      <p className="m-0 text-[12px] text-[#566359]">Status pesanan</p>
                      <div className="mt-1.5 flex h-[36px] w-full items-center rounded-[8px] bg-[#ddf1e4] px-3.5 text-[13px] font-medium text-[#1b6b3a]">
                        {selectedSlot.pemesanan.status_pesanan}
                      </div>
                    </div>
                    <div>
                      <p className="m-0 text-[12px] text-[#566359]">Durasi</p>
                      <p className="mt-1.5 mb-0 text-[14px] text-[#14231c]">
                        {selectedSlot.pemesanan.durasi_jam ?? selectedSlot.durasi_jam ?? 2} jam
                      </p>
                    </div>
                  </div>
                )}

              {selectedSlot.display_status === 'menunggu_pembayaran' &&
                selectedSlot.pembayaran_pending && (
                  <div className="mt-5 space-y-3 rounded-[12px] border border-[#f5d58c] bg-[#fff9ea] p-4 text-[13px] text-[#8a5a00]">
                    <p className="m-0 font-semibold">
                      Slot sedang ditahan sementara untuk pembayaran QRIS pengunjung.
                    </p>
                    <p className="m-0">Order ID: {selectedSlot.pembayaran_pending.order_id}</p>
                    <p className="m-0">Pemesan: {selectedSlot.pembayaran_pending.nama_pemesan}</p>
                    <p className="m-0">WhatsApp: {selectedSlot.pembayaran_pending.no_whatsapp}</p>
                  </div>
                )}
            </div>

            {/* Drawer Footer */}
            <div className="border-t border-[#dde1d8] px-6 py-4">
              {selectedSlot.display_status === 'terisi_member' &&
                !isEditingMemberSlot && (
                  <div className="flex flex-col gap-2.5">
                    <button
                      type="button"
                      onClick={() => setIsEditingMemberSlot(true)}
                      className="h-[48px] w-full cursor-pointer rounded-full border-[1.5px] border-[#294f3a] bg-white px-4 text-[14px] font-semibold text-[#294f3a] hover:bg-[#f4f8f5]"
                    >
                      Ubah
                    </button>
                    <button
                      type="button"
                      disabled={isSavingSlot}
                      onClick={() => void handleClearMemberSlot()}
                      className="h-[48px] w-full cursor-pointer rounded-full bg-[#a4281b] px-4 text-[14px] font-semibold text-white hover:bg-[#8a1f14] disabled:opacity-60"
                    >
                      {isSavingSlot ? 'Memproses...' : 'Batalkan Pesanan'}
                    </button>
                    <p className="m-0 text-center text-[12px] text-[#566359]">
                      Pembatalan akan mengosongkan slot ini
                    </p>
                  </div>
                )}

              {(selectedSlot.display_status === 'tersedia' ||
                (selectedSlot.display_status === 'terisi_member' &&
                  isEditingMemberSlot)) && (
                <div className="flex flex-col gap-2.5">
                  <div className="flex gap-3">
                    <button
                      type="submit"
                      form="slot-member-form"
                      disabled={isSavingSlot}
                      className={`h-[48px] flex-1 rounded-full px-4 text-[14px] font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${selectedMemberId ? 'bg-[#294f3a] text-white hover:bg-[#1f4d36]' : 'bg-[#e7e4db] text-[#566359]'}`}
                    >
                      {isSavingSlot ? 'Menyimpan...' : 'Simpan'}
                    </button>
                    <button
                      type="button"
                      disabled={isSavingSlot}
                      onClick={() => {
                        if (selectedSlot.display_status === 'terisi_member') {
                          setIsEditingMemberSlot(false);
                          setDrawerError('');
                        } else {
                          batalkanPerubahan();
                          closeDrawer();
                        }
                      }}
                      className="h-[48px] flex-1 rounded-full border-[1.5px] border-[#294f3a] bg-white px-4 text-[14px] font-semibold text-[#294f3a] hover:bg-[#f4f8f5]"
                    >
                      Batal
                    </button>
                  </div>
                </div>
              )}

              {selectedSlot.display_status === 'terisi_visit' && (
                <div className="space-y-3">
                  <button
                    type="button"
                    onClick={() => {
                      setCancelReason('');
                      setCancelError('');
                      setShowCancelModal(tampilkanKonfirmasiPembatalan(true));
                    }}
                    className="h-[48px] w-full cursor-pointer rounded-[10px] bg-[#a4281b] px-4 text-[14px] font-semibold text-white hover:bg-[#8a1f14]"
                  >
                    Batalkan Pesanan
                  </button>
                  <p className="m-0 text-center text-[12px] text-[#566359]">
                    Pembatalan akan mengosongkan slot ini
                  </p>
                </div>
              )}

              {selectedSlot.display_status === 'menunggu_pembayaran' && (
                <button
                  type="button"
                  onClick={closeDrawer}
                  className="h-[48px] w-full rounded-[10px] border border-[#dde1d8] bg-white px-4 text-[14px] font-medium text-[#14231c] hover:bg-[#f4f5f1]"
                >
                  Tutup
                </button>
              )}
            </div>
          </aside>
        </div>
      )}

      {/* Modal Batalkan Pesanan Visit */}
      {showCancelModal && selectedSlot?.pemesanan && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0d1914]/55 p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={(e) => void handleConfirmCancelVisit(e)}
            className="w-full max-w-[528px] rounded-[18px] border border-[#e5dfd2] bg-white p-5 shadow-xl"
          >
            <h2 className="m-0 text-[18px] font-semibold leading-[24px] text-[#14231c]">
              Batalkan pesanan?
            </h2>
            <p className="mt-4 mb-0 text-[11px] leading-[16px] text-[#566359]">
              {selectedSlot.pemesanan.nama_pemesan} · {selectedSlot.nama_lapangan} ·{' '}
              {getHariTitle(selectedSlot.hari as HariKey)} · {selectedSlot.nama_sesi}
            </p>

            {cancelError && (
              <div className="mt-3 rounded-[8px] border border-[#f5c2c0] bg-[#fdecea] px-3.5 py-2.5 text-[13px] text-[#b42318]">
                {cancelError}
              </div>
            )}

            <div className="mt-5">
              <label className="block text-[11px] font-semibold text-[#14231c]">
                Catatan pembatalan (opsional)
              </label>
              <textarea
                rows={1}
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                placeholder="Contoh: pemesan meminta pembatalan"
                className="mt-1.5 h-[44px] w-full resize-none rounded-[10px] border border-[#e5dfd2] bg-white px-3 py-2.5 text-[12px] text-[#14231c] placeholder:text-[#566359] focus:border-[#1f4d36] focus:outline-none"
              />
            </div>

            <div className="mt-4 flex gap-3">
              <button
                type="button"
                disabled={isCancelling}
                onClick={() => setShowCancelModal(false)}
                className="h-[38px] flex-[0.8] rounded-full border border-[#294f3a] bg-white px-4 text-[12px] font-semibold text-[#294f3a] transition-colors hover:bg-[#f4f8f5] disabled:opacity-60"
              >
                Tidak
              </button>
              <button
                type="submit"
                disabled={isCancelling}
                className="h-[38px] flex-1 rounded-full bg-[#a93626] px-4 text-[12px] font-semibold text-white transition-colors hover:bg-[#912d20] disabled:opacity-60"
              >
                {isCancelling ? 'Membatalkan...' : 'Ya, Batalkan'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
