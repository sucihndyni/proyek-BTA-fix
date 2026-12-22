import * as api from '../services/publicApi';

export class Pembayaran {
  static perbaruiStatusPembayaran(...a: Parameters<typeof api.perbaruiStatusPembayaran>) {
    return api.perbaruiStatusPembayaran(...a);
  }

  static mintaPembayaranQRIS(...a: Parameters<typeof api.createQrisPayment>) {
    return api.createQrisPayment(...a);
  }
}
