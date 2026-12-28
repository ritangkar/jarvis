// Habits in the balance wheel: the last 28 days, done against planned, without paused days and days before the start (14-Rules, section 9).
import { addDays } from './dates';
import { pausedOn, type HabitRule } from './streaks';
export function habitShare(h: HabitRule, done: ReadonlySet<string>, today: string): { done: number; planned: number; share: number } | null {
  // Today counts only once it is ticked, so the morning does not pull the figure down.
  const live = Array.from({ length: 28 }, (_, i) => addDays(today, -i)).filter(d => (d !== today || done.has(d)) && d >= h.start && !pausedOn(h.pauses, d)), n = live.filter(d => done.has(d)).length, planned = h.cadence === 'weekly' ? (live.length * (h.target ?? 1)) / 7 : live.length;
  return planned > 0 ? { done: n, planned: Math.round(planned * 10) / 10, share: Math.min(1, n / planned) } : null;
}
