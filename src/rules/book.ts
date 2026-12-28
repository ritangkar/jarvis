// The money book: turns records into what the screens show (14-Rules, sections 2 to 4). Together with money.ts the only place that calculates money.
import type { AccountData, AllocationData, AssetData, BillData, BudgetData, CategoryData, DebtData, IncomePlanData, SavingsGoalData, TxnData, ValuationData } from '../data/schema.gen';
import { addDays, addMonths, monthDay, monthEnd, monthOf } from './dates';
import { balances, loanRemaining, safeToSpend, spendingOf, incomeOf, unbilledEmi, type Account, type Due, type Safe, type Txn } from './money';

export interface R<T> { id: string; day: string | null; createdAt: number; data: T }
export interface Book {
  accounts: R<AccountData>[]; txns: R<TxnData>[]; bills: R<BillData>[]; plans: R<IncomePlanData>[]; goals: R<SavingsGoalData>[]; allocations: R<AllocationData>[]; debts: R<DebtData>[]; assets: R<AssetData>[]; valuations: R<ValuationData>[];
}
export type Entry = Txn & { id: string; at: number; category?: string; note?: string; shared?: boolean; billId?: string; billDue?: string; assetId?: string; goalId?: string };
export const entries = (b: Pick<Book, 'txns'>): Entry[] => b.txns.map(t => ({ ...t.data, id: t.id, at: t.createdAt, date: t.day! }));
/** An entry from before an account's opening day is already inside its opening balance, so it does not move that account. */
export function ledger(b: Pick<Book, 'accounts' | 'txns'>): Entry[] {
  const open = new Map(b.accounts.map(a => [a.id, a.data.openingDate])), keep = (id: string | null | undefined, d: string): string | undefined => (id && (open.get(id) ?? '') <= d ? id : undefined);
  return entries(b).map(t => ({ ...t, from: keep(t.from, t.date), to: keep(t.to, t.date) }));
}
export const accountsOf = (b: Pick<Book, 'accounts'>): Account[] => b.accounts.map(a => ({ id: a.id, type: a.data.type, everyday: a.data.everyday && !a.data.archived, opening: a.data.opening }));

// ---------- dates that come back ----------
/** Every due day from `from` to `to`, by the bill's own rule. */
export function dueDays(r: Pick<BillData, 'rule' | 'start' | 'end'>, from: string, to: string): string[] {
  const out: string[] = [], last = r.end !== undefined && r.end < to ? r.end : to, add = (d: string): void => { if (d >= r.start && d >= from && d <= last) out.push(d); };
  if (r.rule.freq === 'weekly' || r.rule.freq === 'daily') { const step = r.rule.freq === 'daily' ? 1 : 7; for (let d = r.start; d <= last; d = addDays(d, step)) add(d); return out; }
  const every = { monthly: 1, quarterly: 3, yearly: 12 }[r.rule.freq], day = r.rule.dayOfMonth ?? +r.start.slice(8);
  for (let y = +r.start.slice(0, 4), m = +r.start.slice(5, 7), i = 0; i < 1200; i++, m += every) { const d = monthDay(y, m, day); if (d > last) break; add(d); }
  return out;
}
/** The next income day and the start of the present period. An income that came closes its month and all months before it. */
export function incomePeriod(p: IncomePlanData, today: string): { next: string | null; month: string; from: string } {
  const paid = Object.keys(p.satisfied ?? {}).sort(), last = paid[paid.length - 1]; let next: string;
  if (last) next = monthDay(+last.slice(0, 4), +last.slice(5, 7) + 1, p.dayOfMonth);
  else { next = monthDay(+p.start.slice(0, 4), +p.start.slice(5, 7), p.dayOfMonth); if (next < p.start) next = addMonths(next, 1, p.dayOfMonth); }
  const month = monthOf(next), from = last ? p.satisfied![last]!.date : addMonths(next, -1, p.dayOfMonth) > p.start ? addMonths(next, -1, p.dayOfMonth) : p.start;
  if (p.end !== undefined && next > p.end) return { next: null, month, from };
  void today; return { next: p.nextOverride ?? next, month, from };
}
export function nextIncome(plans: R<IncomePlanData>[], today: string): { plan: R<IncomePlanData>; next: string; month: string; from: string } | null {
  const all = plans.flatMap(plan => { const p = incomePeriod(plan.data, today); return p.next ? [{ plan, next: p.next, month: p.month, from: p.from }] : []; }); return all.sort((a, b) => a.next.localeCompare(b.next))[0] ?? null;
}
/** Which expected month an income on this day belongs to, and whether it is near enough not to ask (10 days). */
export function matchIncome(p: IncomePlanData, date: string): { month: string; expected: string; near: boolean } | null {
  const first = incomePeriod(p, date); if (!first.next) return null;
  const days = (a: string, b: string): number => Math.abs((Date.parse(a) - Date.parse(b)) / 864e5); let best = { month: first.month, expected: first.next };
  for (let i = 1; i < 60; i++) { const d = addMonths(`${first.month}-01`, i), e = monthDay(+d.slice(0, 4), +d.slice(5, 7), p.dayOfMonth); if (days(e, date) >= days(best.expected, date)) break; best = { month: monthOf(e), expected: e }; }
  return { ...best, near: days(best.expected, date) <= 10 };
}

// ---------- bills, loans, EMIs ----------
export interface DueItem extends Due { kind: 'bill' | 'loan'; id: string; name: string; due: string; amount: number; account: string | null; variable?: boolean }
const key = (id: string | undefined, due: string | undefined): string => `${id}|${due}`;
const paidSet = (e: Entry[]): Set<string> => new Set(e.filter(t => t.billDue).map(t => key(t.billId ?? t.debtId, t.billDue)));
export function unpaidBills(b: Pick<Book, 'bills' | 'txns'>, to: string, paid = paidSet(entries(b))): DueItem[] {
  return b.bills.filter(x => !x.data.archived).flatMap(x => dueDays(x.data, x.data.start, to).filter(d => !paid.has(key(x.id, d))).map(due => ({ kind: 'bill' as const, id: x.id, name: x.data.name, due, amount: x.data.amount, account: x.data.account ?? null, variable: x.data.variable }))).sort((a, c) => a.due.localeCompare(c.due) || a.name.localeCompare(c.name));
}
export const loanLeft = (d: R<DebtData>, e: Entry[]): number => loanRemaining({ id: d.id, opening: d.data.opening }, e);
export const emiLeft = (d: R<DebtData>, e: Entry[]): number => unbilledEmi({ id: d.id, principal: d.data.opening }, e);
export function unpaidLoans(b: Pick<Book, 'debts' | 'txns'>, to: string): DueItem[] {
  const e = entries(b), paid = paidSet(e);
  return b.debts.filter(d => d.data.kind === 'loan' && d.data.status !== 'closed' && d.data.monthly && d.data.dueDay).flatMap(d => {
    let left = loanLeft(d, e); const from = d.data.start ?? d.data.openingDate;
    return dueDays({ rule: { freq: 'monthly', dayOfMonth: d.data.dueDay }, start: from }, from, to).filter(x => !paid.has(key(d.id, x))).flatMap(due => { if (left <= 0) return []; const amount = Math.min(d.data.monthly!, left); left -= amount; return [{ kind: 'loan' as const, id: d.id, name: d.data.name, due, amount, account: d.data.account ?? null }]; });
  });
}
/** Card EMI months whose bill should have come: one tap says it did. */
export function emisToBill(b: Pick<Book, 'debts' | 'txns' | 'accounts'>, today: string): { id: string; name: string; due: string; amount: number; card: string }[] {
  const e = entries(b), paid = paidSet(e);
  return b.debts.filter(d => d.data.kind === 'cardEmi' && d.data.status !== 'closed' && d.data.card).flatMap(d => {
    let left = emiLeft(d, e); const day = b.accounts.find(a => a.id === d.data.card)?.data.statementDay ?? d.data.dueDay ?? 1, start = d.data.start ?? d.data.openingDate;
    return dueDays({ rule: { freq: 'monthly', dayOfMonth: day }, start }, start, today).filter(x => !paid.has(key(d.id, x))).flatMap(due => { if (left <= 0) return []; const amount = Math.min(d.data.monthly ?? left, left); left -= amount; return [{ id: d.id, name: d.data.name, due, amount, card: d.data.card! }]; });
  });
}
/** Months left at the present payment, or null when no payment is known. */
export const paymentsLeft = (left: number, monthly: number | undefined): number | null => (monthly && monthly > 0 ? Math.ceil(left / monthly) : null);

// ---------- goals ----------
/** Money for a goal can also stand in a fund, a deposit or another asset the owner listed. */
export const isAsset = (id: string | null | undefined): boolean => Boolean(id?.startsWith('asset_'));
/** Promising an investment that was there already is not new saving. It is, when money moved into it in the same step. */
export const isNewMoney = (a: AllocationData): boolean => !isAsset(a.account) || Boolean(a.txnId);
/** What stands in one place for all goals together, and what of its value is still free. */
export const heldIn = (all: R<AllocationData>[], place: string): number => { const by = new Map<string, number>(); for (const a of all) if (a.data.account === place) by.set(a.data.goalId, (by.get(a.data.goalId) ?? 0) + (a.data.kind === 'setAside' ? 1 : -1) * a.data.amount); return [...by.values()].reduce((s, v) => s + Math.max(0, v), 0); };
export const freeIn = (value: number, all: R<AllocationData>[], place: string): number => Math.max(0, value - heldIn(all, place));
/** Money from one investment into another is two entries that belong together. */
export const twinId = (id: string): string | null => (/^txn_swap_.+_out$/.test(id) ? id.replace(/_out$/, '_in') : /^txn_swap_.+_in$/.test(id) ? id.replace(/_in$/, '_out') : null);
export interface GoalState { saved: number; left: number; share: number; reserved: Record<string, number>; inPeriod: number; plannedNow: number }
export function goalState(g: R<SavingsGoalData>, all: R<AllocationData>[], from: string): GoalState {
  const mine = all.filter(a => a.data.goalId === g.id), reserved: Record<string, number> = {}; let saved = 0, inPeriod = 0;
  for (const a of mine) {
    const { kind, amount, account } = a.data, sign = kind === 'setAside' ? 1 : -1; if (account) reserved[account] = (reserved[account] ?? 0) + sign * amount;
    if (kind !== 'moved') { saved += sign * amount; if (a.day! >= from && kind !== 'spent' && isNewMoney(a.data)) inPeriod += sign * amount; }
  }
  const before = saved - inPeriod, room = Math.max(0, g.data.target - before); inPeriod = Math.max(0, inPeriod);
  return { saved, left: Math.max(0, g.data.target - saved), share: g.data.target > 0 ? Math.max(0, Math.min(1, saved / g.data.target)) : 0, reserved, inPeriod, plannedNow: (g.data.status ?? 'active') === 'active' ? Math.min(g.data.planned ?? 0, room) : 0 };
}

// ---------- safe to spend, and what it is made of ----------
export interface SafeRow { key: string; group: 'accounts' | 'cards' | 'bills' | 'goals' | 'set aside' | 'loans'; name: string; amount: number; id: string; due?: string }
export interface SafeView { safe: Safe; rows: SafeRow[]; next: string | null; spent: Entry[]; period: string }
export function safeView(b: Book, today: string): SafeView {
  const inc = nextIncome(b.plans, today), e = ledger(b), accounts = accountsOf(b), next = inc?.next ?? null, period = inc?.from ?? today, until = next && next > today ? addDays(next, -1) : today;
  const dues = [...unpaidBills(b, until), ...unpaidLoans(b, until)], everyday = new Set(accounts.filter(a => a.everyday && a.type !== 'card').map(a => a.id));
  const goals = b.goals.map(g => { const s = goalState(g, b.allocations, period); return { g, planned: s.plannedNow, contributedThisPeriod: s.inPeriod, reservedEveryday: Object.entries(s.reserved).reduce((n, [id, v]) => n + (everyday.has(id) ? Math.max(0, v) : 0), 0) }; });
  const emis = b.debts.filter(d => d.data.kind === 'cardEmi'), emiPlans = emis.map(d => ({ id: d.id, card: d.data.card, principal: d.data.opening }));
  const safe = safeToSpend({ today, nextIncome: next, accounts, txns: e, dues, goals, emiPlans }), bal = balances(accounts, e, today), rows: SafeRow[] = [];
  const nameOf = (id: string): string => b.accounts.find(a => a.id === id)?.data.name ?? 'Account';
  for (const a of accounts) if (everyday.has(a.id)) rows.push({ key: `acc:${a.id}`, group: 'accounts', id: a.id, name: nameOf(a.id), amount: bal[a.id]! });
  for (const a of accounts) if (a.type === 'card') { const unbilled = emiPlans.filter(p => p.card === a.id).reduce((s, p) => s + unbilledEmi(p, e), 0), due = Math.max(0, -bal[a.id]! - unbilled); if (due) rows.push({ key: `card:${a.id}`, group: 'cards', id: a.id, name: nameOf(a.id), amount: -due }); }
  for (const d of dues) if (next && d.due < next && (d.account === null || everyday.has(d.account))) rows.push({ key: `${d.kind}:${d.id}:${d.due}`, group: d.kind === 'bill' ? 'bills' : 'loans', id: d.id, name: d.name, amount: -d.amount, due: d.due });
  for (const g of goals) { const plan = Math.max(0, g.planned - g.contributedThisPeriod); if (plan) rows.push({ key: `goal:${g.g.id}`, group: 'goals', id: g.g.id, name: g.g.data.name, amount: -plan }); if (g.reservedEveryday) rows.push({ key: `aside:${g.g.id}`, group: 'set aside', id: g.g.id, name: g.g.data.name, amount: -g.reservedEveryday }); }
  const type = new Map(accounts.map(a => [a.id, a.type])), spent = e.filter(t => { const acc = t.kind === 'refund' ? t.to : t.from; return t.date === today && !t.settles && !t.emiPlan && (t.kind === 'expense' || t.kind === 'refund') && acc != null && (everyday.has(acc) || type.get(acc) === 'card'); });
  return { safe, rows, next, spent, period };
}
/** The parts as they stood at the start of the day: today's ordinary spending is put back, and a bill paid today is set against its payment. */
export function dayParts(v: SafeView, b: Book, today: string): Record<string, number> {
  const p: Record<string, number> = Object.fromEntries(v.rows.map(r => [r.key, r.amount])), back = (id: string | null | undefined, n: number): void => { for (const k of [`acc:${id}`, `card:${id}`]) if (k in p || (n < 0 && k.startsWith('card') && b.accounts.find(a => a.id === id)?.data.type === 'card')) p[k] = (p[k] ?? 0) + n; };
  for (const t of v.spent) back(t.kind === 'refund' ? t.to : t.from, t.kind === 'refund' ? -t.amount : t.amount);
  for (const r of v.rows) if (r.group === 'set aside') { p[`goal:${r.id}`] = (p[`goal:${r.id}`] ?? 0) + r.amount; delete p[r.key]; } // planned or set aside: the same money
  for (const t of ledger(b)) {
    if (t.date !== today) continue;
    if (t.billDue && (t.settles || t.kind === 'loanPayment')) { back(t.from, t.amount); p[`${t.kind === 'loanPayment' ? 'loan' : 'bill'}:${t.billId ?? t.debtId}:${t.billDue}`] = -t.amount; }
    else if (t.goalId && (t.settles || t.kind === 'transfer')) { back(t.from, t.amount); p[`goal:${t.goalId}`] = (p[`goal:${t.goalId}`] ?? 0) - t.amount; }
    else if (t.kind === 'transfer') { back(t.from, t.amount); back(t.to, -t.amount); }
  }
  p.days = v.safe.state === 'ok' || v.safe.state === 'over' || v.safe.state === 'short' ? v.safe.parts.days : 0;
  return Object.fromEntries(Object.entries(p).filter(([, n]) => n !== 0));
}
export interface Change { key: string; from: number; to: number }
/** What moved today's allowance since the first look of the day. */
export const partChanges = (before: Record<string, number>, now: Record<string, number>): Change[] => [...new Set([...Object.keys(before), ...Object.keys(now)])].map(k => ({ key: k, from: before[k] ?? 0, to: now[k] ?? 0 })).filter(c => c.from !== c.to).sort((a, c) => Math.abs(c.to - c.from) - Math.abs(a.to - a.from));

// ---------- categories and budgets ----------
export interface Cat { id: string; data: CategoryData }
export const under = (cats: Cat[], id: string): Set<string> => new Set([id, ...cats.filter(c => c.data.parent === id).map(c => c.id)]);
export const spentIn = (e: Entry[], ids: ReadonlySet<string> | null, from: string, to: string, shared = false): number => e.reduce((s, t) => (t.date >= from && t.date <= to && (!ids || ids.has(t.category ?? '')) && (!shared || t.shared) ? s + spendingOf(t) : s), 0);
/** This month's own limit, else the latest lasting one from before. */
export function limitFor(budgets: R<BudgetData>[], category: string, month: string): R<BudgetData> | null {
  const mine = budgets.filter(b => b.data.category === category), newest = (l: R<BudgetData>[]): R<BudgetData> | null => l.sort((a, b) => b.data.month.localeCompare(a.data.month) || b.createdAt - a.createdAt)[0] ?? null;
  return newest(mine.filter(b => b.data.onlyMonth && b.data.month === month)) ?? newest(mine.filter(b => !b.data.onlyMonth && b.data.month <= month));
}
export interface BudgetRow { category: string; limit: number; spent: number; left: number; over: number; only: boolean }
export function budgetRows(budgets: R<BudgetData>[], cats: Cat[], e: Entry[], month: string): BudgetRow[] {
  return [...new Set(budgets.map(b => b.data.category))].flatMap(category => { const l = limitFor(budgets, category, month); if (!l || l.data.limit === 0) return []; const spent = spentIn(e, under(cats, category), `${month}-01`, monthEnd(month)); return [{ category, limit: l.data.limit, spent, left: Math.max(0, l.data.limit - spent), over: Math.max(0, spent - l.data.limit), only: Boolean(l.data.onlyMonth) }]; });
}
export interface MonthSums { income: number; spending: number; bills: number; kept: number; shared: number }
export function sumsBetween(e: Entry[], from: string, to: string): MonthSums {
  const m = e.filter(t => t.date >= from && t.date <= to), income = m.reduce((s, t) => s + incomeOf(t), 0), spending = m.reduce((s, t) => s + spendingOf(t), 0);
  return { income, spending, bills: m.reduce((s, t) => s + (t.billId ? spendingOf(t) : 0), 0), kept: income - spending, shared: m.reduce((s, t) => s + (t.shared ? spendingOf(t) : 0), 0) };
}

// ---------- investments and net worth ----------
export interface AssetState { value: number; valuedOn: string | null; notValued: number }
/** The last value typed on or before the day, plus money put in since then. No price is ever fetched. */
export function assetState(id: string, b: Pick<Book, 'valuations' | 'txns'>, on: string): AssetState {
  const v = b.valuations.filter(x => x.data.assetId === id && x.day! <= on).sort((a, c) => c.day!.localeCompare(a.day!) || c.createdAt - a.createdAt)[0];
  const since = entries(b).filter(t => t.assetId === id && t.date <= on && (!v || t.date > v.day! || (t.date === v.day && t.at > v.createdAt))).reduce((s, t) => s + (t.kind === 'invest' ? t.amount : t.kind === 'divest' ? -t.amount : 0), 0);
  return { value: Math.max(0, (v?.data.value ?? 0) + since), valuedOn: v?.day ?? null, notValued: since };
}
export interface Worth { total: number; assets: number; debts: number; accounts: number; invested: number; loans: number }
export function worthOn(b: Book, on: string): Worth {
  const e = ledger(b).filter(t => t.date <= on), open = b.accounts.filter(a => a.data.openingDate <= on), bal = Object.values(balances(accountsOf({ accounts: open }), e, on)), plus = bal.filter(v => v > 0).reduce((s, v) => s + v, 0), minus = -bal.filter(v => v < 0).reduce((s, v) => s + v, 0);
  const invested = b.assets.reduce((s, a) => s + assetState(a.id, b, on).value, 0), loans = b.debts.filter(d => d.data.kind !== 'cardEmi' && d.data.openingDate <= on).reduce((s, d) => s + loanLeft(d, e), 0);
  return { total: plus + invested - minus - loans, assets: plus + invested, debts: minus + loans, accounts: plus - minus, invested, loans };
}
/** Month ends from the first account to today. */
export function worthOverTime(b: Book, today: string, months = 12): { day: string; total: number }[] {
  const first = b.accounts.map(a => a.data.openingDate).concat(b.assets.length ? b.valuations.map(v => v.day!) : []).sort()[0]; if (!first) return [];
  const out: { day: string; total: number }[] = []; for (let i = months - 1; i >= 1; i--) { const d = monthEnd(monthOf(addMonths(`${monthOf(today)}-01`, -i))); if (d >= first) out.push({ day: d, total: worthOn(b, d).total }); }
  return [...out, { day: today, total: worthOn(b, today).total }];
}
