import type { HabitData } from '../../data/schema.gen';
import type { Rec } from '../../data/db';
import type { Done } from '../../data/store';
import { store } from '../../app/boot';
import { dueToday } from '../../rules/streaks';
import { saveDay } from '../shared/day';
import { save } from '../shared/data';

export type Habit = Rec<'habit'>;
export const habits = (archived = false): Habit[] => store.all('habit').filter(h => Boolean(h.data.archived) === archived).sort((a, b) => (a.data.order ?? 0) - (b.data.order ?? 0) || a.createdAt - b.createdAt);
/** The days each habit was done, from the day records. */
export function doneDays(): Map<string, Set<string>> {
  const m = new Map<string, Set<string>>();
  for (const d of store.all('day')) for (const [id, v] of Object.entries(d.data.habits ?? {})) if (v) { let s = m.get(id); if (!s) m.set(id, s = new Set()); s.add(d.day!); }
  return m;
}
export const NONE: ReadonlySet<string> = new Set();
export const ruleOf = (d: HabitData) => ({ cadence: d.cadence, target: d.target, start: d.start, pauses: d.pauses });
/** What the ring counts (14-Rules, section 7). */
export function habitCount(today: string): { done: number; all: number } { const m = doneDays(), due = habits().filter(h => dueToday(ruleOf(h.data), m.get(h.id) ?? NONE, today)); return { all: due.length, done: due.filter(h => m.get(h.id)?.has(today)).length }; }
export const mark = (h: Habit, day: string, on: boolean): Promise<Done | null> => save(saveDay(day, d => { const habits = { ...d.habits }; if (on) habits[h.id] = true; else delete habits[h.id]; return { ...d, habits }; }), on ? `${h.data.name}: done.` : `${h.data.name}: not done.`);
