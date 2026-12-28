// Small helpers for the tests of the rules: an empty life, and one rule run over it.
import type { TxnData } from '../../src/data/schema.gen';
import { entries, type Book, type R } from '../../src/rules/book';
import { rulesOf, runRules, stdId, type Ctx } from '../../src/rules/insight';
export const rs = (n: number): number => n * 100;
export const T = '2027-02-18';
export const empty: Book = { accounts: [], txns: [], bills: [], plans: [], goals: [], allocations: [], debts: [], assets: [], valuations: [] }; // a Thursday
export const txn = (id: string, day: string, amount: number, o: Partial<TxnData> = {}): R<TxnData> => ({ id, day, createdAt: 1, data: { kind: 'expense', amount: rs(amount), from: 'a', category: 'category_food', note: 'food', ...o } });
export const cats = ['food', 'home', 'fun'].map(n => ({ id: `category_${n}`, data: { name: n[0]!.toUpperCase() + n.slice(1) } }));
export const ctx = (o: Partial<Ctx> & { txns?: R<TxnData>[] } = {}): Ctx => { const { txns = [], ...rest } = o, book = { ...empty, ...o.book, txns }; return { today: T, money: entries(book), cats, budgets: [], checks: [], days: new Map(), sessions: [], habits: [], habitDays: () => new Set(), plan: { tasks: [], series: [], appointments: [] }, tasks: [], projects: [], documents: [], items: [], upkeep: [], medicines: [], cards: [], paths: [], trips: [], measures: [], ...rest, book }; };
export const run = (id: string, c: Ctx, w?: Record<string, number>) => runRules(rulesOf(w ? [{ id: stdId(id), data: { template: id, on: true, with: w } }] : []).filter(r => r.template.id === id), c);
