// Words and numbers as the user reads them. English, Indian grouping, day before month.
import { weekday } from './dates';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export const group = (n: number): string => {
  const s = String(Math.abs(Math.trunc(n)));
  const head = s.slice(0, -3), tail = s.slice(-3);
  return (n < 0 ? '−' : '') + (head ? head.replace(/\B(?=(\d\d)+$)/g, ',') + ',' : '') + tail;
};
/** ₹1,25,000; paise only when they are not zero. */
export function rupees(paise: number): string {
  const p = Math.abs(paise) % 100, r = Math.trunc(Math.abs(paise) / 100);
  return (paise < 0 ? '−' : '') + '₹' + group(r) + (p ? '.' + String(p).padStart(2, '0') : '');
}
/** A large figure, in whole rupees. What is missing is rounded up and what may be spent down, so it never looks better than it is. */
export const wholeRupees = (paise: number, up = false): string => rupees((up ? Math.ceil : Math.floor)(Math.abs(paise) / 100) * 100 * (paise < 0 ? -1 : 1));
/** Amounts in one column: when one of them has paise, all show two decimals. */
export function rupeeColumn(all: readonly number[]): (paise: number) => string { const fine = all.some(n => Math.abs(n) % 100 !== 0); return n => { const t = rupees(n); return fine && !t.includes('.') ? `${t}.00` : t; }; }
export const dateTitle = (s: string): string => `${dayName(s)} ${+s.slice(8)} ${monthName(s)}`;
export const dayName = (s: string): string => DAYS[weekday(s)]!;
export const dayShort = (s: string): string => dayName(s).slice(0, 3);
export const monthName = (s: string): string => MONTHS[+s.slice(5, 7) - 1]!;
export const dateLong = (s: string): string => `${dayName(s)}, ${+s.slice(8)} ${monthName(s)} ${s.slice(0, 4)}`;
export const dateShort = (s: string): string => `${+s.slice(8)} ${monthName(s).slice(0, 3)}`;
export const dateMid = (s: string): string => `${dayShort(s)} ${dateShort(s)}`;
export const dateYear = (s: string): string => `${dateShort(s)} ${s.slice(0, 4)}`;
export const dateMonth = (s: string): string => `${+s.slice(8)} ${monthName(s)}`;
export const monthLong = (m: string): string => `${monthName(m + '-01')} ${m.slice(0, 4)}`;

const WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];
/** Words for one to nine, figures from 10. */
export const count = (n: number): string => (n >= 0 && n < 10 ? WORDS[n]! : group(n));
export const sentence = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);
export const plural = (n: number, one: string, many = one + 's'): string => `${group(n)} ${n === 1 ? one : many}`;
export const plain = (n: number, places = 1): string => {
  const v = Math.round(n * 10 ** places) / 10 ** places, [a, b] = String(Math.abs(v)).split('.');
  return (v < 0 ? '−' : '') + group(+a!) + (b ? '.' + b : '');
};
export const duration = (min: number): string => {
  const h = Math.floor(min / 60), m = Math.round(min % 60);
  return h && m ? `${h} h ${m} min` : h ? `${h} h` : `${m} min`;
};
export const litres = (ml: number): string => (ml < 1000 ? `${group(ml)} ml` : `${plain(ml / 1000, 2)} L`);
export const kg = (grams: number): string => `${plain(grams / 1000, 1)} kg`;
export const pct = (x: number): string => `${Math.round(x * 100)}%`;
export const joinAnd = (a: string[]): string => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}`);
export const cm = (mm: number): string => `${plain(mm / 10, 1)} cm`;
/** Where times stand under each other: always with the minutes, 8:00 am. */
export const clockFull = (t: string): string => { const [h, m] = t.split(':') as [string, string]; return `${+h % 12 || 12}:${m} ${+h < 12 ? 'am' : 'pm'}`; };
/** "14:30" the way people say it: 2:30 pm, 4 pm, noon stays 12 pm. */
export const clock = (t: string): string => { const [h, m] = t.split(':') as [string, string]; return `${+h % 12 || 12}${m === '00' ? '' : `:${m}`} ${+h < 12 ? 'am' : 'pm'}`; };
