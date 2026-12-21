import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { CircleAlert, Plus } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { AdminToast, type AdminToastState } from '../../components/admin/AdminToast';
import {
  aktifkanMember,
  batalkanPengisian,
  cekDuplikatDataMember,
  cariMember,
  konfirmasiNonaktifkanMember,
  lihatDataMember,
  lihatSemuaMember,
  simpanDataMember,
  tambahMember,
  tampilkanDaftarMember,
  tampilkanDataMember,
  tampilkanFormDataMember,
  tampilkanKonfirmasiAktifkan,
  tampilkanKonfirmasiNonaktif,
  tampilkanNotifikasiBerhasil,
  tampilkanPemberitahuanMemberTidakDitemukan,
  tampilkanPeringatanDataDuplikat,
  tampilkanPilihanTindakan,
  updateAdminMember,
} from '../../services/adminApi';
import type { AdminMemberItem, AdminMemberListResponse } from '../../types/admin';
import { formatMonthYearId, formatRupiah } from '../../utils/dateFormat';

interface AdminDataMemberPageProps {
  onNotificationsUpdated?: () => Promise<void> | void;
}

interface ScheduleDraftRow {
  key: string;
  id_lapangan: number | '';
  id_jadwal: number | '';
}

interface MemberFormState {
  nama_member: string;
  jenis_member: '' | 'klub' | 'perorangan' | 'instansi';
  nama_penanggung_jawab: string;
  kontak: string;
  tanggal_bergabung: string;
  iuran_bulanan: string;
  jadwalRows: ScheduleDraftRow[];
}

const PAGE_SIZE = 8;

const JENIS_LABEL: Record<AdminMemberItem['jenis_member'], string> = {
  klub: 'Klub',
  perorangan: 'Perorangan',
  instansi: 'Instansi',
};

const MEMBER_SESSION_RATE = 250_000;

function calculateMonthlyMemberFee(scheduleDays: string[]): number {
  return scheduleDays.length * 4 * MEMBER_SESSION_RATE;
}

function todayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function formatWhatsAppForDisplay(value: string): string {
  const digits = value.replace(/\D/g, '');
  if (digits.length <= 4) return digits;
  if (digits.length <= 8) return `${digits.slice(0, 4)}-${digits.slice(4)}`;
  return `${digits.slice(0, 4)}-${digits.slice(4, 8)}-${digits.slice(8)}`;
}

export const AdminDataMemberPage: React.FC<AdminDataMemberPageProps> = ({
  onNotificationsUpdated,
}) => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [data, setData] = useState<AdminMemberListResponse | null>(null);
  const [searchInput, setSearchInput] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [toast, setToast] = useState<AdminToastState | null>(null);

  // Action menu & confirmation modal
  const [openMenuId, setOpenMenuId] = useState<number | null>(null);
  const [menuPosition, setMenuPosition] = useState<{ top: number; left: number } | null>(null);
  const isSearchActive = Boolean(debouncedQuery.trim());
  const [statusTarget, setStatusTarget] = useState<AdminMemberItem | null>(null);
  const [isTogglingStatus, setIsTogglingStatus] = useState(false);

  // Form mode: null = list view, 'create' = add, AdminMemberItem = edit
  const [formMode, setFormMode] = useState<'create' | AdminMemberItem | null>(null);
  const [form, setForm] = useState<MemberFormState>({
    nama_member: '',
    jenis_member: 'klub',
    nama_penanggung_jawab: '',
    kontak: '',
    tanggal_bergabung: todayIso(),
    iuran_bulanan: '',
    jadwalRows: [],
  });
  const [formError, setFormError] = useState('');
  const [showRequiredErrors, setShowRequiredErrors] = useState(false);
  const [duplicateMemberError, setDuplicateMemberError] = useState<{
    nama_member: boolean;
    kontak: boolean;
  } | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const tampilkanSemuaRef = useRef(false);

  useEffect(() => {
    if (!searchParams.has('mode')) {
      setFormMode(null);
    }
  }, [searchParams]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedQuery(searchInput);
      setCurrentPage(1);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const loadMembers = useCallback(async (query = debouncedQuery) => {
    const tampilkanSemua = tampilkanSemuaRef.current;
    tampilkanSemuaRef.current = false;
    setIsLoading(true);
    setErrorMessage('');
    try {
      const response = query
        ? await cariMember(query)
        : tampilkanSemua
          ? await lihatSemuaMember()
          : await lihatDataMember();
      setData(query ? tampilkanDataMember(response) : tampilkanDaftarMember(response));
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : 'Gagal memuat daftar member.',
      );
    } finally {
      setIsLoading(false);
    }
  }, [debouncedQuery]);

  useEffect(() => {
    void loadMembers(debouncedQuery);
  }, [debouncedQuery, loadMembers]);

  useEffect(() => {
    if (formMode === null) return undefined;
    const namaMember = form.nama_member.trim();
    const kontak = form.kontak.replace(/\D/g, '');
    if (!namaMember && !kontak) {
      setDuplicateMemberError(null);
      return undefined;
    }

    let isCurrent = true;
    const timer = window.setTimeout(() => {
      void cekDuplikatDataMember(
        namaMember,
        kontak,
        formMode === 'create' ? undefined : formMode.id_member,
      )
        .then((fields) => {
          if (!isCurrent) return;
          setDuplicateMemberError(
            fields.nama_member || fields.kontak ? fields : null,
          );
        })
        .catch(() => {
          if (isCurrent) setDuplicateMemberError(null);
        });
    }, 300);

    return () => {
      isCurrent = false;
      window.clearTimeout(timer);
    };
  }, [form.nama_member, form.kontak, formMode]);

  useEffect(() => {
    const closeMenu = () => {
      setOpenMenuId(null);
      setMenuPosition(null);
    };
    if (openMenuId !== null) {
      window.addEventListener('click', closeMenu);
      return () => window.removeEventListener('click', closeMenu);
    }
    return undefined;
  }, [openMenuId]);

  const toggleMemberMenu = (memberId: number, row: HTMLTableRowElement) => {
    if (openMenuId === memberId) {
      setOpenMenuId(null);
      setMenuPosition(null);
      return;
    }

    setOpenMenuId(tampilkanPilihanTindakan(memberId));
    if (!isSearchActive) {
      setMenuPosition(null);
      return;
    }

    const statusCell = row.querySelector('td:last-child');
    if (!statusCell) return;
    const bounds = statusCell.getBoundingClientRect();
    const menuHeight = 112;
    const menuWidth = 176;
    setMenuPosition({
      top: Math.min(bounds.bottom + 8, window.innerHeight - menuHeight - 12),
      left: Math.max(
        32,
        Math.min(bounds.right - menuWidth - 64, window.innerWidth - menuWidth - 32),
      ),
    });
  };

  const members = data?.members ?? [];
  const currentMonth = new Date();
  const currentMonthLabel = formatMonthYearId(
    currentMonth.getFullYear(),
    currentMonth.getMonth(),
  );
  const currentPeriod = `${currentMonth.getFullYear()}-${String(currentMonth.getMonth() + 1).padStart(2, '0')}-01`;
  const feePeriod =
    formMode === 'create'
      ? `${form.tanggal_bergabung.slice(0, 7)}-01`
      : currentPeriod;
  const chosenScheduleDays = form.jadwalRows.flatMap((row) => {
    if (typeof row.id_jadwal !== 'number') return [];
    const schedule = data?.jadwal_options.find((item) => item.id_jadwal === row.id_jadwal);
    return schedule ? [schedule.hari] : [];
  });
  const calculatedFee = calculateMonthlyMemberFee(chosenScheduleDays);
  const selectedScheduleIds = form.jadwalRows
    .map((row) => row.id_jadwal)
    .filter((id): id is number => typeof id === 'number');
  const phoneDigits = form.kontak.replace(/\D/g, '');
  const isFeeValid =
    formMode !== 'create' ||
    form.iuran_bulanan.trim() === '' ||
    (Number.isFinite(Number(form.iuran_bulanan)) && Number(form.iuran_bulanan) >= 0);
  const isFormComplete =
    form.nama_member.trim().length > 0 &&
    Boolean(form.jenis_member) &&
    form.nama_penanggung_jawab.trim().length > 0 &&
    phoneDigits.length >= 8 &&
    Boolean(form.tanggal_bergabung) &&
    isFeeValid &&
    new Set(selectedScheduleIds).size === selectedScheduleIds.length;
  const totalPages = Math.max(1, Math.ceil(members.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedMembers = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return members.slice(start, start + PAGE_SIZE);
  }, [members, safePage]);

  const openCreateForm = () => {
    setForm({
      nama_member: '',
      jenis_member: '',
      nama_penanggung_jawab: '',
      kontak: '',
      tanggal_bergabung: todayIso(),
      iuran_bulanan: '',
      jadwalRows: [
        {
          key: `row-${Date.now()}`,
          id_lapangan: '',
          id_jadwal: '',
        },
      ],
    });
    setFormError('');
    setShowRequiredErrors(false);
    setDuplicateMemberError(null);
    setFormMode(tampilkanFormDataMember(tambahMember()));
    setSearchParams({ mode: 'tambah' });
  };

  const openEditForm = (member: AdminMemberItem) => {
    setForm({
      nama_member: member.nama_member,
      jenis_member: member.jenis_member,
      nama_penanggung_jawab: member.nama_penanggung_jawab,
      kontak: member.kontak,
      tanggal_bergabung: member.tanggal_bergabung.slice(0, 10),
      iuran_bulanan: String(member.iuran_bulanan ?? 0),
      jadwalRows:
        member.jadwal.length > 0
          ? member.jadwal.map((slot, index) => ({
              key: `edit-${slot.id_jadwal}-${index}`,
              id_lapangan: slot.id_lapangan,
              id_jadwal: slot.id_jadwal,
            }))
          : [
              {
                key: `edit-empty-${Date.now()}`,
              id_lapangan: '',
                id_jadwal: '',
              },
            ],
    });
    setFormError('');
    setShowRequiredErrors(false);
    setDuplicateMemberError(null);
    setFormMode(member);
    setOpenMenuId(null);
    setSearchParams({ mode: 'ubah' });
  };

  const closeForm = () => {
    setFormMode(null);
    setShowRequiredErrors(false);
    setDuplicateMemberError(null);
    setSearchParams({});
  };

  const addScheduleRow = () => {
    setForm((prev) => ({
      ...prev,
      jadwalRows: [
        ...prev.jadwalRows,
        {
          key: `row-${Date.now()}-${prev.jadwalRows.length}`,
          id_lapangan: '',
          id_jadwal: '',
        },
      ],
    }));
  };

  const removeScheduleRow = (key: string) => {
    setForm((prev) => ({
      ...prev,
      jadwalRows: prev.jadwalRows.filter((row) => row.key !== key),
    }));
  };

  const handleSubmitForm = async (event: React.FormEvent) => {
    event.preventDefault();
    setFormError('');
    setShowRequiredErrors(true);

    if (!form.nama_member.trim()) {
      return;
    }
    if (!form.jenis_member) return;
    if (!form.nama_penanggung_jawab.trim()) return;
    const cleanPhone = form.kontak.replace(/\s+/g, '');
    if (!cleanPhone) return;
    if (cleanPhone.replace(/\D/g, '').length < 8) {
      setFormError('Nomor kontak (WhatsApp) minimal 8 digit.');
      return;
    }
    if (!form.tanggal_bergabung) return;
    if (formMode === 'create' && form.iuran_bulanan.trim() !== '' && !Number.isFinite(Number(form.iuran_bulanan))) {
      setFormError('Iuran bulanan harus berupa angka.');
      return;
    }
    const chosenJadwalIds = form.jadwalRows
      .map((row) => row.id_jadwal)
      .filter((val): val is number => typeof val === 'number');

    if (new Set(chosenJadwalIds).size !== chosenJadwalIds.length) {
      setFormError('Terdapat pilihan slot jadwal yang duplikat.');
      return;
    }

    setIsSubmitting(true);
    try {
      const payload = {
        nama_member: form.nama_member.trim(),
        jenis_member: form.jenis_member as 'klub' | 'perorangan' | 'instansi',
        nama_penanggung_jawab: form.nama_penanggung_jawab.trim(),
        kontak: cleanPhone,
        tanggal_bergabung: form.tanggal_bergabung,
        iuran_bulanan:
          formMode === 'create' ? Number(form.iuran_bulanan) || 0 : calculatedFee,
        jadwal_ids: chosenJadwalIds,
      };

      if (formMode === 'create') {
        await simpanDataMember(payload);
        setToast({
          type: 'success',
          variant: 'member',
          message: tampilkanNotifikasiBerhasil('Data member berhasil ditambahkan'),
        });
      } else if (formMode) {
        await updateAdminMember(formMode.id_member, payload);
        setToast({
          type: 'success',
          variant: 'member',
          message: tampilkanNotifikasiBerhasil('Data member berhasil diperbarui'),
        });
      }

      closeForm();
      await loadMembers(debouncedQuery);
      await onNotificationsUpdated?.();
    } catch (error) {
      const message = error instanceof Error ? error.message : '';
      if (
        message.toLowerCase().includes('sudah terdaftar') ||
        message.toLowerCase().includes('sudah digunakan')
      ) {
        const duplicateFields = (error as Error & {
          duplicateFields?: { nama_member?: boolean; kontak?: boolean };
        }).duplicateFields;
        setDuplicateMemberError({
          nama_member: duplicateFields?.nama_member ?? false,
          kontak: duplicateFields?.kontak ?? false,
        });
      } else {
        setToast({
          type: 'error',
          variant: 'member',
          message:
            formMode === 'create'
              ? 'Gagal menambahkan data member. Periksa kembali isian atau coba lagi.'
              : 'Gagal memperbarui data member. Silakan coba beberapa saat lagi.',
        });
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmToggleStatus = async () => {
    if (!statusTarget) return;
    setIsTogglingStatus(true);
    const nextStatus = statusTarget.status === 'aktif' ? 'nonaktif' : 'aktif';
    try {
      await (nextStatus === 'aktif'
        ? aktifkanMember(statusTarget.id_member)
        : konfirmasiNonaktifkanMember(statusTarget.id_member));
      setToast({
        type: 'success',
        message:
          tampilkanNotifikasiBerhasil(
            nextStatus === 'nonaktif'
              ? `${statusTarget.nama_member} berhasil dinonaktifkan.`
              : `${statusTarget.nama_member} berhasil diaktifkan kembali.`,
          ),
      });
      setStatusTarget(null);
      await loadMembers(debouncedQuery);
      await onNotificationsUpdated?.();
    } catch (error) {
      setToast({
        type: 'error',
        message:
          error instanceof Error ? error.message : 'Gagal memperbarui status member.',
      });
    } finally {
      setIsTogglingStatus(false);
    }
  };

  if (formMode !== null) {
    const editingId = formMode === 'create' ? null : formMode.id_member;
    const selectedOtherIds = (currentKey: string) =>
      new Set(
        form.jadwalRows
          .filter((row) => row.key !== currentKey && typeof row.id_jadwal === 'number')
          .map((row) => row.id_jadwal as number),
      );

    return (
      <div className="mx-auto max-w-[1136px]">
        <AdminToast toast={toast} onClose={() => setToast(null)} />

        <div className="mb-[24px]">
          <h1 className="m-0 text-[28px] font-semibold leading-[36px] tracking-[-0.02em] text-[#14231c]">
            {formMode === 'create' ? 'Tambah Member' : 'Ubah Member'}
          </h1>
        </div>

        {duplicateMemberError && (
          <div
            role="alert"
            className="mb-[8px] rounded-[10px] border border-[#f4dfad] bg-[#fff3d1] px-[16px] py-[14px] text-[13px] leading-[20px] text-[#8b5b08]"
          >
            {tampilkanPeringatanDataDuplikat(
              'Nama member atau nomor kontak sudah terdaftar. Periksa kembali data.',
            )}
          </div>
        )}

        <form
          onSubmit={(e) => void handleSubmitForm(e)}
          className="rounded-[12px] border border-[#dde1d8] bg-white p-[24px]"
          data-node-id="365:12653"
          data-name="Form tambah member"
        >
          <h2
            className="m-0 text-[18px] font-semibold leading-[26px] text-[#1c2b24]"
            data-node-id="365:12654"
          >
            Informasi member
          </h2>
          <p
            className="m-0 mt-[8px] text-[12px] leading-[16px] text-[#566359]"
            data-node-id="365:12655"
          >
            * = wajib
          </p>

          {formError && (
            <div
              role="alert"
              className="mt-[16px] rounded-[10px] border border-[#f5c2c0] bg-[#fdecea] px-4 py-3 text-[13px] text-[#b42318]"
            >
              {formError}
            </div>
          )}

          <div
            className="mt-[16px] grid grid-cols-1 gap-x-[24px] gap-y-[16px] md:grid-cols-2"
            data-node-id="365:12656"
          >
            <div className="relative">
              <label className="block text-[14px] font-semibold leading-[20px] text-[#1c2b24]">
                Nama Member*
              </label>
              <input
                type="text"
                value={form.nama_member}
                onChange={(e) => {
                  setDuplicateMemberError(null);
                  setForm((p) => ({ ...p, nama_member: e.target.value }));
                }}
                placeholder="Masukkan nama member"
                className={`mt-[8px] h-[48px] w-full rounded-[10px] border bg-white px-[16px] text-[16px] leading-[24px] text-[#1c2b24] placeholder:text-[#566359] focus:outline-none ${(showRequiredErrors && !form.nama_member.trim()) || duplicateMemberError?.nama_member ? 'border-[#d14334] pr-[48px]' : 'border-[#dde1d8] focus:border-[#1f4d36]'}`}
              />
              {((showRequiredErrors && !form.nama_member.trim()) || duplicateMemberError?.nama_member) && <CircleAlert className="pointer-events-none absolute right-[16px] top-[44px] h-[20px] w-[20px] text-[#b42318]" />}
              {duplicateMemberError?.nama_member ? <p className="mb-0 mt-[8px] text-[12px] leading-[16px] text-[#b42318]">Nama member sudah digunakan.</p> : showRequiredErrors && !form.nama_member.trim() && <p className="mb-0 mt-[8px] text-[12px] leading-[16px] text-[#b42318]">Kolom ini wajib diisi.</p>}
            </div>

            <div className="relative">
              <label className="block text-[14px] font-semibold leading-[20px] text-[#1c2b24]">
                Jenis Member*
              </label>
              <div className="relative mt-[8px]">
                <select
                  value={form.jenis_member}
                  onChange={(e) =>
                    setForm((p) => ({
                      ...p,
                      jenis_member: e.target.value as MemberFormState['jenis_member'],
                    }))
                  }
                  className={`h-[48px] w-full appearance-none rounded-[10px] border bg-white px-[16px] pr-[72px] text-[16px] leading-[24px] text-[#1c2b24] focus:outline-none ${showRequiredErrors && !form.jenis_member ? 'border-[#d14334]' : 'border-[#dde1d8] focus:border-[#1f4d36]'}`}
                >
                  <option value="">Pilih jenis member</option>
                  <option value="klub">Klub</option>
                  <option value="perorangan">Perorangan</option>
                  <option value="instansi">Instansi</option>
                </select>
                <img
                  src="/assets/icon-chevron-figma.svg"
                  alt=""
                  className="pointer-events-none absolute right-[16px] top-[12px] h-[24px] w-[24px]"
                />
                {showRequiredErrors && !form.jenis_member && <CircleAlert className="pointer-events-none absolute right-[44px] top-[14px] h-[20px] w-[20px] text-[#b42318]" />}
              </div>
              {showRequiredErrors && !form.jenis_member ? <p className="mt-[8px] text-[12px] leading-[16px] text-[#b42318]">Kolom ini wajib diisi.</p> : <p className="mt-[8px] text-[12px] leading-[16px] text-[#566359]">Klub, Perorangan, atau Instansi.</p>}
            </div>

            <div className="relative">
              <label className="block text-[14px] font-semibold leading-[20px] text-[#1c2b24]">
                Nama Penanggung Jawab*
              </label>
              <input
                type="text"
                value={form.nama_penanggung_jawab}
                onChange={(e) =>
                  setForm((p) => ({ ...p, nama_penanggung_jawab: e.target.value }))
                }
                placeholder="Masukkan nama penanggung jawab"
                className={`mt-[8px] h-[48px] w-full rounded-[10px] border bg-white px-[16px] text-[16px] leading-[24px] text-[#1c2b24] placeholder:text-[#566359] focus:outline-none ${showRequiredErrors && !form.nama_penanggung_jawab.trim() ? 'border-[#d14334] pr-[48px]' : 'border-[#dde1d8] focus:border-[#1f4d36]'}`}
              />
              {showRequiredErrors && !form.nama_penanggung_jawab.trim() && <CircleAlert className="pointer-events-none absolute right-[16px] top-[44px] h-[20px] w-[20px] text-[#b42318]" />}
              {showRequiredErrors && !form.nama_penanggung_jawab.trim() && <p className="mb-0 mt-[8px] text-[12px] leading-[16px] text-[#b42318]">Kolom ini wajib diisi.</p>}
            </div>

            <div className="relative">
              <label className="block text-[14px] font-semibold leading-[20px] text-[#1c2b24]">
                Nomor Kontak (WhatsApp)*
              </label>
              <input
                type="text"
                value={form.kontak}
                onChange={(e) => {
                  setDuplicateMemberError(null);
                  setForm((p) => ({ ...p, kontak: e.target.value }));
                }}
                placeholder="Contoh: 081234567890"
                className={`mt-[8px] h-[48px] w-full rounded-[10px] border bg-white px-[16px] text-[16px] leading-[24px] text-[#1c2b24] placeholder:text-[#566359] focus:outline-none ${(showRequiredErrors && !form.kontak.trim()) || duplicateMemberError?.kontak ? 'border-[#d14334] pr-[48px]' : 'border-[#dde1d8] focus:border-[#1f4d36]'}`}
              />
              {((showRequiredErrors && !form.kontak.trim()) || duplicateMemberError?.kontak) ? <><CircleAlert className="pointer-events-none absolute right-[16px] top-[44px] h-[20px] w-[20px] text-[#b42318]" /><p className="mb-0 mt-[8px] text-[12px] leading-[16px] text-[#b42318]">{duplicateMemberError?.kontak ? 'Nomor kontak sudah terdaftar.' : 'Kolom ini wajib diisi.'}</p></> : <p className="mt-[8px] text-[12px] leading-[16px] text-[#566359]">Gunakan nomor WhatsApp yang aktif.</p>}
            </div>

            <div>
              <label className="block text-[14px] font-semibold leading-[20px] text-[#1c2b24]">
                Tanggal Bergabung*
              </label>
              <div className="relative mt-[8px]">
                <input
                  type="date"
                  value={form.tanggal_bergabung}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, tanggal_bergabung: e.target.value }))
                  }
                  className={`h-[48px] w-full rounded-[10px] border bg-white px-[16px] text-[16px] leading-[24px] text-[#1c2b24] focus:outline-none ${showRequiredErrors && !form.tanggal_bergabung ? 'border-[#d14334]' : 'border-[#dde1d8] focus:border-[#1f4d36]'}`}
                />
                {showRequiredErrors && !form.tanggal_bergabung && <p className="mb-0 mt-[8px] text-[12px] leading-[16px] text-[#b42318]">Kolom ini wajib diisi.</p>}
              </div>
            </div>

            {formMode === 'create' ? (
              <div className="relative">
                <label className="block text-[14px] font-semibold leading-[20px] text-[#1c2b24]">
                  Iuran Bulanan
                </label>
                <input
                  type="number"
                  min="0"
                  step="1000"
                  value={form.iuran_bulanan}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, iuran_bulanan: e.target.value }))
                  }
                  placeholder="Contoh: Rp300.000"
                  className="mt-[8px] h-[48px] w-full rounded-[10px] border border-[#dde1d8] bg-white px-[16px] text-[16px] leading-[24px] text-[#1c2b24] placeholder:text-[#566359] focus:border-[#1f4d36] focus:outline-none"
                />
                <p className="mt-[8px] text-[12px] leading-[16px] text-[#566359]">
                  Iuran per bulan dalam rupiah (opsional).
                </p>
              </div>
            ) : (
              <div className="rounded-[10px] border border-[#dde1d8] bg-[#f4f5f1] px-4 py-3">
                <p className="m-0 text-[12px] text-[#566359]">
                  Iuran otomatis · {formatMonthYearId(
                    Number(feePeriod.slice(0, 4)),
                    Number(feePeriod.slice(5, 7)) - 1,
                  )}
                </p>
                <p className="mb-0 mt-1 text-[18px] font-semibold text-[#14231c]">
                  {formatRupiah(calculatedFee)}
                </p>
                <p className="mb-0 mt-1 text-[12px] text-[#566359]">
                  Rp250.000 per sesi berdasarkan jadwal rutin yang dipilih.
                </p>
              </div>
            )}
          </div>

          <div
            className="mt-[16px] flex flex-col gap-[16px]"
            data-node-id="667:4553"
            data-name="Bagian jadwal dan tindakan"
          >
            <div
              className="flex flex-col gap-[16px]"
              data-node-id="667:4554"
              data-name="Daftar jadwal"
            >
              {form.jadwalRows.length === 0 && (
                <p className="rounded-[10px] border border-dashed border-[#dde1d8] px-4 py-4 text-[13px] text-[#566359]">
                  Belum ada jadwal penyewaan dipilih. Klik &ldquo;Tambah Jadwal&rdquo; jika ingin menambahkan slot rutin.
                </p>
              )}

              {form.jadwalRows.map((row) => {
                const chosenElsewhere = selectedOtherIds(row.key);
                const courtOptions = (data?.jadwal_options ?? []).filter(
                  (opt) => opt.id_lapangan === row.id_lapangan,
                );

                return (
                  <div
                    key={row.key}
                    className="grid grid-cols-1 gap-x-[24px] gap-y-[16px] md:grid-cols-2"
                  >
                    <div>
                      <label className="block text-[14px] font-semibold leading-[20px] text-[#1c2b24]">
                        Lapangan
                      </label>
                      <div className="relative mt-[8px]">
                        <select
                          aria-label="Lapangan"
                          value={row.id_lapangan}
                          onChange={(e) => {
                            const nextLap = e.target.value ? Number(e.target.value) : '';
                            setForm((prev) => ({
                              ...prev,
                              jadwalRows: prev.jadwalRows.map((item) =>
                                item.key === row.key
                                  ? { ...item, id_lapangan: nextLap, id_jadwal: '' }
                                  : item,
                              ),
                            }));
                          }}
                          className="h-[48px] w-full appearance-none rounded-[10px] border border-[#dde1d8] bg-white px-[16px] pr-[48px] text-[16px] leading-[24px] text-[#566359] focus:border-[#1f4d36] focus:outline-none"
                        >
                          <option value="">Pilih lapangan</option>
                          {(data?.lapangan ?? []).map((lap) => (
                            <option key={lap.id_lapangan} value={lap.id_lapangan}>
                              {lap.nama_lapangan}
                            </option>
                          ))}
                        </select>
                        <img
                          src="/assets/icon-chevron-figma.svg"
                          alt=""
                          className="pointer-events-none absolute right-[16px] top-[12px] h-[24px] w-[24px]"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[14px] font-semibold leading-[20px] text-[#1c2b24]">
                        Jadwal Penyewaan (slot kosong)
                      </label>
                      <div className="relative mt-[8px]">
                        <select
                          aria-label="Jadwal"
                          value={row.id_jadwal}
                          onChange={(e) => {
                            const nextId = e.target.value ? Number(e.target.value) : '';
                            setForm((prev) => ({
                              ...prev,
                              jadwalRows: prev.jadwalRows.map((item) =>
                                item.key === row.key
                                  ? { ...item, id_jadwal: nextId }
                                  : item,
                              ),
                            }));
                          }}
                          className="h-[48px] w-full appearance-none rounded-[10px] border border-[#dde1d8] bg-white px-[16px] pr-[48px] text-[16px] leading-[24px] text-[#566359] focus:border-[#1f4d36] focus:outline-none"
                        >
                          <option value="">Pilih jadwal kosong</option>
                          {courtOptions.map((opt) => {
                            const usedByAnotherMember =
                              opt.status === 'terisi_member' &&
                              opt.id_member !== null &&
                              opt.id_member !== editingId;
                            const disabled =
                              usedByAnotherMember || chosenElsewhere.has(opt.id_jadwal);
                            return (
                              <option
                                key={opt.id_jadwal}
                                value={opt.id_jadwal}
                                disabled={disabled}
                              >
                                {opt.hari} • {opt.nama_sesi}
                                {usedByAnotherMember ? ' (Sudah terisi member)' : ''}
                              </option>
                            );
                          })}
                        </select>
                        <img
                          src="/assets/icon-chevron-figma.svg"
                          alt=""
                          className="pointer-events-none absolute right-[16px] top-[12px] h-[24px] w-[24px]"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => window.location.assign('/admin/jadwal')}
                        className="mt-[8px] text-[12px] leading-[16px] font-normal text-[#1e4e37] underline"
                      >
                        Lihat jadwal di Jadwal Penyewaan →
                      </button>
                      {form.jadwalRows.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeScheduleRow(row.key)}
                          className="mt-[8px] ml-[12px] text-[12px] leading-[16px] font-medium text-[#b42318] underline"
                        >
                          Hapus jadwal
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            <button
              type="button"
              onClick={addScheduleRow}
              className="inline-flex h-[48px] items-center justify-center self-start rounded-[10px] border-[1.5px] border-[#1f4d36] bg-white px-[16px] text-[14px] font-semibold leading-[20px] text-[#1f4d36] hover:bg-[#f4f5f1]"
              data-node-id="667:4605"
            >
              + Tambah jadwal
            </button>

            <div className="h-px w-full bg-[#dde1d8]" />

            <div className="flex items-start gap-[16px]">
              <button
                type="submit"
                disabled={isSubmitting}
                className={`inline-flex h-[48px] w-[112px] items-center justify-center rounded-[10px] px-[16px] text-[14px] font-semibold leading-[20px] transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${
                  isFormComplete
                    ? 'bg-[#294f3a] text-white hover:bg-[#1f4d36]'
                    : 'bg-[#e7e4db] text-[#4a5249] hover:bg-[#ddd9ce]'
                }`}
                data-node-id="365:12670"
              >
                {isSubmitting ? 'Menyimpan...' : 'Simpan'}
              </button>
              <button
                type="button"
                onClick={() => {
                  batalkanPengisian();
                  closeForm();
                }}
                disabled={isSubmitting}
                className="inline-flex h-[48px] w-[104px] items-center justify-center rounded-[10px] border-[1.5px] border-[#1f4d36] bg-white px-[16px] text-[14px] font-semibold leading-[20px] text-[#1f4d36] hover:bg-[#f4f5f1]"
                data-node-id="365:12671"
              >
                Batal
              </button>
            </div>
          </div>
        </form>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1136px]">
      <AdminToast toast={toast} onClose={() => setToast(null)} />

      <div>
        <h1 className="m-0 text-[28px] font-semibold leading-[36px] text-[#1c2b24]">
          Data Member
        </h1>
        <p className="mb-0 mt-4 text-[14px] leading-[20px] text-[#566359]">
          Kelola informasi dan status keanggotaan member.
        </p>
      </div>

      {/* Toolbar */}
      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-[440px]">
          <img
            src="/assets/icon-search.svg"
            alt=""
            className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 opacity-70"
          />
          <input
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Cari nama member atau nomor kontak"
            className="h-[48px] w-full rounded-[10px] border border-[#dde1d8] bg-white pl-11 pr-4 text-[14px] text-[#14231c] placeholder:text-[#868e87] focus:border-[#1f4d36] focus:outline-none"
          />
        </div>

        <button
          type="button"
          onClick={openCreateForm}
          className="inline-flex h-[48px] shrink-0 items-center justify-center gap-2 rounded-[10px] bg-[#1f4d36] px-5 text-[14px] font-semibold text-white transition hover:bg-[#173c2a]"
        >
          <Plus className="h-4 w-4" />
          <span>Tambah Member</span>
        </button>
      </div>

      {errorMessage && (
        <div className="mt-5 rounded-[12px] border border-[#f5c2c0] bg-[#fdecea] px-5 py-4 text-[14px] text-[#b42318]">
          {errorMessage}
        </div>
      )}

      {/* Table Card */}
      <div className="mt-[16px] min-h-[640px] overflow-hidden rounded-[12px] border border-[#dde1d8] bg-white">
        {isLoading ? (
          <div className="space-y-3 p-6">
            {[1, 2, 3, 4].map((row) => (
              <div key={row} className="h-12 animate-pulse rounded-[8px] bg-[#f4f5f1]" />
            ))}
          </div>
        ) : paginatedMembers.length === 0 ? (
          <div className="flex min-h-[638px] items-center justify-center px-6 py-12">
            <div className="flex w-full max-w-[688px] flex-col items-center rounded-[12px] border border-[#dde1d8] bg-white p-[32px] text-center">
              <img
                src="/assets/icon-inbox-figma.svg"
                alt=""
                className="h-[24px] w-[24px]"
              />
              <p className="mb-0 mt-[16px] text-[18px] font-semibold leading-[26px] text-[#1c2b24]">
                {searchInput.trim()
                  ? tampilkanPemberitahuanMemberTidakDitemukan()
                  : 'Belum ada data member.'}
              </p>
              <p className="mb-0 mt-[16px] text-[16px] leading-[24px] text-[#566359]">
                {searchInput.trim()
                  ? 'Coba kata kunci atau nama member lainnya.'
                  : 'Tambahkan member untuk mulai mengelola keanggotaan.'}
              </p>
              {searchInput.trim() ? (
                <button
                  type="button"
                  onClick={() => {
                    tampilkanSemuaRef.current = true;
                    setSearchInput('');
                  }}
                  className="mt-[16px] inline-flex h-[48px] w-[240px] items-center justify-center rounded-[10px] border-[1.5px] border-[#1f4d36] bg-white px-[16px] text-[14px] font-semibold text-[#1f4d36] hover:bg-[#f4f5f1]"
                >
                  Tampilkan semua member
                </button>
              ) : (
                <button
                  type="button"
                  onClick={openCreateForm}
                  className="mt-[16px] inline-flex h-[48px] items-center justify-center rounded-[10px] border-[1.5px] border-[#1f4d36] bg-white px-[16px] text-[14px] font-semibold text-[#1f4d36] hover:bg-[#f4f5f1]"
                >
                  Tambah member
                </button>
              )}
            </div>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-[#dde1d8] bg-[#f4f5f1]">
                    <th className="px-6 py-3.5 text-[12px] font-medium tracking-[0.12em] text-[#566359]">
                      Nama Member
                    </th>
                    <th className="px-6 py-3.5 text-[12px] font-medium tracking-[0.12em] text-[#566359]">
                      Jenis
                    </th>
                    <th className="px-6 py-3.5 text-[12px] font-medium tracking-[0.12em] text-[#566359]">
                      Penanggung Jawab
                    </th>
                    <th className="px-6 py-3.5 text-[12px] font-medium tracking-[0.12em] text-[#566359]">
                      Nomor Kontak
                    </th>
                    <th className="w-[180px] px-6 py-3.5 pr-12 text-[12px] font-medium tracking-[0.12em] text-[#566359]">
                      Status
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#dde1d8]">
                  {paginatedMembers.map((member) => (
                    <tr
                      key={member.id_member}
                      onClick={(event) => {
                        event.stopPropagation();
                        toggleMemberMenu(member.id_member, event.currentTarget);
                      }}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter' || event.key === ' ') {
                          event.preventDefault();
                          toggleMemberMenu(member.id_member, event.currentTarget);
                        }
                      }}
                      tabIndex={0}
                      aria-expanded={openMenuId === member.id_member}
                      className={`group cursor-pointer transition-colors duration-150 focus:outline-none ${
                        openMenuId === member.id_member
                          ? 'bg-[#314b3b] text-white [&_td]:text-white focus:bg-[#314b3b]'
                          : 'hover:bg-[#e4f0e8] focus:bg-[#e4f0e8]'
                      }`}
                    >
                      <td className="px-6 py-4 text-[14px] font-semibold text-[#14231c]">
                        {member.nama_member}
                      </td>
                      <td className="px-6 py-4 text-[14px] text-[#566359]">
                        {JENIS_LABEL[member.jenis_member]}
                      </td>
                      <td className="px-6 py-4 text-[14px] text-[#14231c]">
                        {member.nama_penanggung_jawab}
                      </td>
                      <td className="whitespace-nowrap px-6 py-4 text-[14px] text-[#566359]">
                        {formatWhatsAppForDisplay(member.kontak)}
                      </td>
                      <td className="relative px-6 py-4 pr-12">
                        <div className="flex items-center gap-2">
                          {member.status === 'aktif' ? (
                            <span className="inline-flex items-center rounded-[8px] bg-[#ddf1e4] px-3 py-1 text-[12px] font-medium text-[#1b6b3a]">
                              Aktif
                            </span>
                          ) : (
                            <span className="inline-flex items-center rounded-[8px] bg-[#e7e4db] px-3 py-1 text-[12px] font-medium text-[#4a5249]">
                              Nonaktif
                            </span>
                          )}
                        </div>

                        {openMenuId === member.id_member && isSearchActive && menuPosition &&
                          createPortal(
                            <div
                              onClick={(e) => e.stopPropagation()}
                              style={{ top: menuPosition.top, left: menuPosition.left }}
                              className="member-action-menu fixed z-[100] w-44 rounded-[12px] border border-[#dde1d8] bg-white py-1.5 text-left shadow-lg"
                            >
                            <button
                              type="button"
                              onClick={() => openEditForm(member)}
                              className="block w-full px-4 py-2.5 text-left text-[13px] font-medium text-[#14231c] hover:bg-[#f4f5f1]"
                            >
                              Ubah
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setOpenMenuId(null);
                                setMenuPosition(null);
                                setStatusTarget(
                                  member.status === 'aktif'
                                    ? tampilkanKonfirmasiNonaktif(member)
                                    : tampilkanKonfirmasiAktifkan(member),
                                );
                              }}
                              className={`block w-full px-4 py-2.5 text-left text-[13px] font-medium hover:bg-[#f4f5f1] ${
                                member.status === 'aktif'
                                  ? 'text-[#b42318]'
                                  : 'text-[#1b6b3a]'
                              }`}
                            >
                              {member.status === 'aktif' ? 'Nonaktifkan' : 'Aktifkan'}
                            </button>
                            </div>,
                            document.body,
                          )}
                        {openMenuId === member.id_member && !isSearchActive && (
                          <div
                            onClick={(e) => e.stopPropagation()}
                            className="member-action-menu absolute right-12 top-12 z-20 w-44 rounded-[12px] border border-[#dde1d8] bg-white py-1.5 text-left shadow-lg"
                          >
                            <button
                              type="button"
                              onClick={() => openEditForm(member)}
                              className="block w-full px-4 py-2.5 text-left text-[13px] font-medium text-[#14231c] hover:bg-[#f4f5f1]"
                            >
                              Ubah
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setOpenMenuId(null);
                                setMenuPosition(null);
                                setStatusTarget(
                                  member.status === 'aktif'
                                    ? tampilkanKonfirmasiNonaktif(member)
                                    : tampilkanKonfirmasiAktifkan(member),
                                );
                              }}
                              className={`block w-full px-4 py-2.5 text-left text-[13px] font-medium hover:bg-[#f4f5f1] ${
                                member.status === 'aktif'
                                  ? 'text-[#b42318]'
                                  : 'text-[#1b6b3a]'
                              }`}
                            >
                              {member.status === 'aktif' ? 'Nonaktifkan' : 'Aktifkan'}
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="flex flex-col gap-3 border-t border-[#dde1d8] bg-[#fafaf8] px-6 py-3.5 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-[12px] text-[#566359]">
                Menampilkan {(safePage - 1) * PAGE_SIZE + 1}–
                {Math.min(safePage * PAGE_SIZE, members.length)} dari {members.length} member
              </p>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  className="h-[34px] rounded-[8px] border border-[#dde1d8] bg-white px-3 text-[12px] font-medium text-[#14231c] hover:bg-[#f4f5f1] disabled:cursor-not-allowed disabled:opacity-45"
                >
                  Sebelumnya
                </button>
                {Array.from({ length: totalPages }, (_, index) => index + 1).map((page) => (
                  <button
                    key={page}
                    type="button"
                    onClick={() => setCurrentPage(page)}
                    className={`h-[34px] min-w-[34px] rounded-[8px] px-2.5 text-[12px] font-semibold ${
                      page === safePage
                        ? 'bg-[#1f4d36] text-white'
                        : 'border border-[#dde1d8] bg-white text-[#14231c] hover:bg-[#f4f5f1]'
                    }`}
                  >
                    {page}
                  </button>
                ))}
                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  className="h-[34px] rounded-[8px] border border-[#dde1d8] bg-white px-3 text-[12px] font-medium text-[#14231c] hover:bg-[#f4f5f1] disabled:cursor-not-allowed disabled:opacity-45"
                >
                  Berikutnya
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Modal Konfirmasi Nonaktifkan / Aktifkan */}
      {statusTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0d1914]/50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-[660px] rounded-[20px] border border-[#e5dfd2] bg-white p-6 shadow-xl sm:p-7">
            <h2 className="m-0 text-[22px] font-semibold leading-[30px] text-[#14231c]">
              {statusTarget.status === 'aktif'
                ? 'Nonaktifkan member?'
                : 'Aktifkan member?'}
            </h2>
            <p className="mb-0 mt-5 text-[14px] leading-[22px] text-[#566359]">
              {statusTarget.status === 'aktif'
                ? `${statusTarget.nama_member} akan dinonaktifkan. Riwayat pembayaran member tetap tersimpan.`
                : `${statusTarget.nama_member} akan diaktifkan kembali sebagai member resmi.`}
            </p>
            <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:gap-4">
              <button
                type="button"
                disabled={isTogglingStatus}
                onClick={() => setStatusTarget(null)}
                className="h-[46px] flex-1 rounded-full border-2 border-[#294f3a] bg-white px-5 text-[14px] font-semibold text-[#294f3a] transition-colors hover:bg-[#f4f8f5] disabled:opacity-60"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={isTogglingStatus}
                onClick={() => void handleConfirmToggleStatus()}
                className={`h-[46px] flex-1 rounded-full px-5 text-[14px] font-semibold text-white transition-colors disabled:opacity-60 ${
                  statusTarget.status === 'aktif'
                    ? 'bg-[#b42318] hover:bg-[#931c13]'
                    : 'bg-[#1f4d36] hover:bg-[#173c2a]'
                }`}
              >
                {isTogglingStatus
                  ? 'Memproses...'
                  : statusTarget.status === 'aktif'
                    ? 'Nonaktifkan'
                    : 'Aktifkan'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
