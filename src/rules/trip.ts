// A trip in figures and in order (V3-8). Spending is ordinary spending with a link; what is booked but not yet paid is shown apart, so nothing counts twice.
import type { TripData, TripItemData } from '../data/schema.gen';
import type { Entry } from './book';
import { addDays, diffDays } from './dates';
import { spendingOf } from './money';

export interface TItem { id: string; createdAt: number; data: TripItemData }
export const BOOKED = ['flight', 'train', 'bus', 'hotel', 'car', 'ticket'];
export const TKINDS: [string, string][] = [['activity', 'Activity'], ['move', 'Getting around'], ['flight', 'Flight'], ['train', 'Train'], ['bus', 'Bus'], ['hotel', 'Hotel or stay'], ['car', 'Rental car'], ['ticket', 'Ticket or entry'], ['other', 'Something else']];
export const kindOf = (k: string): string => TKINDS.find(x => x[0] === k)?.[1] ?? 'Something else';
export type TripState = 'idea' | 'before' | 'now' | 'over' | 'cancelled';
export const tripState = (t: TripData, today: string): TripState => (t.status === 'cancelled' ? 'cancelled' : t.status === 'done' || t.end < today ? 'over' : t.status === 'idea' ? 'idea' : t.start <= today ? 'now' : 'before');
export const tripDays = (t: Pick<TripData, 'start' | 'end'>): string[] => Array.from({ length: Math.min(366, Math.max(1, diffDays(t.start, t.end) + 1)) }, (_, i) => addDays(t.start, i));
/** One day in order: with a time first, then the flexible ones. A stay shows on every day it covers. */
export function dayPlan(items: TItem[], day: string): { item: TItem; role: 'at' | 'in' | 'out' | 'stay' }[] {
  const out = items.filter(i => i.data.status !== 'cancelled').flatMap((i): { item: TItem; role: 'at' | 'in' | 'out' | 'stay'; time: string }[] => { const d = i.data, end = d.endDate; if (d.kind === 'hotel' && end && d.date) return day === d.date ? [{ item: i, role: 'in', time: d.time ?? '98' }] : day === end ? [{ item: i, role: 'out', time: d.endTime ?? '00:00' }] : day > d.date && day < end ? [{ item: i, role: 'stay', time: '99' }] : []; return d.date === day ? [{ item: i, role: 'at', time: d.time ?? '98' }] : []; });
  return out.sort((a, b) => a.time.localeCompare(b.time) || (a.item.data.order ?? 0) - (b.item.data.order ?? 0) || a.item.createdAt - b.item.createdAt).map(({ item, role }) => ({ item, role }));
}
export interface TripMoney { budget: number | null; spent: number; open: number; left: number | null; expected: number; byCategory: [string, number][]; byPerson: [string, number][]; foreign: [string, number][] }
/** open = booked with a price, not cancelled, and not linked to an expense yet. */
export function tripMoney(t: TripData, items: TItem[], mine: (Entry & { fx?: { amount: number; currency: string } })[]): TripMoney {
  const spent = mine.reduce((s, e) => s + spendingOf(e), 0), ids = new Set(mine.map(e => e.id)), live = items.filter(i => i.data.status !== 'cancelled' && i.data.amount && !(i.data.txnId && ids.has(i.data.txnId))), openSum = live.reduce((s, i) => s + i.data.amount!, 0), cat = new Map<string, number>(), who = new Map<string, number>(), fx = new Map<string, number>();
  for (const e of mine) { const v = spendingOf(e); cat.set(e.category ?? '', (cat.get(e.category ?? '') ?? 0) + v); if (e.fx) fx.set(e.fx.currency, (fx.get(e.fx.currency) ?? 0) + (e.kind === 'refund' ? -e.fx.amount : e.fx.amount)); for (const p of t.people ?? []) if (new RegExp(`(^|\\W)${p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}($|\\W)`, 'i').test(e.note ?? '')) { who.set(p, (who.get(p) ?? 0) + v); break; } }
  const by = (m: Map<string, number>): [string, number][] => [...m].filter(([, v]) => v !== 0).sort((a, b) => b[1] - a[1]);
  return { budget: t.budget ?? null, spent, open: openSum, left: t.budget ? t.budget - spent : null, expected: spent + openSum, byCategory: by(cat), byPerson: by(who), foreign: by(fx) };
}
