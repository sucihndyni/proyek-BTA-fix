import type { PublicBootstrapData } from '../types/public';

export class ProfilLapangan {
  static ambilProfil(bootstrap: PublicBootstrapData): string {
    return JSON.stringify(bootstrap.profil);
  }
}
