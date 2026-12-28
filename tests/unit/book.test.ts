import { describe, expect, test } from 'vitest';
import * as B from '../../src/rules/book';
import { FIRST_CATEGORIES, guess, isSpend, catId } from '../../src/rules/keywords';
import { addDays } from '../../src/rules/dates';

const T = '2027-01-23', rs = (n: number) => n * 100; let n = 0;
const r = <X,>(id: string, data: X, day: string | null = null, at = ++n): B.R<X> => ({ id, day, createdAt: at, data });
const base = (): B.Book => ({
  accounts: [r('bank', { name: 'Bank', type: 'bank', everyday: true, opening: rs(40000), openingDate: '2027-01-01' }), r('card', { name: 'Card', type: 'card', everyday: false, opening: rs(-6000), openingDate: '2027-01-01', statementDay: 15 }), r('sav', { name: 'Savings', type: 'savings', everyday: false, opening: rs(90000), openingDate: '2027-01-01' })],
  plans: [r('pay', { name: 'Salary', dayOfMonth: 1, start: '2027-01-01', satisfied: { '2027-01': { date: '2027-01-01', txnId: 'x' } } })], bills: [r('rent', { name: 'Rent', amount: rs(8000), rule: { freq: 'monthly', dayOfMonth: 28 }, start: '2027-01-28', account: 'bank' })],
  debts: [r('loan', { name: 'Loan', kind: 'loan', original: rs(100000), opening: rs(50000), openingDate: '2027-01-01', monthly: rs(3000), dueDay: 30, account: 'bank', start: '2027-01-30' })], goals: [r('trip', { name: 'Trip', target: rs(60000), planned: rs(5000), status: 'active' })], allocations: [], txns: [], assets: [], valuations: [],
});
const spend = (amount: number, o: object = {}, day = T) => r(`t${++n}`, { kind: 'expense', amount: rs(amount), from: 'bank', ...o }, day);
const left = (v: B.SafeView) => v.rows.reduce((s, x) => s + x.amount, 0);

describe('FR-MON-06 safe to spend from records', () => {
  test('the worked example, itemised; then ₹500 spent', () => {
    const b = base(), v = B.safeView(b, T); expect(v.safe).toMatchObject({ state: 'ok', allowance: rs(2000), safe: rs(2000) }); expect(v.rows.map(x => [x.name, x.amount / 100])).toEqual([['Bank', 40000], ['Card', -6000], ['Rent', -8000], ['Loan', -3000], ['Trip', -5000]]); expect(left(v)).toBe(rs(18000));
    b.txns.push(spend(500)); expect(B.safeView(b, T).safe).toMatchObject({ allowance: rs(2000), safe: rs(1500) });
  });
  test('the rows always add up to the figure behind the allowance', () => {
    let s = 11; const rnd = (k: number) => (s = (s * 1103515245 + 12345) % 2147483648) % k;
    for (let i = 0; i < 400; i++) {
      const b = base(); for (let j = 0; j < 8; j++) { const a = 1 + rnd(900), d = addDays('2027-01-12', rnd(12)); b.txns.push([spend(a, { from: ['bank', 'card', 'sav'][rnd(3)] }, d), r(`t${++n}`, { kind: 'transfer', amount: rs(a), from: 'bank', to: ['card', 'sav'][rnd(2)] }, d), r(`t${++n}`, { kind: 'refund', amount: rs(a), to: 'bank' }, d)][rnd(3)]!); if (rnd(3) === 0) b.allocations.push(r(`a${++n}`, { goalId: 'trip', kind: 'setAside', amount: rs(a), account: ['bank', 'sav'][rnd(2)] }, d)); }
      const v = B.safeView(b, T), p = (v.safe as unknown as { parts: Record<string, number> }).parts; expect(left(v)).toBe(p.spendable! - p.cardDues! - p.bills! - p.plannedLeft! - p.reserved! - p.loans!); expect(v.spent.reduce((x, t) => x + (t.kind === 'refund' ? -t.amount : t.amount), 0)).toBe(p.spentToday);
    }
  });
  test('7. ordinary days change nothing in the parts; a dearer bill shows by name', () => {
    const b = base(), first = B.dayParts(B.safeView(b, T), b, T), same = (x: B.Book) => B.partChanges(first, B.dayParts(B.safeView(x, T), x, T));
    b.txns.push(spend(500), spend(300, { from: 'card' }), r('ref', { kind: 'refund', amount: rs(100), to: 'bank' }, T), r('paycard', { kind: 'transfer', amount: rs(6000), from: 'bank', to: 'card' }, T), spend(8000, { billId: 'rent', billDue: '2027-01-28', settles: true }), r('lp', { kind: 'loanPayment', amount: rs(3000), principal: rs(2500), interest: rs(500), from: 'bank', debtId: 'loan', billDue: '2027-01-30' }, T));
    b.allocations.push(r('al', { goalId: 'trip', kind: 'setAside', amount: rs(2000), account: 'bank' }, T)); expect(same(b)).toEqual([]); expect(B.safeView(b, T).safe).toMatchObject({ allowance: rs(2000), safe: rs(1300) });
    const c = base(); c.bills[0]!.data.amount = rs(8500); expect(same(c)).toEqual([{ key: 'bill:rent:2027-01-28', from: rs(-8000), to: rs(-8500) }]); expect(B.safeView(c, T).safe).toMatchObject({ allowance: rs(1944) }); // the document's own example: ₹2,000 to ₹1,944
  });
  test('8. money set aside stays out, moving or spending it changes nothing', () => {
    const b = base(), was = B.safeView(b, T).safe; b.allocations.push(r('a1', { goalId: 'trip', kind: 'setAside', amount: rs(5000), account: 'bank' }, T)); expect(B.safeView(b, T).safe).toMatchObject({ allowance: rs(2000), safe: rs(2000) });
    const moved = structuredClone(b); moved.txns.push(r('mv', { kind: 'transfer', amount: rs(5000), from: 'bank', to: 'sav', goalId: 'trip' }, T)); moved.allocations.push(r('a2', { goalId: 'trip', kind: 'moved', amount: rs(5000), account: 'bank', txnId: 'mv' }, T)); expect(B.safeView(moved, T).safe).toMatchObject({ safe: rs(2000) }); expect(B.goalState(moved.goals[0]!, moved.allocations, '2027-01-01')).toMatchObject({ saved: rs(5000), reserved: { bank: 0 } });
    const bought = structuredClone(b); bought.txns.push(spend(5000, { settles: true, goalId: 'trip' })); bought.allocations.push(r('a3', { goalId: 'trip', kind: 'spent', amount: rs(5000), account: 'bank' }, T)); expect(B.safeView(bought, T).safe).toMatchObject({ safe: rs(2000), allowance: rs(2000) }); expect(was.state).toBe('ok');
  });
  test('5. states: no account, no date, income due, short', () => {
    const b = base(); b.plans = []; expect(B.safeView(b, T)).toMatchObject({ next: null, safe: { state: 'missing', what: 'incomeDate' } }); const c = base(); c.accounts[0]!.data.archived = true; expect(B.safeView(c, T).safe).toEqual({ state: 'missing', what: 'account' });
    expect(B.safeView(base(), '2027-02-02').safe).toEqual({ state: 'incomeDue', expected: '2027-02-01' }); const d = base(); d.accounts[0]!.data.opening = rs(19600); expect(B.safeView(d, T).safe).toMatchObject({ state: 'short', short: rs(2400) });
  });
  test('an entry from before the opening day is already in the opening balance', () => { const b = base(); b.txns.push(spend(700, {}, '2026-12-30')); expect(B.safeView(b, T).rows[0]!.amount).toBe(rs(40000)); });
});
describe('FR-MON-04 income periods', () => {
  const p = (o: object) => ({ name: 'Salary', dayOfMonth: 31, start: '2027-01-10', ...o });
  test('expected date sets the period; early or late income moves it; month ends', () => {
    expect(B.incomePeriod(p({}), T)).toEqual({ next: '2027-01-31', month: '2027-01', from: '2027-01-10' }); expect(B.incomePeriod(p({ satisfied: { '2027-01': { date: '2027-01-29', txnId: 'x' } } }), T)).toEqual({ next: '2027-02-28', month: '2027-02', from: '2027-01-29' });
    expect(B.incomePeriod(p({ nextOverride: '2027-02-03' }), T).next).toBe('2027-02-03'); expect(B.incomePeriod(p({ end: '2027-01-20' }), T).next).toBeNull(); expect(B.incomePeriod(p({ dayOfMonth: 5 }), T)).toMatchObject({ next: '2027-02-05', from: '2027-01-10' });
    expect(B.nextIncome([r('a', p({})), r('b', p({ dayOfMonth: 25 }))], T)).toMatchObject({ next: '2027-01-25' });
  });
  test('income belongs to the nearest open date, and is asked about when more than 10 days away', () => {
    expect(B.matchIncome(p({}), '2027-01-29')).toEqual({ month: '2027-01', expected: '2027-01-31', near: true }); expect(B.matchIncome(p({}), '2027-03-02')).toEqual({ month: '2027-02', expected: '2027-02-28', near: true }); expect(B.matchIncome(p({}), '2027-02-14')).toMatchObject({ month: '2027-01', near: false }); expect(B.matchIncome(p({ end: '2027-01-01' }), T)).toBeNull();
  });
});
describe('FR-MON-08 FR-MON-11 bills, loans, EMIs', () => {
  test('due days by rule, from the start, until the end', () => {
    const d = (rule: object, start: string, end?: string) => B.dueDays({ rule: rule as never, start, end }, '2027-01-01', '2027-06-30');
    expect(d({ freq: 'monthly', dayOfMonth: 31 }, '2027-01-31')).toEqual(['2027-01-31', '2027-02-28', '2027-03-31', '2027-04-30', '2027-05-31', '2027-06-30']); expect(d({ freq: 'quarterly', dayOfMonth: 10 }, '2026-11-10')).toEqual(['2027-02-10', '2027-05-10']); expect(d({ freq: 'yearly' }, '2025-03-05')).toEqual(['2027-03-05']); expect(d({ freq: 'weekly' }, '2027-06-14', '2027-06-25')).toEqual(['2027-06-14', '2027-06-21']); expect(d({ freq: 'daily' }, '2027-06-29')).toHaveLength(2);
  });
  test('unpaid means no live entry for that bill and day', () => {
    const b = base(); expect(B.unpaidBills(b, '2027-03-31').map(x => x.due)).toEqual(['2027-01-28', '2027-02-28', '2027-03-28']); b.txns.push(spend(8000, { billId: 'rent', billDue: '2027-02-28' })); expect(B.unpaidBills(b, '2027-03-31').map(x => x.due)).toEqual(['2027-01-28', '2027-03-28']); b.bills[0]!.data.archived = true; expect(B.unpaidBills(b, '2027-03-31')).toEqual([]);
  });
  test('the last loan payment is only what is left, then it stops', () => {
    const b = base(); b.debts[0]!.data.opening = rs(7000); expect(B.unpaidLoans(b, '2027-12-31').map(x => [x.due, x.amount / 100])).toEqual([['2027-01-30', 3000], ['2027-02-28', 3000], ['2027-03-30', 1000]]); b.txns.push(r('p', { kind: 'loanPayment', amount: rs(3100), principal: rs(3000), interest: rs(100), debtId: 'loan', billDue: '2027-01-30', from: 'bank' }, T)); expect(B.unpaidLoans(b, '2027-12-31')).toHaveLength(2); expect(B.loanLeft(b.debts[0]!, B.entries(b))).toBe(rs(4000));
    expect([B.paymentsLeft(rs(7000), rs(3000)), B.paymentsLeft(1, undefined)]).toEqual([3, null]);
  });
  test('3. an EMI purchase stays out of card dues until each month is billed', () => {
    const b = base(); b.debts.push(r('emi', { name: 'Phone', kind: 'cardEmi', original: rs(30000), opening: rs(30000), openingDate: '2027-01-02', start: '2027-01-02', monthly: rs(10000), card: 'card' })); b.txns.push(spend(30000, { from: 'card', emiPlan: 'emi' }, '2027-01-02')); expect(B.safeView(b, T).safe).toMatchObject({ safe: rs(2000) });
    expect(B.emisToBill(b, T)).toEqual([{ id: 'emi', name: 'Phone', due: '2027-01-15', amount: rs(10000), card: 'card' }]); b.txns.push(r('e1', { kind: 'emiBill', amount: rs(10000), principal: rs(10000), interest: 0, from: 'card', debtId: 'emi', billDue: '2027-01-15' }, T)); expect(B.emisToBill(b, T)).toEqual([]); expect(B.safeView(b, T).rows.find(x => x.group === 'cards')!.amount).toBe(rs(-16000)); expect(B.emiLeft(b.debts[1]!, B.entries(b))).toBe(rs(20000));
  });
});
test('FR-MON-10 goals: saved, left, share, this period, never planned past the target', () => {
  const g = r('g', { name: 'Fund', target: rs(1000), planned: rs(400) }), a = (kind: string, amount: number, day: string, account?: string) => r(`a${++n}`, { goalId: 'g', kind, amount: rs(amount), account }, day), s = B.goalState(g, [a('setAside', 700, '2026-12-05', 'bank'), a('setAside', 100, T, 'bank'), a('release', 50, T, 'bank'), a('moved', 300, T, 'bank')], '2027-01-01');
  expect(s).toEqual({ saved: rs(750), left: rs(250), share: 0.75, reserved: { bank: rs(450) }, inPeriod: rs(50), plannedNow: rs(300) }); expect(B.goalState({ ...g, data: { ...g.data, status: 'paused' } }, [], T).plannedNow).toBe(0); expect(B.goalState({ ...g, data: { name: 'x', target: 0 } }, [], T).share).toBe(0);
});
test('FR-MON-09 budgets: one month or all later months; a parent counts its sub-categories; over is a figure', () => {
  const cats = [{ id: 'food', data: { name: 'Food' } }, { id: 'tea', data: { name: 'Tea', parent: 'food' } }], b = [r('1', { category: 'food', month: '2027-01', limit: rs(500) }), r('2', { category: 'food', month: '2027-02', limit: rs(900), onlyMonth: true }), r('3', { category: 'food', month: '2027-04', limit: rs(100) })], lim = (m: string) => B.limitFor(b, 'food', m)?.data.limit;
  expect([lim('2026-12'), lim('2027-01'), lim('2027-02'), lim('2027-03'), lim('2027-05')]).toEqual([undefined, rs(500), rs(900), rs(500), rs(100)]);
  const e = B.entries({ txns: [spend(300, { category: 'food' }), spend(250, { category: 'tea' }), r('rf', { kind: 'refund', amount: rs(20), category: 'tea', to: 'bank' }, T), spend(999, { category: 'x' })] }); expect(B.budgetRows(b, cats, e, '2027-01')).toEqual([{ category: 'food', limit: rs(500), spent: rs(530), left: 0, over: rs(30), only: false }]); expect(B.budgetRows(b, cats, e, '2026-11')).toEqual([]);
});
test('FR-MON-13 FR-MON-02 sums: shared spending, transfers are neither, bills and what was kept', () => {
  const e = B.entries({ txns: [spend(400, { shared: true }), spend(100, { billId: 'x' }), r('i', { kind: 'income', amount: rs(1000), to: 'bank' }, T), r('t', { kind: 'transfer', amount: rs(300), from: 'bank', to: 'sav' }, T)] }); expect(B.sumsBetween(e, '2027-01-01', '2027-01-31')).toEqual({ income: rs(1000), spending: rs(500), bills: rs(100), kept: rs(500), shared: rs(400) }); expect(B.spentIn(e, null, T, T, true)).toBe(rs(400));
});
describe('FR-MON-14 investments and net worth', () => {
  test('last typed value plus money put in since; investing is not spending', () => {
    const b = base(), w0 = B.worthOn(b, T); expect(w0).toEqual({ total: rs(74000), assets: rs(130000), debts: rs(56000), accounts: rs(124000), invested: 0, loans: rs(50000) });
    b.assets.push(r('fund', { name: 'Fund', kind: 'fund' })); b.txns.push(r('in', { kind: 'invest', amount: rs(1000), from: 'bank', assetId: 'fund' }, '2027-01-10')); expect(B.assetState('fund', b, T)).toEqual({ value: rs(1000), valuedOn: null, notValued: rs(1000) }); expect(B.worthOn(b, T).total).toBe(w0.total);
    b.valuations.push(r('v', { assetId: 'fund', value: rs(1200) }, '2027-01-12')); expect(B.worthOn(b, T).total).toBe(w0.total + rs(200)); b.txns.push(r('in2', { kind: 'invest', amount: rs(500), from: 'bank', assetId: 'fund' }, '2027-01-12'), r('out', { kind: 'divest', amount: rs(100), to: 'bank', assetId: 'fund' }, T)); expect(B.assetState('fund', b, T)).toEqual({ value: rs(1600), valuedOn: '2027-01-12', notValued: rs(400) }); expect(B.assetState('fund', b, '2027-01-11').value).toBe(rs(1000));
  });
  test('month ends start with the first account', () => { const l = B.worthOverTime(base(), '2027-03-10'); expect(l.map(x => x.day)).toEqual(['2027-01-31', '2027-02-28', '2027-03-10']); expect(B.worthOverTime({ ...base(), accounts: [] }, T)).toEqual([]); });
});
describe('FR-MON-03 FR-MON-05 categories and suggestions', () => {
  const c = FIRST_CATEGORIES; const h = B.entries({ txns: [spend(20, { note: 'evening tea stall', category: catId('fun'), from: 'cash' }), spend(20, { note: 'Tea!', category: catId('food_tea'), from: 'wallet' })] });
  test('starting set: 12 groups, unique IDs, parents exist', () => { expect(c.filter(x => !x.data.parent)).toHaveLength(12); expect(new Set(c.map(x => x.id)).size).toBe(c.length); expect(c.every(x => !x.data.parent || c.some(p => p.id === x.data.parent))).toBe(true); });
  test('same words before, then shared words, then keywords, then nothing', () => {
    expect(guess('tea', h, c)).toEqual({ category: catId('food_tea'), account: 'wallet', why: 'before' }); expect(guess('morning stall', h, c)).toEqual({ category: catId('fun'), account: 'cash', why: 'similar' }); expect(guess('coffee', [], c)).toEqual({ category: catId('food_tea'), account: null, why: 'word' }); expect(guess('Uber home', [], c).category).toBe(catId('transport_cab')); expect(guess('travel', [], c).category).toBe(catId('travel')); expect(guess('zzz', [], c).why).toBe('none'); expect(guess(' ', h, c).why).toBe('none');
    expect([isSpend('milk', [], c), isSpend('the sky', [], c)]).toEqual([true, false]); expect(guess('coffee', [], c.map(x => (x.id === catId('food_tea') ? { ...x, data: { ...x.data, archived: true } } : x))).category).toBeNull();
  });
});
describe('FR-MON-06 FR-MON-10 FR-MON-11 FR-MON-14 the less usual cases', () => {
  test('moving or spending goal money today is no change to explain; a new income date is', () => {
    const b = base(); b.allocations.push(r('a0', { goalId: 'trip', kind: 'setAside', amount: rs(5000), account: 'bank' }, '2027-01-20')); const first = B.dayParts(B.safeView(b, T), b, T), diff = (x: B.Book) => B.partChanges(first, B.dayParts(B.safeView(x, T), x, T));
    const mv = structuredClone(b); mv.txns.push(r('m', { kind: 'transfer', amount: rs(5000), from: 'bank', to: 'sav', goalId: 'trip' }, T)); mv.allocations.push(r('m1', { goalId: 'trip', kind: 'moved', amount: rs(5000), account: 'bank' }, T)); expect(diff(mv)).toEqual([]);
    const sp = structuredClone(b); sp.txns.push(spend(5000, { settles: true, goalId: 'trip' }), spend(20, { goalId: 'trip' }), spend(40, {}, '2027-01-22')); sp.allocations.push(r('s1', { goalId: 'trip', kind: 'spent', amount: rs(5000), account: 'bank' }, T)); expect(diff(sp)).toEqual([{ key: 'acc:bank', from: rs(40000), to: rs(39960) }]);
    const d = structuredClone(b); d.plans[0]!.data.nextOverride = '2027-02-04'; expect(diff(d)).toEqual([{ key: 'days', from: 9, to: 12 }]); d.plans[0]!.data.nextOverride = T; expect(B.dayParts(B.safeView(d, T), d, T).days).toBeUndefined();
    const big = structuredClone(b); big.bills[0]!.data.amount = rs(50000); const v = B.safeView(big, T); expect(v.safe.state).toBe('short'); expect(B.dayParts(v, big, T).days).toBe(9); big.bills[0]!.data.amount = rs(8000); big.txns.push(spend(3000)); expect(B.safeView(big, T).safe.state).toBe('over'); expect(diff(big)).toEqual([]);
    const paidFirst = base(); paidFirst.accounts[1]!.data.opening = 0; const none = B.dayParts(B.safeView(paidFirst, T), paidFirst, T); paidFirst.txns.push(spend(100, { from: 'card' })); expect(B.partChanges(none, B.dayParts(B.safeView(paidFirst, T), paidFirst, T))).toEqual([]);
  });
  test('two bills on one day are in name order; a loan or EMI without its own details still works', () => {
    const b = base(); b.bills.push(r('gas', { name: 'Gas', amount: rs(900), rule: { freq: 'monthly' }, start: '2027-01-28' })); expect(B.unpaidBills(b, '2027-01-31').map(x => [x.name, x.account])).toEqual([['Gas', null], ['Rent', 'bank']]); expect(B.safeView(b, T).rows.filter(x => x.group === 'bills')).toHaveLength(2);
    b.debts = [r('l2', { name: 'Plain', kind: 'loan', original: rs(9), opening: rs(5000), openingDate: '2027-01-05', monthly: rs(1000), dueDay: 25 }), r('e2', { name: 'TV', kind: 'cardEmi', original: rs(900), opening: rs(900), openingDate: '2026-11-01', card: 'gone', dueDay: 4 })]; expect(B.unpaidLoans(b, '2027-01-31')).toMatchObject([{ due: '2027-01-25', account: null }]); expect(B.emisToBill(b, T)).toEqual([{ id: 'e2', name: 'TV', due: '2026-11-04', amount: rs(900), card: 'gone' }]); b.debts[1]!.data.dueDay = undefined; expect(B.emisToBill(b, T)[0]!.due).toBe('2026-11-01');
  });
  test('period starts, removed accounts, and the newest of two on the same day', () => {
    expect(B.incomePeriod({ name: 'x', dayOfMonth: 20, start: '2026-12-01', satisfied: {} }, T).from).toBe('2026-12-01'); expect(B.incomePeriod({ name: 'x', dayOfMonth: 5, start: '2027-01-02' }, T).next).toBe('2027-01-05'); expect(B.nextIncome([r('x', { name: 'x', dayOfMonth: 1, start: '2027-01-01', end: '2026-12-31' })], T)).toBeNull();
    expect(B.ledger({ accounts: [], txns: [spend(5)] })[0]!.from).toBe('bank'); const b = base(); b.assets.push(r('g', { name: 'Gold', kind: 'gold' })); b.valuations.push(r('v1', { assetId: 'g', value: rs(10) }, T), r('v2', { assetId: 'g', value: rs(20) }, T), r('v0', { assetId: 'g', value: rs(5) }, '2027-01-02')); b.txns.push(r('odd', { kind: 'expense', amount: rs(1), assetId: 'g' }, T)); expect(B.assetState('g', b, T).value).toBe(rs(20)); expect(B.assetState('g', b, '2027-01-03').value).toBe(rs(5)); expect(B.worthOverTime(b, T)).toHaveLength(1);
    const two = [r('1', { category: 'c', month: '2027-01', limit: 1 }), r('2', { category: 'c', month: '2027-01', limit: 2 })]; expect(B.limitFor(two, 'c', '2027-01')!.data.limit).toBe(2); expect(B.budgetRows([r('0', { category: 'c', month: '2027-01', limit: 0 })], [], [], '2027-01')).toEqual([]); expect(B.spentIn(B.entries({ txns: [spend(3)] }), new Set(['c']), T, T)).toBe(0);
    expect(guess('snack', B.entries({ txns: [r('n', { kind: 'expense', amount: 100, note: 'snack', category: catId('fun') }, T)] }), FIRST_CATEGORIES).account).toBeNull(); expect(guess('big snack', B.entries({ txns: [r('n', { kind: 'expense', amount: 100, note: 'snack box', category: catId('fun') }, T)] }), FIRST_CATEGORIES)).toMatchObject({ account: null, why: 'similar' });
  });
});
