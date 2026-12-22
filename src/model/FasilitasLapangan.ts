import type { PublicBootstrapData } from '../types/public';

export class FasilitasLapangan {
  static ambilFasilitas(bootstrap: PublicBootstrapData): string {
    return JSON.stringify(bootstrap.fasilitas);
  }
}
