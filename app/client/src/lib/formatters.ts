/**
 * Formateadores es-MX (RF-GLB-09).
 */

const currencyFmt = new Intl.NumberFormat('es-MX', {
  style: 'currency',
  currency: 'MXN',
  maximumFractionDigits: 0,
});

const dateFmt = new Intl.DateTimeFormat('es-MX', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
});

const timeFmt = new Intl.DateTimeFormat('es-MX', {
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
});

export const formatMxn = (cents: number) => currencyFmt.format(cents / 100);

export const formatDate = (iso: string | Date) =>
  dateFmt.format(typeof iso === 'string' ? new Date(iso) : iso);

export const formatTime24 = (iso: string | Date) =>
  `${timeFmt.format(typeof iso === 'string' ? new Date(iso) : iso)} h`;

export const formatReservationCode = (n: number) => `RES-${String(n).padStart(4, '0')}`;
