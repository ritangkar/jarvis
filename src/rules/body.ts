// Food sums, workout records and averages (14-Rules, section 8). Unknown stays unknown. No targets, advice or judgements are ever made here.
import type { FoodTargetData } from '../data/schema.gen';
import type { Ingredient, MealItem, Nutrition, Per, WorkoutItem, WorkoutSet } from '../data/shapes';
import { minutes } from './dates';
import { duration, plain } from './format';

export const NUTRIENTS = ['kcal', 'protein', 'carbs', 'fat', 'fiber'] as const;
export type Nutrient = (typeof NUTRIENTS)[number];
export type Values = Partial<Record<Nutrient, number>>;
const round = (n: number, k: Nutrient): number => (k === 'kcal' ? Math.round(n) : Math.round(n * 10) / 10);
/** Values for an amount in grams, ml or pieces. A blank value stays blank. */
export function valuesFor(n: Partial<Nutrition>, per: Per, amount: number): Values {
  const out: Values = {}; for (const k of NUTRIENTS) { const v = n[k]; if (v !== undefined && v !== null) out[k] = round((v * amount) / per.amount, k); } return out;
}
export interface Total { sum: number; atLeast: boolean; none: boolean }
export function total(items: readonly Values[], k: Nutrient): Total {
  const known = items.filter(i => i[k] !== undefined); return { sum: round(known.reduce((s, i) => s + i[k]!, 0), k), atLeast: known.length < items.length, none: known.length === 0 };
}
/** "at least 42 g" when a part is unknown, "Unknown" when all of it is. */
export function sayTotal(t: Total, unit = ''): string { const n = `${plain(t.sum, 1)}${unit && ` ${unit}`}`; return t.none ? (t.atLeast ? 'Unknown' : n) : t.atLeast ? `at least ${n}` : n; }
/** One serving of a recipe. A total with an unknown ingredient is only "at least". */
export function recipeServing(list: Ingredient[], servings: number): Record<Nutrient, Total> {
  return Object.fromEntries(NUTRIENTS.map(k => { const t = total(list as Values[], k); return [k, { ...t, sum: round(t.sum / Math.max(1, servings), k) }]; })) as Record<Nutrient, Total>;
}
export const targetOn = <T extends { data: FoodTargetData; createdAt: number }>(all: T[], day: string): T | null => all.filter(t => t.data.from <= day).sort((a, b) => b.data.from.localeCompare(a.data.from) || b.createdAt - a.createdAt)[0] ?? null;
export type Meal = 'breakfast' | 'lunch' | 'snacks' | 'dinner' | 'other';
export const MEALS: [Meal, string][] = [['breakfast', 'Breakfast'], ['lunch', 'Lunch'], ['snacks', 'Snacks'], ['dinner', 'Dinner'], ['other', 'Other']];
export const mealAt = (time: string): Meal => { const m = minutes(time); return m >= 240 && m < 690 ? 'breakfast' : m >= 690 && m < 960 ? 'lunch' : m >= 960 && m < 1140 ? 'snacks' : 'dinner'; };
export const itemsOfMeal = (items: Record<string, MealItem>, meal: Meal): [string, MealItem][] => Object.entries(items).filter(([, i]) => i.meal === meal).sort((a, b) => a[1].at - b[1].at);

// ---------- workouts ----------
export interface Done { id: string; day: string; at: number; items: WorkoutItem[]; routineId?: string }
const order = (a: Done, b: Done): number => a.day.localeCompare(b.day) || a.at - b.at;
const plan = (s: WorkoutSet): WorkoutSet => { const { done: _d, ...x } = s; return x; };
/** Every set takes the last session of this routine, else the last time that exercise was done, else the plan. */
export function startSets(item: WorkoutItem, routineId: string, past: Done[]): WorkoutSet[] {
  const old = [...past].sort(order).reverse(), used = (d: Done): WorkoutSet[] | undefined => { const x = d.items.find(i => i.exerciseId === item.exerciseId && !i.skipped)?.sets.filter(s => s.done); return x?.length ? x : undefined; };
  for (const d of old) if (d.routineId === routineId) { const s = used(d); if (s) return s.map(plan); }
  for (const d of old) { const s = used(d); if (s) return s.map(plan); } return item.sets.map(plan);
}
export interface Best { exerciseId: string; name: string; kind: string; weightG?: number; reps?: number; seconds?: number; repsAt: Record<number, number>; day: string }
/** Bests from ticked sets only, always worked out again, so a correction corrects them. */
export function bests(sessions: Done[]): Map<string, Best> {
  const m = new Map<string, Best>();
  for (const d of [...sessions].sort(order)) for (const i of d.items) { if (i.skipped) continue; for (const s of i.sets) { if (!s.done) continue;
    const b = m.get(i.exerciseId) ?? { exerciseId: i.exerciseId, name: i.name, kind: i.kind, repsAt: {}, day: d.day }; let better = !m.has(i.exerciseId); b.name = i.name;
    if (i.kind === 'timed') { if ((s.seconds ?? 0) > (b.seconds ?? 0)) { b.seconds = s.seconds!; better = true; } }
    else if (i.kind === 'weight') { const r = s.reps ?? 0; if (r >= 1 && s.weightG) { if (s.weightG > (b.weightG ?? 0)) { b.weightG = s.weightG; better = true; } if (r > (b.repsAt[s.weightG] ?? 0)) b.repsAt[s.weightG] = r; } }
    else if ((s.reps ?? 0) > (b.reps ?? 0)) { b.reps = s.reps!; better = true; }
    if (better) b.day = d.day; m.set(i.exerciseId, b); } }
  return m;
}
const kilos = (g: number): string => `${plain(g / 1000, 2)} kg`;
export const saySeconds = (s: number): string => (s < 60 ? `${s} s` : s % 60 ? `${Math.floor(s / 60)} min ${s % 60} s` : duration(s / 60));
export function saySet(s: WorkoutSet, kind: string): string { return kind === 'timed' ? saySeconds(s.seconds ?? 0) : kind === 'weight' ? `${s.weightG ? kilos(s.weightG) : 'No weight'} × ${s.reps ?? 0}` : `${s.reps ?? 0} reps`; }
/** What a session improved on. The first time an exercise is done only sets the starting point. */
export function newRecords(id: string, sessions: Done[]): string[] {
  const all = [...sessions].sort(order), at = all.findIndex(s => s.id === id); if (at < 0) return []; const was = bests(all.slice(0, at)), now = bests([all[at]!]), out: string[] = [];
  for (const [ex, n] of now) { const o = was.get(ex); if (!o) continue;
    if (n.weightG && o.weightG && n.weightG > o.weightG) out.push(`${n.name}: ${kilos(n.weightG)}, up from ${kilos(o.weightG)}`);
    else { const w = Object.entries(n.repsAt).find(([k, r]) => o.repsAt[+k] !== undefined && r > o.repsAt[+k]!); if (w) out.push(`${n.name}: ${w[1]} reps at ${kilos(+w[0])}, up from ${o.repsAt[+w[0]]}`); }
    if (n.seconds && o.seconds && n.seconds > o.seconds) out.push(`${n.name}: ${saySeconds(n.seconds)}, up from ${saySeconds(o.seconds)}`); if (n.reps && o.reps && n.reps > o.reps) out.push(`${n.name}: ${n.reps} reps, up from ${o.reps}`); }
  return out;
}
export const setsDone = (items: WorkoutItem[]): number => items.reduce((n, i) => n + (i.skipped ? 0 : i.sets.filter(s => s.done).length), 0);

// ---------- trends ----------
/** Average of the days that have an entry, and how many those were. */
export const average = (v: (number | null)[]): { avg: number; days: number } | null => { const k = v.filter((x): x is number => x !== null); return k.length ? { avg: k.reduce((s, x) => s + x, 0) / k.length, days: k.length } : null; };
/** A typed lab value as a number for the chart, or null when it is words such as "negative". */
export const asNumber = (t: string): number | null => { const s = t.trim().replace(/,/g, ''); return /^[<>]?\s*-?\d+(\.\d+)?$/.test(s) ? Number(s.replace(/[<>\s]/g, '')) : null; };
/** Only entries with the same name and unit may share a chart. */
export const sameTest = (a: { name: string; unit?: string }, b: { name: string; unit?: string }): boolean => a.name.trim().toLowerCase() === b.name.trim().toLowerCase() && (a.unit ?? '').trim().toLowerCase() === (b.unit ?? '').trim().toLowerCase();
/** A medicine is present until its end date has passed. */
export const isPast = (end: string | undefined, today: string): boolean => end !== undefined && end < today;
