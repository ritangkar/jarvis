// Figures for a week, a month or a year (14-Rules, section 14). Worked out from logs only; unknown is left out, never shown as 0.
import type { DayData, GoalData, HabitData } from '../data/schema.gen';
import { addDays, addMonths, diffDays, monthEnd, monthOf, weekStart } from './dates';
import { average, newRecords, type Done } from './body';
import type { Entry } from './book';
import { sumsBetween, type MonthSums } from './book';
import { progressOn, type GoalLogs } from './mind';
import { itemsOn, type PlanData } from './plan';
import { pausedOn, streak } from './streaks';

export type Period = 'week' | 'month' | 'year';
export interface ReviewInput {
  today: string; days: Map<string, DayData>; mealDays: Set<string>; plan: PlanData; habits: { id: string; data: HabitData }[]; habitDays: (id: string) => ReadonlySet<string>; money: Entry[]; hasMoney: boolean; sessions: Done[]; goals: { id: string; data: GoalData; editedAt: string }[]; logs: GoalLogs; achievements: { day: string; title: string }[]; checks: string[];
}
export interface Avg { avg: number; days: number }
export interface Figures {
  from: string; to: string; partial: boolean; loggedDays: number; tasksDone: number; tasksPlanned: number; fullDays: number; fullDay: string | null; habits: { id: string; name: string; done: number; target: number; met: boolean; streak: number; unit: 'day' | 'week' }[]; money: MonthSums | null;
  foodDays: number; waterDays: number; workouts: number; records: string[]; sleep: Avg | null; energy: Avg | null; mood: Avg | null; goals: { id: string; title: string; from: number; to: number }[]; achieved: string[]; achievements: string[]; checkedOn: string | null;
}
export const periodEnd = (p: Period, start: string): string => (p === 'week' ? addDays(start, 6) : p === 'month' ? monthEnd(monthOf(start)) : `${start.slice(0, 4)}-12-31`);
export const periodStart = (p: Period, day: string): string => (p === 'week' ? weekStart(day) : p === 'month' ? `${monthOf(day)}-01` : `${day.slice(0, 4)}-01-01`);
export const periodBefore = (p: Period, start: string): string => (p === 'week' ? addDays(start, -7) : p === 'month' ? addMonths(start, -1) : `${+start.slice(0, 4) - 1}-01-01`);
/** The newest one that is over: a week from Monday, a month from the 1st, a year from 1 January. */
export const latestReady = (p: Period, today: string): string => periodBefore(p, periodStart(p, today));
const logged = (d: DayData | undefined): boolean => Boolean(d && (d.sleep || d.mood || d.energy || d.weightG || d.steps || Object.keys(d.water ?? {}).length || Object.keys(d.habits ?? {}).length || Object.keys(d.meds ?? {}).length || Object.keys(d.journal ?? {}).length));

export function figuresFor(p: Period, start: string, x: ReviewInput): Figures {
  const end = periodEnd(p, start), to = end < x.today ? end : x.today, list: string[] = []; for (let d = start; d <= to; d = addDays(d, 1)) list.push(d);
  const inside = (d: string): boolean => d >= start && d <= to, moneyIn = x.money.filter(e => inside(e.date)), trained = x.sessions.filter(s => inside(s.day)), day = (d: string): DayData => x.days.get(d) ?? {};
  let tasksDone = 0, tasksPlanned = 0, fullDays = 0, fullDay: string | null = null, loggedDays = 0; const spentDays = new Set(moneyIn.map(e => e.date)), gymDays = new Set(trained.map(s => s.day));
  for (const d of list) {
    const t = itemsOn(d, x.plan).filter(i => i.kind !== 'appointment'), done = t.filter(i => i.done).length; tasksDone += done; tasksPlanned += t.length; if (t.length && done === t.length) { fullDays++; fullDay = d; }
    if (logged(x.days.get(d)) || x.mealDays.has(d) || spentDays.has(d) || gymDays.has(d) || done) loggedDays++;
  }
  const habits = x.habits.filter(h => !h.data.archived && h.data.start <= to).map(h => {
    const done = x.habitDays(h.id), n = list.filter(d => done.has(d)).length, live = list.filter(d => d >= h.data.start && !pausedOn(h.data.pauses, d)), s = streak({ cadence: h.data.cadence, target: h.data.target, start: h.data.start, pauses: h.data.pauses }, done, to); let target = live.length, met = n >= target && target > 0;
    if (h.data.cadence === 'weekly') { target = live.length ? Math.max(1, Math.round((live.length * h.data.target) / 7)) : 0; met = target > 0 && n >= target; }
    return { id: h.id, name: h.data.name, done: n, target, met, streak: s.n, unit: s.unit };
  }).filter(h => h.target > 0);
  const avg = (f: (d: DayData) => number | undefined): Avg | null => average(list.map(d => f(day(d)) ?? null)), before = addDays(start, -1);
  return {
    from: start, to, partial: to < end, loggedDays, tasksDone, tasksPlanned, fullDays, fullDay, habits, money: x.hasMoney ? sumsBetween(x.money, start, to) : null, foodDays: list.filter(d => x.mealDays.has(d)).length, waterDays: list.filter(d => Object.keys(day(d).water ?? {}).length > 0).length, workouts: trained.length, records: trained.flatMap(s => newRecords(s.id, x.sessions)),
    sleep: avg(d => d.sleep?.minutes), energy: avg(d => d.energy), mood: avg(d => d.mood), goals: x.goals.flatMap(g => { const a = progressOn(g.data, x.logs, before) ?? 0, b = progressOn(g.data, x.logs, to); return b !== null && b > a ? [{ id: g.id, title: g.data.title, from: a, to: b }] : []; }), achieved: x.goals.filter(g => g.data.status === 'achieved' && inside(g.editedAt)).map(g => g.data.title),
    achievements: x.achievements.filter(a => inside(a.day)).map(a => a.title), checkedOn: x.checks.filter(inside).sort().reverse()[0] ?? null,
  };
}
/** Fewer than three days with any entry is said openly. */
export const tooLittle = (f: Figures): boolean => f.loggedDays < 3;
export const daysIn = (f: Figures): number => diffDays(f.from, f.to) + 1;
