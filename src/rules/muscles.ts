// Which muscles the ticked sets were for, and the rest between sets (5.3). Counts only: never what a muscle needs or whether it has recovered.
import type { WorkoutItem } from '../data/shapes';
import { addDays } from './dates';
import { joinAnd } from './format';

export const MUSCLES = ['chest', 'back', 'shoulders', 'biceps', 'triceps', 'core', 'quads', 'hamstrings', 'glutes', 'calves', 'forearms'] as const;
export type Muscle = (typeof MUSCLES)[number];
export const FULL = 'full-body';
export const muscleName = (m: string): string => (m === FULL ? 'full body' : m);
export type Span = 'today' | '7' | '30';
/** From how many sets on a muscle gets the next shade. */
export const STEPS: Record<Span, [number, number, number]> = { today: [1, 4, 8], '7': [1, 6, 12], '30': [1, 16, 32] };
export interface Counts { sets: Record<string, number>; /** Exercises with ticked sets and no muscles chosen, by their ID. */ without: string[] }
/** Each ticked set counts once for every muscle of its exercise. Skipped exercises and sets that are not ticked don't count. */
export function countSets(items: WorkoutItem[], musclesOf: (exerciseId: string) => string[] | undefined): Counts {
  const sets: Record<string, number> = {}, without = new Set<string>();
  for (const i of items) {
    const n = i.skipped ? 0 : i.sets.filter(s => s.done).length; if (!n) continue; const known = new Set((musclesOf(i.exerciseId) ?? []).filter(m => m === FULL || (MUSCLES as readonly string[]).includes(m)));
    if (!known.size) without.add(i.exerciseId); for (const m of known) sets[m] = (sets[m] ?? 0) + n;
  }
  return { sets, without: [...without] };
}
/** The workouts of a span that ends today, today included. */
export const inSpan = <T extends { day: string }>(l: T[], span: Span, today: string): T[] => { const from = span === 'today' ? today : addDays(today, 1 - Number(span)); return l.filter(s => s.day >= from && s.day <= today); };
/** 0 none, then 1 to 3. Full body colours every muscle. */
export function shadeOf(c: Counts, m: Muscle, span: Span): 0 | 1 | 2 | 3 { const n = (c.sets[m] ?? 0) + (c.sets[FULL] ?? 0), [a, b, d] = STEPS[span]; return n >= d ? 3 : n >= b ? 2 : n >= a ? 1 : 0; }
export const keyOf = (span: Span): [string, string, string] => { const [a, b, c] = STEPS[span]; return [`${a} to ${b - 1} sets`, `${b} to ${c - 1}`, `${c} or more`]; };
const listed = (c: Counts): [string, number][] => { const at = (m: string): number => (MUSCLES as readonly string[]).indexOf(m); return Object.entries(c.sets).sort(([a, x], [b, y]) => y - x || at(a) - at(b)); };
const said = (l: [string, number][]): string => { const t = l.map(([m, n], i) => `${muscleName(m)} ${n}${i ? '' : n === 1 ? ' set' : ' sets'}`).join(', '); return `${t.charAt(0).toUpperCase()}${t.slice(1)}.`; };
/** The line under the map: the four with the most sets, and for a longer time up to three with none. Forearms work along with so much that they are not named as missing. */
export function sayMuscles(c: Counts, span: Span): string {
  const l = listed(c); if (!l.length) return ''; const none = span === 'today' || c.sets[FULL] ? [] : MUSCLES.filter(m => m !== 'forearms' && !c.sets[m]).slice(0, 3);
  return `${said(l.slice(0, 4))}${none.length ? ` None logged for ${joinAnd(none)}.` : ''}`;
}
/** Everything the map shows, for those who can't see it. */
export const sayAll = (c: Counts): string => { const l = listed(c); return l.length ? said(l) : 'No sets yet.'; };

// ---------- the rest between two sets ----------
export const RESTS = [0, 60, 90, 120, 180], REST = 90;
/** Whole seconds until the end, from the clock, so a locked phone changes nothing. */
export const restLeft = (end: number, now: number): number => Math.max(0, Math.ceil((end - now) / 1000));
export const sayRest = (s: number): string => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
/** Something is still to be done: a set that is not ticked, in an exercise that is not skipped. */
export const setsLeft = (items: WorkoutItem[]): number => items.reduce((n, i) => n + (i.skipped ? 0 : i.sets.filter(s => !s.done).length), 0);
