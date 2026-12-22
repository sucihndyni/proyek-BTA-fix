import { HalamanJadwalLapangan } from '../../model/HalamanJadwalLapangan';
import { JadwalLapangan } from '../../model/JadwalLapangan';
import { Sistem } from '../../model/Sistem';
import React, { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { BookingStepper } from '../../components/common/BookingStepper';
import { SlotSummaryCard } from '../../components/public/SlotSummaryCard';
import type { PembayaranQris, SelectedBookingSlot } from '../../types/public';

interface DataPemesanPageProps {
  selectedSlot: SelectedBookingSlot | null;
  onPaymentCreated: (payment: PembayaranQris) => void;
}


export const DataPemesanPage: React.FC<DataPemesanPageProps> = ({
  selectedSlot,
  onPaymentCreated,
}) => {
  const navigate = useNavigate();
  const [namaLengkap, setNamaLengkap] = useState('');
  const [noWhatsapp, setNoWhatsapp] = useState('');
  const [errors, setErrors] = useState<{ nama?: string; whatsapp?: string; submit?: string }>({});
  const [submitting, setSubmitting] = useState(false);

  if (!selectedSlot) {
    return <Navigate to="/jadwal" replace />;
  }

  const validate = () => {
    const next = Sistem.validasiDataPemesan(namaLengkap, noWhatsapp);
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const sesiSudahDipesanPengunjungLain =
    errors.submit?.toLocaleLowerCase('id-ID').includes('pengunjung lain') ?? false;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setSubmitting(true);
    try {
      const payment = await Sistem.kirimDataPemesan({
        id_jadwal: selectedSlot.id_jadwal,
        tanggal_main: selectedSlot.tanggal_main,
        nama_pemesan: namaLengkap.trim(),
        no_whatsapp: noWhatsapp.trim(),
        nama_lapangan: selectedSlot.nama_lapangan,
        nama_sesi: selectedSlot.nama_sesi,
        durasi_jam: selectedSlot.durasi_jam,
        biaya_sewa: selectedSlot.biaya_sewa,
      });
      onPaymentCreated(JadwalLapangan.tahanSesi(payment));
      navigate('/pembayaran');
    } catch (err) {
      setErrors({
        submit:
          err instanceof Error
            ? err.message
            : 'Tidak dapat memproses pembayaran. Silakan pilih sesi lain.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="w-full max-w-[1440px] mx-auto px-[16px] md:px-[80px] pt-[8px] md:pt-[40px] pb-[48px] md:pb-[80px] flex flex-col gap-[24px]">
      <h1 className="m-0 font-display font-semibold text-[36px] leading-[44px] md:text-[56px] md:leading-[64px] text-[var(--color-deep)]">
        Data Pemesan
      </h1>

      <BookingStepper currentStep={2} />

      <div className="grid grid-cols-1 md:grid-cols-12 gap-[24px] items-start pt-[8px]">
        <form
          onSubmit={handleSubmit}
          noValidate
          className="md:col-span-8 bg-white rounded-[24px] p-[24px] flex flex-col gap-[24px]"
        >
          <h2 className="m-0 text-[24px] font-semibold leading-[32px] text-[var(--color-deep)]">
            Identitas Pemesan
          </h2>

          {errors.submit && !sesiSudahDipesanPengunjungLain && (
            <div className="bg-[var(--color-red-bg)] border border-[var(--color-red)]/30 rounded-[12px] p-[16px] text-[14px] leading-[20px] text-[var(--color-red)]">
              {errors.submit}
            </div>
          )}

          <div className="flex flex-col gap-[8px]">
            <label
              htmlFor="nama_lengkap"
              className="text-[14px] font-semibold leading-[20px] text-[var(--color-ink)]"
            >
              Nama Lengkap
            </label>
            <input
              id="nama_lengkap"
              type="text"
              value={namaLengkap}
              onChange={(e) => {
                setNamaLengkap(e.target.value);
                if (errors.nama) setErrors((prev) => ({ ...prev, nama: undefined }));
              }}
              placeholder="Masukkan nama lengkap"
              className={`bg-white border rounded-[12px] min-h-[48px] px-[16px] text-[16px] leading-[24px] text-[var(--color-ink)] placeholder:text-[var(--color-muted)] outline-none focus:ring-2 ${
                errors.nama
                  ? 'border-[var(--color-red)] focus:ring-[var(--color-red)]/20'
                  : 'border-[var(--color-border)] focus:border-[var(--color-navy)] focus:ring-[var(--color-navy)]/15'
              }`}
            />
            {errors.nama && (
              <p className="m-0 text-[12px] leading-[16px] text-[var(--color-red)]">
                {HalamanJadwalLapangan.tampilkanPesanDataTidakValid(errors.nama)}
              </p>
            )}
          </div>

          <div className="flex flex-col gap-[8px]">
            <label
              htmlFor="no_whatsapp"
              className="text-[14px] font-semibold leading-[20px] text-[var(--color-ink)]"
            >
              Nomor WhatsApp
            </label>
            <input
              id="no_whatsapp"
              type="tel"
              value={noWhatsapp}
              onChange={(e) => {
                setNoWhatsapp(e.target.value);
                if (errors.whatsapp) setErrors((prev) => ({ ...prev, whatsapp: undefined }));
              }}
              placeholder="Masukkan nomor WhatsApp"
              className={`bg-white border rounded-[12px] min-h-[48px] px-[16px] text-[16px] leading-[24px] text-[var(--color-ink)] placeholder:text-[var(--color-muted)] outline-none focus:ring-2 ${
                errors.whatsapp
                  ? 'border-[var(--color-red)] focus:ring-[var(--color-red)]/20'
                  : 'border-[var(--color-border)] focus:border-[var(--color-navy)] focus:ring-[var(--color-navy)]/15'
              }`}
            />
            {errors.whatsapp && (
              <p className="m-0 text-[12px] leading-[16px] text-[var(--color-red)]">
                {HalamanJadwalLapangan.tampilkanPesanDataTidakValid(errors.whatsapp)}
              </p>
            )}
          </div>

          <div className="flex flex-col gap-[8px] pt-[8px]">
            <button
              type="submit"
              disabled={submitting}
              className="bg-[var(--color-button-primary)] hover:bg-[var(--color-navy-hover)] disabled:opacity-60 transition-colors text-white text-[14px] font-semibold leading-[20px] min-h-[48px] px-[16px] rounded-full w-full cursor-pointer"
            >
              {submitting ? 'Membuat QRIS...' : 'Lanjut ke Pembayaran'}
            </button>
            <button
              type="button"
              onClick={() => navigate('/jadwal')}
              className="bg-white hover:bg-[var(--color-page)] transition-colors text-[var(--color-navy)] text-[14px] font-semibold leading-[20px] min-h-[48px] px-[16px] rounded-full w-full cursor-pointer"
            >
              Kembali ke Jadwal
            </button>
          </div>
        </form>

        <div className="md:col-span-4">
          <SlotSummaryCard slot={HalamanJadwalLapangan.tampilkanFormDataPemesan(selectedSlot)} />
        </div>
      </div>

      {sesiSudahDipesanPengunjungLain && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0d1914]/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="slot-tidak-tersedia-title"
        >
          <div className="w-full max-w-[528px] rounded-[20px] border border-[#e5dfd2] bg-white p-6 shadow-xl sm:p-7">
            <h2
              id="slot-tidak-tersedia-title"
              className="m-0 text-[20px] font-semibold leading-[28px] text-[#14231c]"
            >
              Sesi sudah tidak tersedia
            </h2>
            <p className="mb-0 mt-4 text-[14px] leading-[22px] text-[#566359]">
              {selectedSlot.nama_lapangan}, {selectedSlot.nama_sesi} sudah terisi oleh
              pengunjung lain. Silakan pilih sesi lain yang masih tersedia.
            </p>
            <button
              type="button"
              onClick={() => navigate('/jadwal')}
              className="mt-6 h-[46px] w-full rounded-full bg-[#1f4d36] px-5 text-[14px] font-semibold text-white transition-colors hover:bg-[#173c2a]"
            >
              Pilih Sesi Lain
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
