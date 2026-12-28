// Money rules. Whole paise. The documented rule set of 14-Rules, sections 2 and 3 (FR-MON-06, FR-MON-15).
// No other part of the app may calculate money.
import { diffDays, monthDay } from './dates';

export interface Account { id: string; type: string; everyday?: boolean; opening: number }
export interface Txn {
  kind: string; date: string; amount: number; from?: string | null; to?: string | null; debtId?: string;
  principal?: number; interest?: number; emiPlan?: string; settles?: boolean;
}
export interface Due { kind: 'bill' | 'loan'; amount: number; due: string; account?: string | null; id?: string; name?: string }
export interface GoalMoney { planned: number; contributedThisPeriod: number; reservedEveryday: number; id?: string; name?: string }
export interface EmiPlan { id: string; card?: string; principal: number }
export interface Loan { id: string; opening: number }
export interface SafeInput {
  today: string; nextIncome: string | null; accounts: Account[]; txns: Txn[]; dues?: Due[]; goals?: GoalMoney[]; emiPlans?: EmiPlan[];
}
export interface SafeParts {
  spendable: number; cardDues: number; bills: number; plannedLeft: number; reserved: number; loans: number; days: number; spentToday: number;
}
export type Safe =
  | { state: 'missing'; what: 'account' | 'incomeDate' }
  | { state: 'incomeDue'; expected: string }
  | { state: 'short'; short: number; before: string; parts: SafeParts }
  | { state: 'over'; over: number; allowance: number; parts: SafeParts }
  | { state: 'ok'; safe: number; allowance: number; parts: SafeParts };

/** Balances are never stored: opening balance plus movements. adjustment.amount is signed; all others are positive. */
export function balances(accounts: Account[], txns: Txn[], upTo = '9999-12-31'): Record<string, number> {
  const b: Record<string, number> = Object.fromEntries(accounts.map(a => [a.id, a.opening]));
  const add = (id: string | null | undefined, v: number): void => { if (id != null && id in b) b[id]! += v; };
  for (const t of txns) {
    if (t.date > upTo) continue;
    if (t.kind === 'adjustment') { add(t.to, t.amount); continue; }
    if (t.kind === 'emiBill') { add(t.from, -(t.interest || 0)); continue; } // principal was posted at purchase
    add(t.from, -t.amount); add(t.to, t.amount);
  }
  return b;
}
/** What counts as spending for budgets and reports (positive = spent). */
export const spendingOf = (t: Txn): number =>
  t.kind === 'expense' ? t.amount : t.kind === 'refund' ? -t.amount
  : t.kind === 'loanPayment' || t.kind === 'emiBill' ? (t.interest || 0) : 0;
export const incomeOf = (t: Txn): number => (t.kind === 'income' ? t.amount : 0);

const paidPrincipal = (kind: string, id: string, txns: Txn[]): number =>
  txns.reduce((s, t) => (t.kind === kind && t.debtId === id ? s + (t.principal ?? 0) : s), 0);
/** Unbilled card-EMI principal = plan principal minus principal already billed. */
export const unbilledEmi = (plan: EmiPlan, txns: Txn[]): number => Math.max(0, plan.principal - paidPrincipal('emiBill', plan.id, txns));
export const loanRemaining = (loan: Loan, txns: Txn[]): number => Math.max(0, loan.opening - paidPrincipal('loanPayment', loan.id, txns));

export function netWorth(i: { accounts: Account[]; txns: Txn[]; loans?: Loan[]; valuations?: number[] }): number {
  const b = balances(i.accounts, i.txns);
  return Object.values(b).reduce((s, v) => s + v, 0) + (i.valuations ?? []).reduce((s, v) => s + v, 0)
    - (i.loans ?? []).reduce((s, l) => s + loanRemaining(l, i.txns), 0);
}

/** Safe to spend today (D-028, D-034, D-094, D-095, D-099). dues: still unpaid, including overdue ones. */
export function safeToSpend({ today, nextIncome, accounts, txns, dues = [], goals = [], emiPlans = [] }: SafeInput): Safe {
  const everyday = accounts.filter(a => a.everyday && a.type !== 'card');
  if (!everyday.length) return { state: 'missing', what: 'account' };
  if (!nextIncome) return { state: 'missing', what: 'incomeDate' };
  if (nextIncome <= today) return { state: 'incomeDue', expected: nextIncome };
  const ev = new Set(everyday.map(a => a.id)), type = Object.fromEntries(accounts.map(a => [a.id, a.type]));
  const bal = balances(accounts, txns, today);
  const spendable = everyday.reduce((s, a) => s + bal[a.id]!, 0);

  let cardDues = 0;
  for (const a of accounts) if (a.type === 'card') {
    const unbilled = emiPlans.filter(p => p.card === a.id).reduce((s, p) => s + unbilledEmi(p, txns), 0);
    cardDues += Math.max(0, -bal[a.id]! - unbilled);
  }
  // Cards and savings accounts are not everyday, so their bills are not in the balance either (IN-01, IN-02).
  const counts = (d: Due): boolean => d.due < nextIncome && (d.account == null || ev.has(d.account));
  const sum = (k: Due['kind']): number => dues.filter(d => d.kind === k && counts(d)).reduce((s, d) => s + d.amount, 0);
  const bills = sum('bill'), loans = sum('loan');
  const plannedLeft = goals.reduce((s, g) => s + Math.max(0, g.planned - g.contributedThisPeriod), 0);
  const reserved = goals.reduce((s, g) => s + g.reservedEveryday, 0); // D-099: money set aside stays protected
  const commitments = cardDues + bills + plannedLeft + reserved + loans;

  // Today's ordinary spending = only what lowered (spendable - commitments) today.
  let spentToday = 0;
  for (const t of txns) {
    if (t.date !== today || t.settles) continue; // settles = paid a bill or loan already in commitments
    const acc = t.kind === 'refund' ? t.to : t.from;
    if (acc == null || !(ev.has(acc) || type[acc] === 'card')) continue; // paid from savings: not everyday money
    if (t.kind === 'expense') spentToday += t.emiPlan ? 0 : t.amount; // EMI principal is unbilled
    else if (t.kind === 'refund') spentToday -= t.amount;
  }
  const left = spendable - commitments, days = diffDays(today, nextIncome);
  const parts: SafeParts = { spendable, cardDues, bills, plannedLeft, reserved, loans, days, spentToday };
  if (left < 0) return { state: 'short', short: -left, before: nextIncome, parts };
  const allowance = Math.floor((left + spentToday) / days / 100) * 100; // start-of-day position, whole rupees, rounded down
  const safe = allowance - spentToday;
  return safe < 0 ? { state: 'over', over: -safe, allowance, parts } : { state: 'ok', safe, allowance, parts };
}

/** Next expected income after the occurrence that the logged income satisfied. */
export const nextIncomeAfter = (expected: string, dayOfMonth: number): string =>
  monthDay(+expected.slice(0, 4), +expected.slice(5, 7) + 1, dayOfMonth);
