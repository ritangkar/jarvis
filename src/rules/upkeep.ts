// Things that come back: servicing, preventive care, keeping in touch. The next date is worked out from the last one, never stored.
import type { UpkeepData } from '../data/schema.gen';
import { addDays, addMonths, diffDays } from './dates';

export const UNITS: [string, string][] = [['days', 'days'], ['weeks', 'weeks'], ['months', 'months'], ['years', 'years']];
export const sayEvery = (every: number, unit: string): string => (every === 1 ? `Every ${unit.replace(/s$/, '')}` : `Every ${every} ${unit}`);
export function step(from: string, every: number, unit: string): string {
  const n = Math.max(1, Math.round(every));
  return unit === 'days' ? addDays(from, n) : unit === 'weeks' ? addDays(from, n * 7) : addMonths(from, unit === 'years' ? n * 12 : n);
}
export const lastDone = (u: Pick<UpkeepData, 'log'>): string | null => Object.values(u.log ?? {}).map(l => l.date).sort().at(-1) ?? null;
/** The first date counts until something was done; after that it is the last time plus the interval. */
export function nextDue(u: Pick<UpkeepData, 'log' | 'every' | 'unit' | 'start'>): string { const l = lastDone(u); return l ? step(l, u.every, u.unit) : u.start; }
export type Due = 'late' | 'soon' | 'later';
export const dueState = (due: string, today: string, soon = 30): Due => (due < today ? 'late' : diffDays(today, due) <= soon ? 'soon' : 'later');
export const sayDue = (due: string, today: string): string => { const n = diffDays(today, due); return n === 0 ? 'today' : n === 1 ? 'tomorrow' : n === -1 ? 'yesterday' : n > 0 ? `in ${n} days` : `${-n} days ago`; };
/** When to get in touch again: a day the owner chose, or the last time plus the interval. null = nothing was asked for. */
export function nextTalk(c: { nextTalk?: string; everyDays?: number; talks?: Record<string, { date: string }> }, since: string): string | null {
  const last = Object.values(c.talks ?? {}).map(t => t.date).sort().at(-1); if (c.nextTalk && (!last || c.nextTalk > last)) return c.nextTalk;
  return c.everyDays ? addDays(last ?? since, c.everyDays) : null;
}
