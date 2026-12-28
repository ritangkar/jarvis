// Saves money entries. Sums are never made here: they come from rules/book.ts and rules/money.ts.
import type { AccountData, RecType, TxnData } from '../../data/schema.gen';
import type { CheckEntry } from '../../data/shapes';
import type { Done, Op } from '../../data/store';
import { newId } from '../../data/store';
import type { IconName } from '../../design/icon';
import { store, today } from '../../app/boot';
import { unpaidBills, unpaidLoans, accountsOf, assetState, entries, goalState, isAsset, ledger, twinId, nextIncome, safeView, type Book, type Cat, type DueItem, type Entry, type SafeView } from '../../rules/book';
import { balances } from '../../rules/money';
import { FEES, FIRST_CATEGORIES, OTHER } from '../../rules/keywords';
import { addDays } from '../../rules/dates';

export const MONEY_TYPES: RecType[] = ['account', 'txn', 'category', 'budget', 'bill', 'incomePlan', 'savingsGoal', 'allocation', 'debt', 'asset', 'valuation', 'balanceCheck'];
export const book = (): Book => ({ accounts: store.all('account'), txns: store.all('txn'), bills: store.all('bill'), plans: store.all('incomePlan'), goals: store.all('savingsGoal'), allocations: store.all('allocation'), debts: store.all('debt'), assets: store.all('asset'), valuations: store.all('valuation') });
export const view = (day = today.value): SafeView => safeView(book(), day);
/** The one list of what has to be paid, for Today, the bell, the calendar, Money and every count: bills and loan payments nobody has recorded as paid. */
export const duesUntil = (to: string): DueItem[] => { const b = book(); return [...unpaidBills(b, to), ...unpaidLoans(b, to)].sort((x, y) => x.due.localeCompare(y.due) || x.name.localeCompare(y.name)); };
/** Grouped by the day they are due, with what they come to. */
export const byDay = (l: DueItem[]): { due: string; list: DueItem[]; total: number }[] => [...new Set(l.map(d => d.due))].map(due => { const list = l.filter(d => d.due === due); return { due, list, total: list.reduce((n, d) => n + d.amount, 0) }; });
export const history = (): Entry[] => entries({ txns: store.all('txn') });
export const accounts = (archived = false) => store.all('account').filter(a => Boolean(a.data.archived) === archived).sort((a, b) => (a.data.order ?? 0) - (b.data.order ?? 0) || a.createdAt - b.createdAt);
export const accountName = (id: string | null | undefined): string => store.find('account', id)?.data.name ?? 'No account';
/** Funds, deposits and other things of value that count in net worth. Money lent to a person is not among them. */
export const assets = () => store.all('asset').filter(a => !a.data.archived && a.data.kind !== 'lent').sort((a, b) => a.data.name.localeCompare(b.data.name));
export const assetValue = (id: string): number => assetState(id, { valuations: store.all('valuation'), txns: store.all('txn') }, today.value).value;
export const KIND_NAMES: Record<string, string> = { fund: 'Mutual fund', fd: 'Fixed deposit', rd: 'Recurring deposit', deposit: 'Other deposit', shares: 'Shares', retirement: 'Retirement', gold: 'Gold', property: 'Property', other: 'Other' };
export const placeName = (id: string | null | undefined): string => (isAsset(id) ? store.find('asset', id)?.data.name ?? 'Removed investment' : accountName(id));
export const balanceNow = (): Record<string, number> => { const b = book(); return balances(accountsOf(b), ledger(b), today.value); };
export const defaultAccount = (): string => { const a = accounts(); return (a.find(x => x.data.isDefault) ?? a.find(x => x.data.everyday) ?? a[0])?.id ?? ''; };
export const isEveryday = (id: string | null | undefined): boolean => { const a = store.find('account', id)?.data; return Boolean(a?.everyday && a.type !== 'card' && !a.archived); };
export const TYPE_NAMES: Record<string, string> = { bank: 'Bank', cash: 'Cash', wallet: 'Wallet', card: 'Credit card', savings: 'Savings' };
export const TYPE_ICONS: Record<string, IconName> = { bank: 'landmark', cash: 'banknote', wallet: 'wallet', card: 'credit-card', savings: 'piggy-bank' };

// ---------- categories: the starting set, with the user's changes on top ----------
export function categories(archived = false): Cat[] {
  const own = store.withBin('category'), ids = new Set(own.map(c => c.id)); return [...FIRST_CATEGORIES.filter(c => !ids.has(c.id)), ...own.filter(c => c.deletedAt === null).map(c => ({ id: c.id, data: c.data }))].filter(c => archived || !c.data.archived).sort((a, b) => (a.data.order ?? 999) - (b.data.order ?? 999) || a.data.name.localeCompare(b.data.name));
}
export const category = (id: string | null | undefined): Cat | undefined => categories(true).find(c => c.id === id);
export const categoryName = (id: string | null | undefined): string => category(id)?.data.name ?? (id ? 'Removed category' : 'No category');
export const topCategories = (): Cat[] => categories().filter(c => !c.data.parent || !category(c.data.parent));
export const subCategories = (id: string): Cat[] => categories().filter(c => c.data.parent === id);
export const categoryOptions = (): [string, string][] => topCategories().flatMap(c => [[c.id, c.data.name] as [string, string], ...subCategories(c.id).map(s => [s.id, `${c.data.name}: ${s.data.name}`] as [string, string])]);
export const putCategory = (id: string, change: (d: Cat['data']) => Cat['data']): Op => ({ put: { type: 'category', id, data: change(category(id)?.data ?? { name: 'New' }) } });
/** Everything that points at these categories moves to another one; then they go to the bin. */
export function dropCategoryOps(id: string, to: string): Op[] {
  const gone = [id, ...categories(true).filter(c => c.data.parent === id).map(c => c.id)], hit = new Set(gone);
  return [...store.all('txn').filter(t => hit.has(t.data.category ?? '')).map((t): Op => ({ edit: t.id, change: ((d: TxnData) => ({ ...d, category: to })) as never })), ...store.all('bill').filter(b => hit.has(b.data.category ?? '')).map((b): Op => ({ edit: b.id, change: ((d: object) => ({ ...d, category: to })) as never })), ...store.all('budget').filter(b => hit.has(b.data.category)).map((b): Op => ({ bin: b.id })),
    ...gone.flatMap((g): Op[] => (store.find('category', g) ? [{ bin: g }] : [putCategory(g, d => d), { bin: g }]))];
}

// ---------- entries ----------
const tidy = <T extends object>(o: T): T => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined && v !== '' && v !== null && v !== false)) as T;
export const txnOp = (d: TxnData, day: string, id?: string): Op => ({ put: { type: 'txn', id, day, data: tidy(d) } });
/** The same bill and day always give the same ID, so "Mark paid" on two devices is one expense, not two. */
export const paidId = (kind: 'bill' | 'loan' | 'emi', id: string, due: string): string => `txn_${kind}_${id}_${due}`;
/** Was this already taken off as a commitment? Then paying it is not today's spending. A card is charged, so it counts today (IN-02). */
export const wasCommitted = (d: DueItem, from: string): boolean => { const n = nextIncome(book().plans, today.value)?.next; return Boolean(n && d.due < n && isEveryday(from) && (d.account === null || isEveryday(d.account))); };
export function payOps(d: DueItem, o: { amount: number; from: string; day: string; interest?: number }): Op[] {
  if (d.kind === 'loan') { const interest = o.interest ?? 0; return [txnOp({ kind: 'loanPayment', amount: o.amount, principal: o.amount - interest, interest, from: o.from, debtId: d.id, billDue: d.due, note: d.name, category: interest ? FEES : undefined, settles: true }, o.day, paidId('loan', d.id, d.due))]; }
  const b = store.find('bill', d.id)?.data; return [txnOp({ kind: 'expense', amount: o.amount, from: o.from, category: b?.category ?? OTHER, note: d.name, billId: d.id, billDue: d.due, settles: wasCommitted(d, o.from) || undefined }, o.day, paidId('bill', d.id, d.due))];
}
export const emiOp = (e: { id: string; due: string; card: string; name: string }, principal: number, interest: number, day: string): Op => txnOp({ kind: 'emiBill', amount: principal + interest, principal, interest, from: e.card, debtId: e.id, billDue: e.due, note: e.name, category: interest ? FEES : undefined }, day, paidId('emi', e.id, e.due));

/** Taking an entry away also takes back what hangs on it: goal money and the income month. */
export function removeOps(id: string): Op[] {
  const ops: Op[] = [{ bin: id }], twin = twinId(id); if (twin && store.find('txn', twin)?.deletedAt === null) ops.push({ bin: twin }); for (const a of store.all('allocation')) if (a.data.txnId === id) ops.push({ bin: a.id });
  for (const p of store.all('incomePlan')) { const m = Object.entries(p.data.satisfied ?? {}).find(([, s]) => s.txnId === id)?.[0]; if (m) ops.push({ edit: p.id, change: ((d: { satisfied?: object }) => ({ ...d, satisfied: Object.fromEntries(Object.entries(d.satisfied ?? {}).filter(([k]) => k !== m)) })) as never }); }
  return ops;
}
export function incomeOps(o: { amount: number; to: string; note: string; day: string; plan?: { id: string; month: string } }): Op[] {
  const id = o.plan ? `txn_income_${o.plan.id}_${o.plan.month}` : newId('txn'), ops: Op[] = [txnOp({ kind: 'income', amount: o.amount, to: o.to, note: o.note }, o.day, id)];
  if (o.plan) ops.push({ edit: o.plan.id, change: ((d: { satisfied?: object; nextOverride?: string }) => { const { nextOverride: _n, ...rest } = d; return { ...rest, satisfied: { ...d.satisfied, [o.plan!.month]: { date: o.day, txnId: id } } }; }) as never });
  return ops;
}

// ---------- goals ----------
export const goalNow = (id: string) => goalState(store.find('savingsGoal', id)!, store.all('allocation'), view().period);
const alloc = (goalId: string, kind: string, amount: number, day: string, account?: string, txnId?: string): Op => ({ put: { type: 'allocation', day, data: tidy({ goalId, kind, amount, account, txnId }) as never } });
export const asideOps = (goal: string, amount: number, account: string, day: string): Op[] => [alloc(goal, 'setAside', amount, day, account)];
export const releaseOps = (goal: string, amount: number, account: string, day: string): Op[] => [alloc(goal, 'release', amount, day, account)];
/** Money that was not set aside before is set aside in the same step, so the goal counts it once. */
export function moveOps(goal: string, amount: number, from: string, to: string, day: string): Op[] {
  const held = Math.max(0, goalNow(goal).reserved[from] ?? 0), id = newId('txn'), more = Math.max(0, amount - held); return [...(more ? asideOps(goal, more, from, day) : []), txnOp({ kind: 'transfer', amount, from, to, goalId: goal, note: store.find('savingsGoal', goal)?.data.name }, day, id), alloc(goal, 'moved', amount, day, from, id)];
}
/** Into or out of an investment. The goal's money follows it, so what is saved stays the same and is counted once. */
export function moveAssetOps(goal: string, amount: number, from: string, to: string, day: string): Op[] {
  const held = Math.max(0, goalNow(goal).reserved[from] ?? 0), id = newId('txn'), more = Math.max(0, amount - held), note = store.find('savingsGoal', goal)?.data.name, into = isAsset(to);
  return [...(more ? asideOps(goal, more, from, day) : []), txnOp({ kind: into ? 'invest' : 'divest', amount, ...(into ? { from, assetId: to } : { to, assetId: from }), goalId: goal, note }, day, id), alloc(goal, 'release', amount, day, from, id), alloc(goal, 'setAside', amount, day, to, id)];
}
/** Paid from an investment: it is taken out into an account and spent there. */
export function spendAssetOps(goal: string, amount: number, asset: string, account: string, cat: string, note: string, day: string): Op[] {
  const id = newId('txn'); return [txnOp({ kind: 'divest', amount, to: account, assetId: asset, goalId: goal, note }, day), txnOp({ kind: 'expense', amount, from: account, category: cat, note, goalId: goal, settles: true }, day, id), alloc(goal, 'spent', amount, day, asset, id)];
}
/** From one investment into another. No account is touched. */
export function swapOps(from: string, to: string, amount: number, day: string): Op[] {
  const key = newId('txn').slice(4); return [txnOp({ kind: 'divest', amount, assetId: from, note: `To ${placeName(to)}` }, day, `txn_swap_${key}_out`), txnOp({ kind: 'invest', amount, assetId: to, note: `From ${placeName(from)}` }, day, `txn_swap_${key}_in`)];
}
export function spendOps(goal: string, amount: number, from: string, cat: string, note: string, day: string): Op[] {
  const held = Math.max(0, goalNow(goal).reserved[from] ?? 0), part = Math.min(amount, held), rest = amount - part, id = newId('txn'), ops: Op[] = [];
  if (part) ops.push(txnOp({ kind: 'expense', amount: part, from, category: cat, note, goalId: goal, settles: true }, day, id), alloc(goal, 'spent', part, day, from, id));
  if (rest) ops.push(txnOp({ kind: 'expense', amount: rest, from, category: cat, note, goalId: goal }, day)); return ops;
}

// ---------- accounts and the weekly check ----------
export const defaultOps = (id: string): Op[] => store.all('account').filter(a => a.id !== id && a.data.isDefault).map((a): Op => ({ edit: a.id, change: ((d: AccountData) => { const { isDefault: _d, ...rest } = d; return rest; }) as never }));
export function checkOps(rows: { account: string; expected: number; actual: number; note?: string }[], day: string): Op[] {
  const id = newId('balanceCheck'), ops: Op[] = [], list: CheckEntry[] = rows.map(r => { const diff = r.actual - r.expected; if (!diff) return { account: r.account, expected: r.expected, actual: r.actual }; const txnId = newId('txn'); ops.push(txnOp({ kind: 'adjustment', amount: diff, to: r.account, note: r.note || 'Balance check', checkId: id }, day, txnId)); return tidy({ account: r.account, expected: r.expected, actual: r.actual, txnId, note: r.note }) as CheckEntry; });
  return [...ops, { put: { type: 'balanceCheck', id, day, data: { entries: list } } }];
}
export const lastCheck = (): string | null => store.all('balanceCheck').map(c => c.day!).sort().reverse()[0] ?? null;
export const checkDue = (day: string): boolean => { const l = lastCheck(), first = accounts().map(a => a.data.openingDate).sort()[0]; return Boolean(first) && (l ?? first!) <= addDays(day, -7); };
export const commit = (ops: Op[]): Promise<Done> => store.commit(ops, { atomic: ops.length > 1 && ops.length <= 100 });
