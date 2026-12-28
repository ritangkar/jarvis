// How training went over time (V3-6.6). Sums of what was ticked; no plan and no advice.
import type { WorkoutItem } from '../data/shapes';
import type { Done } from './body';
import { addDays, weekStart } from './dates';

export interface ExDay { day: string; id: string; sets: number; reps: number; volume: number; topKg: number; seconds: number }
const doneSets = (i: WorkoutItem) => (i.skipped ? [] : i.sets.filter(s => s.done));
/** Weight in grams times repetitions, over the ticked sets. */
export const volumeOf = (items: WorkoutItem[]): number => items.reduce((s, i) => s + doneSets(i).reduce((n, x) => n + (x.weightG ?? 0) * (x.reps ?? 0), 0), 0);
export function exerciseDays(all: Done[], exerciseId: string): ExDay[] {
  return [...all].sort((a, b) => a.day.localeCompare(b.day) || a.at - b.at).flatMap(s => { const l = s.items.filter(i => i.exerciseId === exerciseId).flatMap(doneSets); return l.length ? [{ day: s.day, id: s.id, sets: l.length, reps: l.reduce((n, x) => n + (x.reps ?? 0), 0), volume: l.reduce((n, x) => n + (x.weightG ?? 0) * (x.reps ?? 0), 0), topKg: Math.max(0, ...l.map(x => x.weightG ?? 0)), seconds: Math.max(0, ...l.map(x => x.seconds ?? 0)) }] : []; });
}
export const exercisesDone = (all: Done[]): { id: string; name: string; kind: string; times: number }[] => { const m = new Map<string, { id: string; name: string; kind: string; times: number }>(); for (const s of all) for (const i of s.items) if (doneSets(i).length) { const x = m.get(i.exerciseId) ?? { id: i.exerciseId, name: i.name, kind: i.kind, times: 0 }; x.times++; m.set(i.exerciseId, x); } return [...m.values()].sort((a, b) => b.times - a.times || a.name.localeCompare(b.name)); };
/** Weeks with at least one workout, out of the last n, the present one included. */
export function consistency(all: Done[], today: string, n: number): { weeks: number; trained: number; perWeek: number; run: number } {
  const on = new Set(all.map(s => weekStart(s.day))), w = weekStart(today), list = Array.from({ length: n }, (_, i) => addDays(w, -7 * i)), first = all.map(s => s.day).sort()[0], live = first ? list.filter(x => x >= weekStart(first)) : [];
  let run = 0; for (const x of live) { if (on.has(x)) run++; else if (x === w) continue; else break; } return { weeks: live.length, trained: live.filter(x => on.has(x)).length, perWeek: live.length ? all.filter(s => s.day >= live.at(-1)!).length / live.length : 0, run };
}
export function routines(all: Done[]): { id: string; times: number; volume: number; sets: number; last: string }[] { const m = new Map<string, Done[]>(); for (const s of all) if (s.routineId) m.set(s.routineId, [...(m.get(s.routineId) ?? []), s]); return [...m].map(([id, l]) => ({ id, times: l.length, volume: Math.round(l.reduce((s, x) => s + volumeOf(x.items), 0) / l.length), sets: Math.round(l.reduce((s, x) => s + x.items.reduce((n, i) => n + doneSets(i).length, 0), 0) / l.length), last: l.map(x => x.day).sort().at(-1)! })).sort((a, b) => b.times - a.times); }
