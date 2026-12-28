// What is logged again and again, found in the logs themselves: one-tap expenses and usual meals. Nothing extra is stored.
import type { MealItem } from '../data/shapes';
import { addDays } from './dates';
import type { Entry } from './book';

const key = (s: string): string => s.trim().toLowerCase().replace(/\s+/g, ' ');
export interface Quick { note: string; amount: number; category?: string; from: string; times: number }
/** The same words and amount at least twice in 60 days. Bills, goals and EMIs have their own buttons. */
export function quickExpenses(all: Entry[], today: string, live: (account: string) => boolean, max = 6): Quick[] {
  const since = addDays(today, -60), m = new Map<string, Quick & { last: number }>();
  for (const e of [...all].sort((a, b) => a.date.localeCompare(b.date) || a.at - b.at)) {
    if (e.kind !== 'expense' || !e.note?.trim() || !e.from || e.date < since || e.date > today || e.billId || e.goalId || e.emiPlan || e.settles) continue;
    const k = `${key(e.note)}|${e.amount}`, old = m.get(k); m.set(k, { note: e.note.trim(), amount: e.amount, category: e.category, from: e.from, times: (old?.times ?? 0) + 1, last: Date.parse(e.date) + e.at / 1e13 });
  }
  return [...m.values()].filter(q => q.times > 1 && live(q.from)).sort((a, b) => b.times - a.times || b.last - a.last).slice(0, max).map(({ last: _l, ...q }) => q);
}
export interface UsualMeal { items: MealItem[]; label: string; kcal: number | null; times: number }
/** Yesterday's first, then what was eaten most often at this meal in the last 30 days. */
export function usualMeals(days: { day: string; items: Record<string, MealItem> }[], meal: string, day: string, max = 4): UsualMeal[] {
  const from = addDays(day, -30), m = new Map<string, { items: MealItem[]; times: number; last: string }>();
  for (const d of [...days].sort((a, b) => a.day.localeCompare(b.day))) { if (d.day < from || d.day >= day) continue; const items = Object.values(d.items).filter(i => i.meal === meal).sort((a, b) => a.at - b.at); if (!items.length) continue; const k = items.map(i => `${key(i.name)}|${i.qty}|${i.unit}`).sort().join(';'), o = m.get(k); m.set(k, { items, times: (o?.times ?? 0) + 1, last: d.day }); }
  const y = addDays(day, -1); return [...m.values()].filter(x => x.last === y || x.times > 1).sort((a, b) => Number(b.last === y) - Number(a.last === y) || b.times - a.times || b.last.localeCompare(a.last)).slice(0, max)
    .map(x => ({ items: x.items, times: x.times, label: x.last === y ? 'Same as yesterday' : `${x.times} times in 30 days`, kcal: x.items.every(i => i.kcal !== undefined) ? x.items.reduce((s, i) => s + i.kcal!, 0) : null }));
}
