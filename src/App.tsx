import React, { useEffect, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { FALLBACK_BOOTSTRAP } from './data/fallbackPublicData';
import { AdminApp } from './pages/admin/AdminApp';
import { DataPemesanPage } from './pages/public/DataPemesanPage';
import { JadwalLapanganPage } from './pages/public/JadwalLapanganPage';
import { PembayaranBerhasilPage } from './pages/public/PembayaranBerhasilPage';
import { PembayaranQrisPage } from './pages/public/PembayaranQrisPage';
import {
  fetchPublicBootstrap,
  simpanPesanan,
  tampilkanPembayaranBerhasil,
} from './services/publicApi';
import { PublicLayout, type Tampil } from './model/HalamanWebsite';
import { Sistem } from './model/Sistem';
import type {
  PembayaranQris,
  PemesananSuccess,
  PublicBootstrapData,
  SelectedBookingSlot,
} from './types/public';

const STORAGE_KEYS = {
  slot: 'bta_selected_slot',
  payment: 'bta_active_payment',
  success: 'bta_booking_success',
} as const;

function readSessionJson<T>(key: string): T | null {
  try {
    const raw = window.sessionStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function writeSessionJson<T>(key: string, value: T | null): void {
  try {
    if (value === null) {
      window.sessionStorage.removeItem(key);
    } else {
      window.sessionStorage.setItem(key, JSON.stringify(value));
    }
  } catch {
    // Abaikan error penyimpanan sesi browser
  }
}

function render(aksi: (tampil: Tampil) => void): React.ReactElement {
  let halaman!: React.ReactElement;
  aksi((hasil) => {
    halaman = hasil;
  });
  return halaman;
}

const AppRoutes: React.FC<{ bootstrap: PublicBootstrapData }> = ({ bootstrap }) => {
  const location = useLocation();
  const [selectedSlot, setSelectedSlot] = useState<SelectedBookingSlot | null>(() =>
    readSessionJson<SelectedBookingSlot>(STORAGE_KEYS.slot),
  );
  const [activePayment, setActivePayment] = useState<PembayaranQris | null>(() =>
    readSessionJson<PembayaranQris>(STORAGE_KEYS.payment),
  );
  const [bookingSuccess, setBookingSuccess] = useState<PemesananSuccess | null>(() =>
    readSessionJson<PemesananSuccess>(STORAGE_KEYS.success),
  );

  const updateSelectedSlot = (slot: SelectedBookingSlot | null) => {
    setSelectedSlot(slot);
    writeSessionJson(STORAGE_KEYS.slot, slot);
  };

  const updateActivePayment = (payment: PembayaranQris | null) => {
    setActivePayment(payment);
    writeSessionJson(STORAGE_KEYS.payment, payment);
  };

  const updateBookingSuccess = (booking: PemesananSuccess | null) => {
    setBookingSuccess(booking);
    writeSessionJson(STORAGE_KEYS.success, booking);
  };

  // Bersihkan state slot & transaksi pending hanya setelah rute sudah berpindah ke halaman berhasil
  useEffect(() => {
    if (location.pathname === '/pembayaran/berhasil' && (activePayment || selectedSlot)) {
      updateActivePayment(null);
      updateSelectedSlot(null);
    }
  }, [activePayment, location.pathname, selectedSlot]);

  return (
    <Routes>
      <Route path="/" element={render((t) => Sistem.bukaHalamanUtama(bootstrap, t))} />
      <Route path="/profil" element={render((t) => Sistem.lihatProfilLapangan(bootstrap, t))} />
      <Route
        path="/fasilitas"
        element={render((t) => Sistem.lihatFasilitasLapangan(bootstrap, t))}
      />
      <Route
        path="/jadwal"
        element={
          <PublicLayout bootstrap={bootstrap}>
            <JadwalLapanganPage
              kontak={bootstrap.kontak}
              selectedSlot={selectedSlot}
              onSelectSlot={updateSelectedSlot}
            />
          </PublicLayout>
        }
      />
      <Route
        path="/data-pemesan"
        element={
          <PublicLayout bootstrap={bootstrap}>
            <DataPemesanPage
              selectedSlot={selectedSlot}
              onPaymentCreated={(payment) => {
                updateBookingSuccess(null);
                updateActivePayment(payment);
              }}
            />
          </PublicLayout>
        }
      />
      <Route
        path="/pembayaran"
        element={
          <PublicLayout bootstrap={bootstrap}>
            <PembayaranQrisPage
              selectedSlot={selectedSlot}
              payment={activePayment}
              onPaymentSuccess={(booking) => {
                updateBookingSuccess(simpanPesanan(booking));
              }}
              onPaymentCleared={() => {
                updateActivePayment(null);
                updateSelectedSlot(null);
              }}
            />
          </PublicLayout>
        }
      />
      <Route
        path="/pembayaran/berhasil"
        element={
          <PublicLayout bootstrap={bootstrap}>
            <PembayaranBerhasilPage
              booking={bookingSuccess ? tampilkanPembayaranBerhasil(bookingSuccess) : null}
              onFinish={() => updateBookingSuccess(null)}
            />
          </PublicLayout>
        }
      />
      <Route path="/admin/*" element={<AdminApp />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};

export function App() {
  const [bootstrap, setBootstrap] = useState<PublicBootstrapData>(FALLBACK_BOOTSTRAP);

  useEffect(() => {
    fetchPublicBootstrap().then((data) => setBootstrap(data));
  }, []);

  return (
    <BrowserRouter>
      <AppRoutes bootstrap={bootstrap} />
    </BrowserRouter>
  );
}

export default App;
