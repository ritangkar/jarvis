// Looking ahead with money: runway, goal projections, what-ifs, yearly commitments. Plain sums from what was logged and assumed; no advice.
import type { BillData, PurchaseData } from '../data/schema.gen';
import type { Fx } from '../data/shapes';
import type { Entry } from './book';
import { dueDays, type R } from './book';
import { addDays, addMonths, diffDays, monthEnd, monthOf } from './dates';
import { spendingOf } from './money';

// ---------- other currencies ----------
export const CURRENCIES = ['USD', 'EUR', 'GBP', 'JPY', 'AED', 'SGD', 'THB', 'AUD', 'CAD', 'CHF', 'CNY', 'NPR', 'BDT', 'LKR', 'MYR', 'IDR', 'VND', 'KRW'];
/** amount in hundredths of the currency, rate in rupees for one unit: whole paise. */
export const toRupees = (fx: Pick<Fx, 'amount' | 'rate'>): number => Math.round(fx.amount * fx.rate);
export const sayFx = (fx: Fx): string => `${fx.currency} ${(fx.amount / 100).toLocaleString('en-IN', { minimumFractionDigits: fx.amount % 100 ? 2 : 0, maximumFractionDigits: 2 })} at ${fx.rate}`;

// ---------- runway ----------
export interface MonthUse { month: string; total: number; essential: number }
export const MONTH = 30.4375;
/** Whole months only: the present one would look too cheap. */
export function monthsBefore(e: Entry[], essential: ReadonlySet<string>, today: string, n: number): MonthUse[] {
  const first = e.map(x => x.date).sort()[0]; if (!first) return [];
  const from = first.endsWith('-01') || +first.slice(8) <= 3 ? monthOf(first) : monthOf(addMonths(`${monthOf(first)}-01`, 1)), out: MonthUse[] = [];
  for (let i = 1; i <= n; i++) {
    const m = monthOf(addMonths(`${monthOf(today)}-01`, -i)); if (m < from) break;
    const mine = e.filter(x => monthOf(x.date) === m); out.unshift({ month: m, total: mine.reduce((s, x) => s + spendingOf(x), 0), essential: mine.filter(x => essential.has(x.category ?? '')).reduce((s, x) => s + spendingOf(x), 0) });
  }
  return out;
}
export const mean = (l: number[]): number | null => (l.length ? Math.round(l.reduce((a, b) => a + b, 0) / l.length) : null);
export const median = (l: number[]): number | null => { if (!l.length) return null; const s = [...l].sort((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m]! : Math.round((s[m - 1]! + s[m]!) / 2); };
/** Months the money would last. null when nothing is spent, so nothing can be said. */
export const runway = (funds: number, monthly: number | null): number | null => (!monthly || monthly <= 0 ? null : Math.max(0, funds) / monthly);
export const sayMonths = (n: number): string => { const m = Math.floor(n), y = Math.floor(m / 12), r = m % 12, mm = (x: number): string => `${x} ${x === 1 ? 'month' : 'months'}`; return n < 1 ? `${Math.floor(n * MONTH)} days` : y ? `${y} ${y === 1 ? 'year' : 'years'}${r ? ` ${mm(r)}` : ''}` : mm(m); };

// ---------- savings goals ----------
export interface Projection { left: number; months: number | null; done: string | null; needed: number | null; short: number | null; onTrack: boolean | null }
/** perMonth = what goes in each month. needed = what would reach the target by its date. */
export function project(saved: number, target: number, perMonth: number, by: string | undefined, today: string): Projection {
  const left = Math.max(0, target - saved), months = left === 0 ? 0 : perMonth > 0 ? Math.ceil(left / perMonth) : null, until = by && by > today ? Math.max(1, Math.ceil(diffDays(today, by) / MONTH - 0.05)) : null;
  const needed = left === 0 ? 0 : until ? Math.ceil(left / until / 100) * 100 : null;
  return { left, months, done: months === null || months > 1200 ? null : addMonths(today, months), needed, short: needed === null ? null : Math.max(0, needed - perMonth), onTrack: left === 0 ? true : by ? (by <= today ? false : months !== null && months <= until!) : null };
}
/** What went in on average, over up to 6 months since the first time. */
export function pace(moves: { day: string; amount: number }[], today: string, months = 6): number {
  const first = moves.map(m => m.day).sort()[0]; if (!first) return 0; const from = first > addMonths(today, -months) ? first : addMonths(today, -months), span = Math.max(1, diffDays(from, today) / MONTH);
  return Math.max(0, Math.round(moves.filter(m => m.day >= from).reduce((s, m) => s + m.amount, 0) / span));
}

// ---------- what if ----------
/** Money in paise, shares in percent, months counted from now. */
export interface WhatIf { income: number; spending: number; start: number; months: number; incomeChange?: number; spendingChange?: number; save?: number; buy?: number; buyIn?: number; down?: number; loanMonths?: number; rate?: number; target?: number }
export interface Path { balance: number[]; income: number; spending: number; kept: number; emi: number; interest: number; lowest: number; reach: number | null }
/** Equal monthly payments; rate = percent a year. */
export function emi(amount: number, rate: number, months: number): number { if (amount <= 0 || months <= 0) return 0; const r = rate / 1200; return Math.round(r === 0 ? amount / months : (amount * r) / (1 - (1 + r) ** -months)); }
/** Month by month. Something bought is paid for in its month, or its first part then and the rest as a loan from the month after. */
export function whatIf(w: WhatIf): Path {
  const income = Math.round(w.income * (1 + (w.incomeChange ?? 0) / 100)), spending = Math.max(0, Math.round(w.spending * (1 + (w.spendingChange ?? 0) / 100)) - (w.save ?? 0)), buy = w.buy ?? 0, loan = w.loanMonths ? Math.max(0, buy - (w.down ?? 0)) : 0, monthly = emi(loan, w.rate ?? 0, w.loanMonths ?? 0), at = w.buyIn ?? 0;
  const balance = [w.start - (at === 0 ? buy - loan : 0)]; let reach: number | null = w.target !== undefined && balance[0]! >= w.target ? 0 : null;
  for (let m = 1; m <= w.months; m++) {
    const b = balance[m - 1]! + income - spending - (at === m && m > 0 ? buy - loan : 0) - (loan && m > at && m <= at + w.loanMonths! ? monthly : 0); balance.push(b); if (reach === null && w.target !== undefined && b >= w.target) reach = m;
  }
  return { balance, income, spending, kept: income - spending, emi: monthly, interest: monthly * (w.loanMonths ?? 0) - loan > 0 ? monthly * (w.loanMonths ?? 0) - loan : 0, lowest: Math.min(...balance), reach };
}

// ---------- commitments ----------
export interface Commitment { id: string; name: string; kind: string; next: string | null; amount: number; yearly: number; variable: boolean }
const A_YEAR: Record<string, number> = { daily: 365, weekly: 365 / 7, monthly: 12, quarterly: 4, yearly: 1 };
export const yearly = (b: Pick<BillData, 'amount' | 'rule'>): number => Math.round(b.amount * (A_YEAR[b.rule.freq] ?? 12));
export function commitments(bills: R<BillData>[], today: string): Commitment[] {
  return bills.filter(b => !b.data.archived && !(b.data.end && b.data.end < today)).map(b => ({ id: b.id, name: b.data.name, kind: b.data.kind ?? (b.data.subscription ? 'subscription' : 'bill'), next: dueDays(b.data, today, addDays(today, 400))[0] ?? null, amount: b.data.amount, yearly: yearly(b.data), variable: Boolean(b.data.variable) })).sort((a, b) => b.yearly - a.yearly);
}
export const planned = (p: R<PurchaseData>[]): R<PurchaseData>[] => p.filter(x => (x.data.status ?? 'planned') === 'planned').sort((a, b) => (a.data.date ?? '9').localeCompare(b.data.date ?? '9'));
export const inMonth = (m: string): [string, string] => [`${m}-01`, monthEnd(m)];
