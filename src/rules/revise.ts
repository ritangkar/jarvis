// When to look at something again (spaced repetition, after the well-known SM-2 method). The factors can be changed in Learning.
import type { CardData } from '../data/schema.gen';
import { addDays, diffDays } from './dates';

/** 1 forgot, 2 hard, 3 good, 4 easy. */
export type Grade = 1 | 2 | 3 | 4;
export const GRADES: [Grade, string][] = [[1, 'Forgot'], [2, 'Hard'], [3, 'Good'], [4, 'Easy']];
export interface Pace { hard: number; good: number; easy: number }
/** hard: growth after "hard". good: how fast gaps grow at first. easy: extra growth after "easy". */
export const PACE: Pace = { hard: 1.2, good: 2.5, easy: 1.3 };
const LOG = 60, LONGEST = 365;
type Due = Pick<CardData, 'due' | 'paused'>;
export const isDue = (c: Due, today: string): boolean => !c.paused && (c.due ?? today) <= today;
export function nextGap(c: Pick<CardData, 'gap' | 'ease' | 'reps'>, g: Grade, pace: Pace = PACE): number {
  const gap = c.gap ?? 0, ease = c.ease ?? pace.good, reps = c.reps ?? 0;
  if (g === 1) return 1;
  if (reps === 0) return g === 4 ? 4 : g === 3 ? 2 : 1;
  const grown = g === 2 ? gap * pace.hard : g === 3 ? gap * ease : gap * ease * pace.easy;
  return Math.min(LONGEST, Math.max(gap + 1, Math.round(grown)));
}
export function revise(c: CardData, g: Grade, today: string, pace: Pace = PACE): CardData {
  const gap = nextGap(c, g, pace), ease = Math.min(3, Math.max(1.3, Math.round(((c.ease ?? pace.good) + [0, -0.2, -0.15, 0, 0.1][g]!) * 100) / 100));
  const log = Object.fromEntries([...Object.entries(c.log ?? {}).filter(([d]) => d !== today), [today, g] as [string, number]].sort(([a], [b]) => a.localeCompare(b)).slice(-LOG));
  return { ...c, gap, ease, reps: g === 1 ? 0 : (c.reps ?? 0) + 1, lapses: (c.lapses ?? 0) + (g === 1 ? 1 : 0), due: addDays(today, gap), log };
}
export type Strength = 'new' | 'learning' | 'known';
export const strength = (c: Pick<CardData, 'gap' | 'log'>): Strength => (!Object.keys(c.log ?? {}).length ? 'new' : (c.gap ?? 0) >= 21 ? 'known' : 'learning');
export function queue(cards: { id: string; data: CardData }[], today: string): { due: typeof cards; late: number; soon: typeof cards } {
  const due = cards.filter(c => isDue(c.data, today)).sort((a, b) => (a.data.due ?? today).localeCompare(b.data.due ?? today));
  return { due, late: due.filter(c => (c.data.due ?? today) < today).length, soon: cards.filter(c => !c.data.paused && !isDue(c.data, today) && diffDays(today, c.data.due!) <= 7).sort((a, b) => a.data.due!.localeCompare(b.data.due!)) };
}
/** Cards looked at on each day, from their logs. */
export function practice(cards: { data: CardData }[]): Map<string, { n: number; knew: number }> {
  const m = new Map<string, { n: number; knew: number }>();
  for (const c of cards) for (const [d, g] of Object.entries(c.data.log ?? {})) { const x = m.get(d) ?? { n: 0, knew: 0 }; x.n++; if (g > 1) x.knew++; m.set(d, x); }
  return m;
}
