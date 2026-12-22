import React from 'react';
import { PublicFooter } from '../components/common/PublicFooter';
import { PublicNavbar } from '../components/common/PublicNavbar';
import { BerandaPage } from '../pages/public/HalamanBeranda';
import { FasilitasLapanganView } from '../pages/public/FasilitasLapanganPage';
import { ProfilLapanganView } from '../pages/public/ProfilLapanganPage';
import type { PublicBootstrapData } from '../types/public';

export type Tampil = (halaman: React.ReactElement) => void;

export const PublicLayout: React.FC<{
  bootstrap: PublicBootstrapData;
  children: React.ReactNode;
}> = ({ bootstrap, children }) => (
  <div className="min-h-screen flex flex-col bg-[var(--color-page)]">
    <PublicNavbar />
    <main className="flex-1 w-full">{children}</main>
    <PublicFooter profil={bootstrap.profil} kontak={bootstrap.kontak} />
  </div>
);


export class HalamanWebsite {
  static tampilkanHalamanUtama(bootstrap: PublicBootstrapData, tampil: Tampil): void {
    tampil(
      <PublicLayout bootstrap={bootstrap}>
        <BerandaPage
          profil={bootstrap.profil}
          kontak={bootstrap.kontak}
          layanan={bootstrap.layanan}
          jumlahLapangan={bootstrap.jumlah_lapangan}
        />
      </PublicLayout>,
    );
  }

  static tampilkanProfilLapangan(bootstrap: PublicBootstrapData, data: string, tampil: Tampil): void {
    tampil(
      <PublicLayout bootstrap={bootstrap}>
        <ProfilLapanganView profil={JSON.parse(data)} layanan={bootstrap.layanan} />
      </PublicLayout>,
    );
  }

  static tampilkanFasilitasLapangan(bootstrap: PublicBootstrapData, data: string, tampil: Tampil): void {
    tampil(
      <PublicLayout bootstrap={bootstrap}>
        <FasilitasLapanganView fasilitas={JSON.parse(data)} />
      </PublicLayout>,
    );
  }

  static arahkanKeWhatsApp(tautan: string): void {
    window.open(tautan, '_blank', 'noopener,noreferrer');
  }
}
