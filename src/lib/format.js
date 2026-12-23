export function formatBytes(bytes = 0) {
  if (!bytes || bytes <= 0) return '0 MB';
  const mb = bytes / (1024 * 1024);
  if (mb < 0.1) return `${(bytes / 1024).toFixed(0)} KB`;
  if (mb >= 1024) return `${(mb / 1024).toFixed(2)} GB`;
  return `${mb.toFixed(1)} MB`;
}

export function toDateKey(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseDateKey(dateKey) {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y, m - 1, d);
}

const MONTH_NAMES_ID = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

const DAY_NAMES_ID = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
const FULL_DAY_NAMES_ID = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];

export function formatMonthYear(year, monthIndex) {
  return `${MONTH_NAMES_ID[monthIndex]} ${year}`;
}

export function formatFullDateId(dateKey) {
  const date = parseDateKey(dateKey);
  return `${FULL_DAY_NAMES_ID[date.getDay()]}, ${date.getDate()} ${MONTH_NAMES_ID[date.getMonth()]} ${date.getFullYear()}`;
}

export function getDayHeaders() {
  return DAY_NAMES_ID;
}

export const ACCOUNT_COLORS = [
  '#ee4d2d', // Shopee Orange
  '#2563eb', // Blue
  '#16a34a', // Green
  '#9333ea', // Purple
  '#db2777', // Pink
  '#d97706', // Amber
  '#0891b2', // Cyan
  '#475569', // Slate
];
