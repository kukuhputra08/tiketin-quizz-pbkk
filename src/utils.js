export const rupiah = (n) =>
  n === 0 ? 'Gratis' : new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(n);

export const tanggal = (s, withTime = true) =>
  new Date(s).toLocaleString('id-ID', {
    weekday: withTime ? 'short' : undefined, day: 'numeric', month: 'short', year: 'numeric',
    ...(withTime ? { hour: '2-digit', minute: '2-digit' } : {}),
  });

export const jam = (s) => new Date(s).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });

export const STATUS_LABEL = {
  PENDING: 'Menunggu Pembayaran', PAID: 'Lunas', EXPIRED: 'Kedaluwarsa', REJECTED: 'Ditolak',
};
export const METHOD_LABEL = {
  bank_transfer: 'Transfer Bank', va: 'Virtual Account', ewallet: 'E-Wallet', free: 'Gratis',
};

export function statusOf(order) {
  if (order.status === 'PENDING' && order.payment?.status === 'waiting') return { cls: 'warn', text: 'Menunggu Verifikasi' };
  const cls = { PENDING: 'warn', PAID: 'ok', EXPIRED: 'muted', REJECTED: 'bad' }[order.status];
  return { cls, text: STATUS_LABEL[order.status] };
}
