
export class KontakWhatsApp {
  static periksaTautan(kontak: { tautan_whatsapp: string | null }): boolean {
    return Boolean(kontak?.tautan_whatsapp?.trim());
  }

  static ambilTautan(kontak: { tautan_whatsapp: string | null }): string {
    return KontakWhatsApp.periksaTautan(kontak)
      ? String(kontak.tautan_whatsapp)
      : 'https://wa.me/62895800790200';
  }
}
