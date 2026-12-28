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

/** The longest streak there has been, by the same rules. */
export function bestStreak(rule: HabitRule, done: ReadonlySet<string>, today: string): Streak {
  let best = 0, n = 0; const { cadence, target = 1, start, pauses } = rule, first = [...done].reduce((a, d) => (d < a ? d : a), start);
  if (cadence === 'daily') { for (let d = first; d <= today; d = addDays(d, 1)) { if (done.has(d)) best = Math.max(best, ++n); else if (!pausedOn(pauses, d) && d !== today) n = 0; } return { n: best, unit: 'day' }; }
  for (let w = weekStart(first); w <= today; w = addDays(w, 7)) {
    if (weekCount(done, w) >= target) { best = Math.max(best, ++n); continue; }
    let excused = w < start || addDays(w, 6) >= today; for (let i = 0; i < 7; i++) if (pausedOn(pauses, addDays(w, i))) excused = true;
    if (!excused) n = 0;
  }
  return { n: best, unit: 'week' };
}
/** Is this habit asked for today? Daily: unless paused. Weekly: until this week's number is met, and on the day itself when done. */
export function dueToday(rule: HabitRule, done: ReadonlySet<string>, today: string): boolean {
  if (done.has(today)) return true;
  if (rule.start > today || pausedOn(rule.pauses, today)) return false;
  return rule.cadence === 'daily' || weekCount(done, weekStart(today)) < (rule.target ?? 1);
}
/** Under the name of a habit: its streak, or how far this week is. */
export function sayStreak(rule: HabitRule, done: ReadonlySet<string>, today: string): string {
  if (pausedOn(rule.pauses, today)) return 'Paused';
  const s = streak(rule, done, today);
  if (rule.cadence === 'daily') return s.n > 1 ? `${s.n} days in a row` : s.n === 1 ? '1 day' : 'Daily';
  const n = weekCount(done, weekStart(today)), t = rule.target ?? 1, week = `${n} of ${t} this week`;
  return s.n > 1 ? `${week} · ${s.n} weeks in a row` : week;
}
