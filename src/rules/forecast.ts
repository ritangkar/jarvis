// The everyday balance, day by day, until the next income: what is there, minus what is due. No advice, and no guess unless asked for.
import type { Entry } from './book';
import { addDays, diffDays } from './dates';
export interface Due { day: string; amount: number; name: string }
export interface Step { day: string; balance: number; due: Due[] }
/** Overdue payments count today. perDay is taken off from tomorrow on. */
export function forecast(balance: number, today: string, until: string, dues: Due[], perDay = 0): { steps: Step[]; low: Step } {
  const steps: Step[] = []; let b = balance;
  for (let d = today; d <= until; d = addDays(d, 1)) { const due = dues.filter(x => (d === today ? x.day <= d : x.day === d)); b -= due.reduce((s, x) => s + x.amount, 0) + (d === today ? 0 : perDay); steps.push({ day: d, balance: b, due }); }
  return { steps, low: steps.reduce((a, s) => (s.balance < a.balance ? s : a), steps[0]!) };
}
/** Ordinary spending from everyday accounts a day, over up to 28 full days. null when there is less than a week to go by. */
export function usualPerDay(all: Entry[], today: string, everyday: ReadonlySet<string>): { perDay: number; days: number } | null {
  const mine = all.filter(e => e.date < today && ((e.kind === 'expense' && everyday.has(e.from ?? '')) || (e.kind === 'refund' && everyday.has(e.to ?? ''))) && !e.settles && !e.billId && !e.emiPlan), first = mine.map(e => e.date).sort()[0]; if (!first) return null;
  const from = first > addDays(today, -28) ? first : addDays(today, -28), days = diffDays(from, today); if (days < 7) return null;
  const sum = mine.filter(e => e.date >= from).reduce((s, e) => s + (e.kind === 'refund' ? -e.amount : e.amount), 0); return { perDay: Math.max(0, Math.round(sum / days / 100) * 100), days };
}
