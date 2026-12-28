// Goals from logs, journal questions, yearly dates and expiry (14-Rules, sections 9, 12, 13).
import type { GoalData, ImportantDateData } from '../data/schema.gen';
import { diffDays, lastDay } from './dates';
import { goalProgress, type GoalFacts } from './goals';

export interface GoalLogs {
  weights: { day: string; grams: number }[]; workouts: string[]; habitDays: (id: string) => Iterable<string>; saved: (id: string, on: string) => { saved: number; target: number } | null;
}
/** The facts behind a goal on one day. null: what it counts is gone. */
export function goalFacts(g: GoalData, l: GoalLogs, on: string): GoalFacts | null {
  const m = g.metric ?? {}, from = m.start ?? '0000', within = (d: string): boolean => d >= from && d <= on;
  switch (g.method) {
    case 'savings': { const s = m.savingsGoalId ? l.saved(m.savingsGoalId, on) : null; return s && { method: 'savings', ...s }; }
    case 'weight': { const w = l.weights.filter(x => x.day <= on).sort((a, b) => b.day.localeCompare(a.day))[0]; return m.startValue === undefined || m.targetValue === undefined ? null : { method: 'weight', startValue: m.startValue, targetValue: m.targetValue, current: w?.grams ?? null }; }
    case 'count': return { method: 'count', count: l.workouts.filter(within).length, targetValue: m.targetValue ?? 0 };
    case 'habit': return m.habitId ? { method: 'habit', count: [...l.habitDays(m.habitId)].filter(within).length, targetValue: m.targetValue ?? 0 } : null;
    default: return { method: 'milestones', milestones: (g.milestones ?? []).map(x => ({ done: Boolean(x.done) && (x.date ?? '') <= on })) };
  }
}
export const progressOn = (g: GoalData, l: GoalLogs, on: string): number | null => { const f = goalFacts(g, l, on); return f && goalProgress(f); };

export const QUESTIONS = ['What went well today?', 'What took more effort than expected?', 'What are you glad you did?', 'What would make tomorrow easier?', 'Who did you enjoy time with?', 'What did you learn?', 'What can wait?', 'What gave you energy?', 'What is still on your mind?', 'One thing you want to remember about today?'];
/** Two a day, in turn by date, so never the same two on two days running. */
export function questionsFor(day: string): { id: string; q: string }[] { const n = ((diffDays('2027-01-01', day) % 5) + 5) % 5; return [n * 2, n * 2 + 1].map(i => ({ id: `q${i + 1}`, q: QUESTIONS[i]! })); }

/** The next time a yearly date comes, today included. 29 February falls on the 28th in other years. */
export function nextYearly(monthDay: string, today: string): string {
  const [m, d] = monthDay.split('-').map(Number) as [number, number], on = (y: number): string => `${y}-${String(m).padStart(2, '0')}-${String(Math.min(d, lastDay(y, m))).padStart(2, '0')}`, y = +today.slice(0, 4), here = on(y); return here >= today ? here : on(y + 1);
}
export const isMonthDay = (s: string): boolean => { const x = /^(\d\d)-(\d\d)$/.exec(s); return Boolean(x) && +x![1]! >= 1 && +x![1]! <= 12 && +x![2]! >= 1 && +x![2]! <= lastDay(2028, +x![1]!); };
/** Shown from some days before (7 unless set) until the day itself. */
export function dateSoon(d: ImportantDateData, today: string): { on: string; days: number; years: number | null } | null { const on = nextYearly(d.monthDay, today), days = diffDays(today, on); return days <= (d.promptDays ?? 7) ? { on, days, years: d.year ? +on.slice(0, 4) - d.year : null } : null; }
export type Threshold = 'd90' | 'd30' | 'd7' | 'expired';
/** A dismissed prompt comes back at the next step, because the step is part of its name. */
export function expiryStep(expiry: string | undefined, today: string): { step: Threshold; days: number } | null { if (!expiry) return null; const days = diffDays(today, expiry); return days < 0 ? { step: 'expired', days } : days <= 7 ? { step: 'd7', days } : days <= 30 ? { step: 'd30', days } : days <= 90 ? { step: 'd90', days } : null; }
