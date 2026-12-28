import type { Method, Period } from './api';

export const birr = (santim: number) => {
  const [whole, cents] = (santim / 100).toFixed(2).split('.');
  return whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',') + (cents === '00' ? '' : `.${cents}`);
};

const MONTHS = ['Meskerem', 'Tikimt', 'Hidar', 'Tahsas', 'Tir', 'Yekatit', 'Megabit', 'Miazia', 'Ginbot', 'Sene', 'Hamle', 'Nehase', 'Pagume'];

/** Converts an ISO date (yyyy-mm-dd) to the Ethiopian calendar. Done by hand: not every phone's Intl supports it. */
export function ethiopianDate(iso: string) {
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number);
  const a = Math.floor((14 - m) / 12);
  const yy = y + 4800 - a;
  const jdn = d + Math.floor((153 * (m + 12 * a - 3) + 2) / 5) + 365 * yy + Math.floor(yy / 4)
    - Math.floor(yy / 100) + Math.floor(yy / 400) - 32045;
  const r = (jdn - 1723856) % 1461;
  const n = (r % 365) + 365 * Math.floor(r / 1460);
  return `${MONTHS[Math.floor(n / 30)]} ${(n % 30) + 1}`;
}

export const isoDate = (daysFromToday: number) => {
  const date = new Date();
  date.setDate(date.getDate() + daysFromToday);
  const pad = (v: number) => String(v).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
};

export const daysUntil = (iso: string) => Math.round((Date.parse(iso) - Date.parse(isoDate(0))) / 86400000);

export const periodName: Record<Period, string> = { DAILY: 'daily', WEEKLY: 'weekly', MONTHLY: 'monthly' };
export const methodName: Record<Method, string> = { TELEBIRR: 'telebirr', CBE_BIRR: 'CBE Birr', CASH: 'Cash' };
export const initials = (name: string) => name.trim().slice(0, 2);
