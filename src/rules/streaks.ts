// Habit streaks (FR-HAB-02). Always worked out from history, never stored.
import { addDays, weekStart } from './dates';
import type { Pause } from '../data/shapes';

export interface HabitRule { cadence: string; target?: number; start: string; pauses?: Pause[] }
export interface Streak { n: number; unit: 'day' | 'week' }

export const pausedOn = (pauses: Pause[] | undefined, d: string): boolean => (pauses ?? []).some(p => d >= p.from && (p.to == null || d <= p.to));
export const weekCount = (done: ReadonlySet<string>, monday: string): number => {
  let c = 0; for (let i = 0; i < 7; i++) if (done.has(addDays(monday, i))) c++; return c;
};

export function streak({ cadence, target = 1, start, pauses = [] }: HabitRule, done: ReadonlySet<string>, today: string): Streak {
  let n = 0;
  if (cadence === 'daily') {
    let d = done.has(today) ? today : addDays(today, -1); // today cannot break a streak yet
    for (; d >= start; d = addDays(d, -1)) { if (done.has(d)) n++; else if (!pausedOn(pauses, d)) break; }
    return { n, unit: 'day' };
  }
  let w = weekStart(today);
  if (weekCount(done, w) >= target) n++; // this week counts once met, never breaks before it ends
  for (w = addDays(w, -7); addDays(w, 6) >= start; w = addDays(w, -7)) {
    if (weekCount(done, w) >= target) { n++; continue; }
    let excused = w < start; // first, partial week
    for (let i = 0; i < 7; i++) if (pausedOn(pauses, addDays(w, i))) excused = true;
    if (!excused) break;
  }
  return { n, unit: 'week' };
}
