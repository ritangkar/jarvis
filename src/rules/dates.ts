// Local calendar days as 'YYYY-MM-DD'. Pure: "today" is always passed in, never read from the clock.
const ms = (s: string): number => { const [y, m, d] = s.split('-').map(Number); return Date.UTC(y!, m! - 1, d!); };
const pad = (n: number): string => String(n).padStart(2, '0');

export const FIRST_DAY = '2027-01-01'; // records start here (FR-SYS-17)

export const addDays = (s: string, n: number): string => new Date(ms(s) + n * 864e5).toISOString().slice(0, 10);
export const diffDays = (a: string, b: string): number => Math.round((ms(b) - ms(a)) / 864e5);
export const weekday = (s: string): number => (new Date(ms(s)).getUTCDay() + 6) % 7; // Monday = 0
export const weekStart = (s: string): string => addDays(s, -weekday(s));
export const lastDay = (y: number, m: number): number => new Date(Date.UTC(y, m, 0)).getUTCDate();
export const isDate = (s: unknown): s is string => typeof s === 'string' && /^\d{4}-\d\d-\d\d$/.test(s) && !Number.isNaN(ms(s)) && addDays(s, 0) === s;
export const isTime = (s: unknown): s is string => typeof s === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(s);

/** m may overflow 1 to 12; the day is clamped to the month's last day. */
export function monthDay(y: number, m: number, day: number): string {
  y += Math.floor((m - 1) / 12); m = ((m - 1) % 12 + 12) % 12 + 1;
  return `${y}-${pad(m)}-${pad(Math.min(day, lastDay(y, m)))}`;
}
export const addMonths = (s: string, n: number, day = +s.slice(8)): string => monthDay(+s.slice(0, 4), +s.slice(5, 7) + n, day);
export const monthOf = (s: string): string => s.slice(0, 7);
export const monthEnd = (month: string): string => monthDay(+month.slice(0, 4), +month.slice(5, 7), 31);

/** The device's local calendar day for a moment. The only place a Date becomes a day. */
export const localDay = (d: Date): string => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const localTime = (d: Date): string => `${pad(d.getHours())}:${pad(d.getMinutes())}`;

/** Entries may be dated from 1 January 2027 to today (or the first day itself, before it arrives). */
export const canLogOn = (day: string, today: string): boolean => isDate(day) && day <= today && (day >= FIRST_DAY || day === today);

export const minutes = (t: string): number => { const [h, m] = t.split(':').map(Number); return h! * 60 + m!; };
export const fromMinutes = (n: number): string => { const v = ((Math.round(n) % 1440) + 1440) % 1440; return `${pad(Math.floor(v / 60))}:${pad(v % 60)}`; };

export type Part = 'morning' | 'afternoon' | 'evening';
export const PARTS: Part[] = ['morning', 'afternoon', 'evening'];
/** Morning 04:00 to 11:59, afternoon to 16:59, evening from 17:00 and through the night. */
export function partOf(time: string): Part {
  const m = minutes(time);
  return m >= 240 && m < 720 ? 'morning' : m >= 720 && m < 1020 ? 'afternoon' : 'evening';
}

/** The night belongs to the wake-up date; bedtime may be before midnight. */
export const sleepMinutes = (bed: string, wake: string): number => ((minutes(wake) - minutes(bed)) % 1440 + 1440) % 1440;

/** ISO week number, used to vary the weekly letter. */
export function isoWeek(s: string): number {
  const thu = addDays(weekStart(s), 3);
  return Math.floor(diffDays(`${thu.slice(0, 4)}-01-01`, thu) / 7) + 1;
}
