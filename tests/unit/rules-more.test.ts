// Edge cases beyond the 17 reference tests. Expected values are written by hand.
import { describe, expect, test } from 'vitest';
import * as D from '../../src/rules/dates';
import * as F from '../../src/rules/format';
import { balances, incomeOf, loanRemaining, netWorth, safeToSpend, spendingOf, unbilledEmi, type Account, type Txn } from '../../src/rules/money';
import { goalProgress, wheelScore } from '../../src/rules/goals';
import { findAmount, parseExpense, parseWhen, sortLine } from '../../src/rules/parse';
import { pausedOn, streak } from '../../src/rules/streaks';

const T = '2027-01-08'; // a Friday
describe('NFR-10 days and times', () => {
  test('dates that do not exist are refused, and leap years are right', () => {
    expect(['2027-02-29', '2028-02-29', '2027-13-01', '2027-1-1', 'soon', null, 20270101].map(D.isDate)).toEqual([false, true, false, false, false, false, false]);
    expect(['00:00', '23:59', '24:00', '7:30', '12:60', undefined].map(D.isTime)).toEqual([true, true, false, false, false, false]);
  });
  test('weeks, months and years cross their ends', () => {
    expect([D.weekday(T), D.weekStart(T), D.addDays('2027-12-31', 1), D.diffDays('2027-02-28', '2028-03-01')]).toEqual([4, '2027-01-04', '2028-01-01', 367]);
    expect([D.addMonths('2027-01-31', 1), D.addMonths('2027-01-31', -2), D.addMonths('2027-02-28', 1, 31), D.monthEnd('2028-02'), D.monthOf(T)]).toEqual(['2027-02-28', '2026-11-30', '2027-03-31', '2028-02-29', '2027-01']);
    expect(['2027-01-01', '2027-01-04', '2026-12-28', '2028-01-01'].map(D.isoWeek)).toEqual([53, 1, 53, 52]);
  });
  test('FR-SYS-17: logging from 1 January 2027 to today, and on days before that only for today itself', () => {
    expect([D.canLogOn('2027-01-01', T), D.canLogOn(T, T), D.canLogOn('2027-01-09', T), D.canLogOn('2026-12-31', T), D.canLogOn('2026-12-28', '2026-12-28'), D.canLogOn('x', T)]).toEqual([true, true, false, false, true, false]);
  });
  test('parts of the day and clock sums', () => {
    expect(['03:59', '04:00', '11:59', '12:00', '16:59', '17:00', '00:10'].map(D.partOf)).toEqual(['evening', 'morning', 'morning', 'afternoon', 'afternoon', 'evening', 'evening']);
    expect([D.fromMinutes(-15), D.fromMinutes(1455), D.minutes('07:45'), D.sleepMinutes('07:00', '07:00')]).toEqual(['23:45', '00:15', 465, 0]);
    const d = new Date(2027, 0, 8, 6, 5); expect([D.localDay(d), D.localTime(d)]).toEqual([T, '06:05']);
  });
});
test('NFR-12 words and numbers: Indian grouping, real minus sign, paise only when needed', () => {
  expect([0, 100, 12500000, 12345678950, -50000, 105, -1].map(F.rupees)).toEqual(['₹0', '₹1', '₹1,25,000', '₹12,34,56,789.50', '−₹500', '₹1.05', '−₹0.01']);
  expect([F.count(0), F.count(3), F.count(9), F.count(10), F.count(1200), F.count(-1)]).toEqual(['no', 'three', 'nine', '10', '1,200', '−1']);
  expect([F.plural(1, 'entry', 'entries'), F.plural(2, 'task'), F.plain(1234.56), F.plain(-0.5), F.plain(2.0)]).toEqual(['1 entry', '2 tasks', '1,234.6', '−0.5', '2']);
  expect([F.duration(45), F.duration(60), F.duration(95), F.litres(250), F.litres(1250), F.kg(72450), F.pct(0.666)]).toEqual(['45 min', '1 h', '1 h 35 min', '250 ml', '1.25 L', '72.5 kg', '67%']);
  expect([F.joinAnd([]), F.joinAnd(['a']), F.joinAnd(['a', 'b', 'c']), F.sentence('two left')]).toEqual(['', 'a', 'a, b and c', 'Two left']);
  expect([F.dateLong(T), F.dateMid(T), F.dateYear(T), F.dateMonth(T), F.monthLong('2027-02'), F.dayShort(T)]).toEqual(['Friday, 8 January 2027', 'Fri 8 Jan', '8 Jan 2027', '8 January', 'February 2027', 'Fri']);
});
describe('FR-MON-02 FR-MON-13 FR-MON-14 money', () => {
  const acc: Account[] = [{ id: 'bank', type: 'bank', everyday: true, opening: 100000 }, { id: 'card', type: 'card', opening: 0 }];
  test('unknown accounts and later days are left out; an adjustment is signed', () => {
    const t: Txn[] = [{ kind: 'expense', date: T, amount: 500, from: 'gone' }, { kind: 'expense', date: '2027-02-01', amount: 700, from: 'bank' }, { kind: 'adjustment', date: T, amount: -300, to: 'bank' }, { kind: 'emiBill', date: T, amount: 1000, from: 'card' }];
    expect(balances(acc, t, T)).toEqual({ bank: 99700, card: 0 });
  });
  test('loan and EMI payments spend only their interest, and income is income', () => {
    expect([{ kind: 'loanPayment', interest: 200 }, { kind: 'loanPayment' }, { kind: 'emiBill', interest: 50 }, { kind: 'transfer' }, { kind: 'refund' }].map(x => spendingOf({ date: T, amount: 1000, ...x } as Txn))).toEqual([200, 0, 50, 0, -1000]);
    expect([incomeOf({ kind: 'income', date: T, amount: 9 }), incomeOf({ kind: 'loanIn', date: T, amount: 9 })]).toEqual([9, 0]);
  });
  test('what is left of a loan never goes below nothing', () => {
    const pay = (kind: string, id: string, principal?: number): Txn => ({ kind, date: T, amount: 0, debtId: id, principal });
    expect([loanRemaining({ id: 'l', opening: 1000 }, [pay('loanPayment', 'l', 700), pay('loanPayment', 'l'), pay('loanPayment', 'x', 100)]), loanRemaining({ id: 'l', opening: 1000 }, [pay('loanPayment', 'l', 1700)]), unbilledEmi({ id: 'e', principal: 900 }, [pay('emiBill', 'e', 300)])]).toEqual([300, 0, 600]);
    expect(netWorth({ accounts: acc, txns: [] })).toBe(100000); expect(netWorth({ accounts: acc, txns: [], loans: [{ id: 'l', opening: 400 }], valuations: [50, 60] })).toBe(99710);
  });
  test('without dues, goals or plans the sum still works, and today counts as income day', () => {
    expect(safeToSpend({ today: T, nextIncome: '2027-01-18', accounts: acc, txns: [] })).toMatchObject({ state: 'ok', safe: 10000, allowance: 10000 });
    expect(safeToSpend({ today: T, nextIncome: T, accounts: acc, txns: [] })).toEqual({ state: 'incomeDue', expected: T });
    expect(safeToSpend({ today: T, nextIncome: null, accounts: acc, txns: [] })).toEqual({ state: 'missing', what: 'incomeDate' });
    expect(safeToSpend({ today: T, nextIncome: '2027-01-18', accounts: [], txns: [] })).toEqual({ state: 'missing', what: 'account' });
  });
  test('refunds and purchases without an account, and paise are rounded down', () => {
    const r = safeToSpend({ today: T, nextIncome: '2027-01-11', accounts: [{ ...acc[0]!, opening: 100099 }, acc[1]!], txns: [{ kind: 'expense', date: T, amount: 5000, from: null }, { kind: 'refund', date: T, amount: 300, to: 'card' }] });
    expect(r).toMatchObject({ state: 'ok', allowance: 33200, safe: 33500 }); // (1,000.99 − 3) ÷ 3 = 332.66, down to 332; the refund gives 3 back
  });
});
describe('FR-HAB-02 FR-HAB-03 streaks', () => {
  test('a pause without an end, and one with', () => { expect([pausedOn(undefined, T), pausedOn([{ from: '2027-01-05', to: null }], T), pausedOn([{ from: '2027-01-05', to: '2027-01-07' }], T), pausedOn([{ from: '2027-01-09', to: null }], T)]).toEqual([false, true, false, false]); });
  test('a weekly habit without a target needs one day; a missed full week ends the streak', () => {
    const h = { cadence: 'weekly', start: '2027-01-01' };
    expect(streak(h, new Set(['2027-01-12', '2027-01-20']), '2027-01-29')).toEqual({ n: 2, unit: 'week' });
    expect(streak(h, new Set(['2027-01-05', '2027-01-20']), '2027-01-29')).toEqual({ n: 1, unit: 'week' });
    expect(streak(h, new Set(), '2027-01-02')).toEqual({ n: 0, unit: 'week' });
  });
});
test('FR-MND-02 FR-VIS-04 goals: no data is not zero, and progress stays between 0 and 1', () => {
  expect([goalProgress({ method: 'savings', saved: 5, target: 0 }), goalProgress({ method: 'savings', saved: 500, target: 400 }), goalProgress({ method: 'weight', startValue: 80, targetValue: 80, current: 80 }), goalProgress({ method: 'weight', startValue: 80, targetValue: 70, current: null }),
    goalProgress({ method: 'weight', startValue: 80, targetValue: 70, current: 82 }), goalProgress({ method: 'count', count: 3, targetValue: 12 }), goalProgress({ method: 'habit', count: 3, targetValue: 0 }), goalProgress({ method: 'milestones' }), goalProgress({ method: 'milestones', milestones: [{ done: true }, {}] })])
    .toEqual([null, 1, null, null, 0, 0.25, null, null, 0.5]);
  expect([wheelScore([], []), wheelScore([null, 0.5], []), wheelScore([], [0.2, 0.4]), wheelScore([1], [0])]).toEqual([null, 0.5, 0.30000000000000004, 0.5]);
});
describe('FR-MON-03 FR-DAY-13 reading typed lines', () => {
  test('amounts', () => {
    expect(['tea', 'rs 1.5k lunch', '1,25,000/- rent', 'milk 2kg', 'bus 12 34', '0.5 cr flat', 'INR 99.50', 'lunch 250 rupees'].map(t => findAmount(t)?.paise ?? null)).toEqual([null, 150000, 12500000, null, 3400, 500000000, 9950, 25000]);
    expect(parseExpense('chai  0', T)).toEqual({ note: 'chai 0', amount: null, date: T }); expect(parseExpense('today cab 120', T)).toEqual({ note: 'cab', amount: 12000, date: T });
  });
  test('dates', () => {
    const d = (t: string) => parseWhen(t, T).date;
    expect(['pay tonight', 'x day after tomorrow', 'x tmrw', 'x 7/1', 'x 9/1', 'x 5/3/28', 'x 5/3/2029', 'x 31/2', 'x 3rd feb', 'x 1 jan', 'x fri', 'on monday x', 'nothing'].map(d))
      .toEqual([T, '2027-01-10', '2027-01-09', '2028-01-07', '2027-01-09', '2028-03-05', '2029-03-05', null, '2027-02-03', '2028-01-01', '2027-01-15', '2027-01-11', null]);
  });
  test('times', () => {
    const w = (t: string) => { const r = parseWhen(t, T); return [r.time, r.askAmPm]; };
    expect(['x at 12am', 'x 12pm', 'x 14:00', 'x 07:30', 'x 4:30', 'x noon', 'x at 0', 'x at 18', 'x at 5', 'x at 25', 'x 13pm', 'tomorrow 9 x', 'x 9'].map(w))
      .toEqual([['00:00', null], ['12:00', null], ['14:00', null], ['07:30', null], [null, '04:30'], ['12:00', null], ['00:00', null], ['18:00', null], [null, '05:00'], [null, null], [null, null], [null, '09:00'], [null, null]]);
    expect(parseWhen('call mum at', T).title).toBe('call mum');
  });
  test('kinds', () => {
    const k = (t: string, known = false) => sortLine(t, T, () => known)?.kind ?? null;
    expect([k('  '), k('note: blue paint'), k('coffee 40'), k('coffee 40', true), k('coffee ₹40'), k('pay ₹400'), k('dentist tomorrow 4pm'), k('dentist tomorrow'), k('sky is clear'), k('cab ₹300 tomorrow')]).toEqual([null, 'note', 'note', 'expense', 'expense', 'task', 'appointment', 'task', 'note', 'task']);
  });
});
