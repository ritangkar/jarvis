// @ts-nocheck
// Agent 2's 17 reference tests, ported unchanged. If one fails, the rule is wrong, not the test.
import { test } from 'vitest'; import assert from 'node:assert/strict';
import * as dates from '../../src/rules/dates'; import * as money from '../../src/rules/money'; import * as streaks from '../../src/rules/streaks'; import * as parse from '../../src/rules/parse'; import * as goalRules from '../../src/rules/goals';
const R: any = { ...dates, ...money, ...streaks, ...parse, ...goalRules };
const eq = assert.deepEqual, rs = n => n * 100;
const bank = { id: 'bank', type: 'bank', everyday: true, opening: rs(40000) }, card = { id: 'card', type: 'card', opening: rs(-6000) }, sav = { id: 'sav', type: 'savings', everyday: false, opening: rs(90000) };
const base = { today: '2027-01-23', nextIncome: '2027-02-01', accounts: [bank, card, sav], txns: [],
  dues: [{ kind: 'bill', amount: rs(8000), due: '2027-01-28', account: 'bank' }, { kind: 'loan', amount: rs(3000), due: '2027-01-30', account: 'bank' }],
  goals: [{ planned: rs(5000), contributedThisPeriod: 0, reservedEveryday: 0 }] };
const exp = (amount, o = {}) => ({ kind: 'expense', date: base.today, amount: rs(amount), from: 'bank', ...o });
const run = o => R.safeToSpend({ ...base, ...o });

test('FR-MON-06 FR-MON-15: PRD worked example: 2,000 then 1,500', () => {
  eq([run({}).allowance, run({}).safe], [rs(2000), rs(2000)]);
  const r = run({ txns: [exp(500)] }); eq([r.allowance, r.safe], [rs(2000), rs(1500)]);
});
test('FR-MON-12: a card purchase counts once', () => { const r = run({ txns: [exp(500, { from: 'card' })] }); eq([r.allowance, r.safe], [rs(2000), rs(1500)]); });
test('FR-MON-08 FR-MON-11 FR-MON-12: paying the card, a bill or a loan changes nothing', () => {
  eq(run({ txns: [{ kind: 'transfer', date: base.today, amount: rs(6000), from: 'bank', to: 'card' }] }).safe, rs(2000));
  eq(run({ txns: [exp(8000, { settles: true })], dues: [base.dues[1]] }).safe, rs(2000));
  eq(run({ txns: [{ kind: 'loanPayment', date: base.today, amount: rs(3000), principal: rs(2500), interest: rs(500), from: 'bank', settles: true }], dues: [base.dues[0]] }).safe, rs(2000));
});
test('FR-MON-10: setting money aside, or moving it to savings, changes nothing (D-099)', () => {
  eq(run({ goals: [{ planned: rs(5000), contributedThisPeriod: rs(5000), reservedEveryday: rs(5000) }] }).safe, rs(2000));
  eq(run({ txns: [{ kind: 'transfer', date: base.today, amount: rs(5000), from: 'bank', to: 'sav' }], goals: [{ planned: rs(5000), contributedThisPeriod: rs(5000), reservedEveryday: 0 }] }).safe, rs(2000));
});
test('FR-MON-11: EMI purchase is left out until billed, then counts once', () => {
  const buy = exp(30000, { from: 'card', emiPlan: 'e' }), emiPlans = [{ id: 'e', card: 'card', principal: rs(30000) }];
  eq(run({ txns: [buy], emiPlans }).safe, rs(2000));
  const billed = { kind: 'emiBill', date: base.today, debtId: 'e', from: 'card', principal: rs(4500), interest: 0, amount: rs(4500) };
  eq(run({ txns: [buy, billed], emiPlans }).parts.cardDues, rs(10500));
});
test('FR-MON-06: shortfall, overspend, missing data, late income', () => {
  eq(run({ accounts: [{ ...bank, opening: rs(19600) }, card, sav] }).short, rs(2400));
  const o = run({ txns: [exp(2300)] }); eq([o.state, o.over], ['over', rs(300)]);
  eq(run({ nextIncome: null }).what, 'incomeDate'); eq(run({ accounts: [card] }).what, 'account');
  eq(run({ nextIncome: base.today }).state, 'incomeDue');
});
test('FR-MON-06: correction after spending does not count spending twice', () => {
  const adj = { kind: 'adjustment', date: base.today, to: 'bank', amount: rs(-900) };
  const r = run({ txns: [exp(500), adj] }); eq([r.allowance, r.safe], [rs(1900), rs(1400)]);
});
test('FR-MON-06: spending from savings, card bills and bills after income are left out', () => {
  eq(run({ txns: [exp(700, { from: 'sav' })] }).safe, rs(2000));
  eq(run({ dues: [...base.dues, { kind: 'bill', amount: rs(999), due: '2027-01-29', account: 'card' }, { kind: 'bill', amount: rs(999), due: '2027-02-01', account: 'bank' }] }).safe, rs(2000));
});
test('FR-MON-06: refund today gives the money back', () => eq(run({ txns: [exp(500), { kind: 'refund', date: base.today, amount: rs(200), to: 'bank' }] }).safe, rs(1700)));
test('FR-MON-15 FR-MON-02: 2,000 random ledgers: spending lowers safe by exactly that amount; net worth identity holds', () => {
  let s = 7; const rnd = n => (s = (s * 1103515245 + 12345) % 2147483648) % n;
  for (let i = 0; i < 2000; i++) {
    const loans = [{ id: 'L', opening: rs(50000) }], txns = [];
    for (let j = 0; j < 12; j++) { const p = rs(1 + rnd(900)), from = ['bank', 'card', 'sav'][rnd(3)], to = ['sav', 'bank'][rnd(2)], date = R.addDays('2027-01-10', rnd(13));
      txns.push([{ kind: 'expense', from }, { kind: 'refund', to: from }, { kind: 'income', to: 'bank' }, { kind: 'transfer', from, to }, { kind: 'adjustment', to: 'bank' }, { kind: 'loanPayment', debtId: 'L', from: 'bank', interest: Math.floor(p / 4), principal: p - Math.floor(p / 4) }, { kind: 'emiBill', from: 'card', debtId: 'z', principal: p, interest: 300 }][rnd(7)]); Object.assign(txns[j], { amount: p, date }); }
    const nw0 = R.netWorth({ accounts: base.accounts, txns: [], loans }), nw1 = R.netWorth({ accounts: base.accounts, txns, loans });
    const flow = txns.reduce((a, t) => a + R.incomeOf(t) - R.spendingOf(t) + (t.kind === 'adjustment' ? t.amount : 0), 0);
    assert.equal(nw1 - nw0, flow);
    const a = run({ txns }); if (a.state !== 'ok') continue;
    const b = run({ txns: [...txns, exp(1, { from: ['bank', 'card'][rnd(2)] })] });
    if (b.state === 'ok') { assert.equal(b.allowance, a.allowance); assert.equal(a.safe - b.safe, 100); }
  }
});
test('FR-MON-04 NFR-10: income dates clamp to month end', () => { eq(R.nextIncomeAfter('2027-01-31', 31), '2027-02-28'); eq(R.nextIncomeAfter('2028-01-31', 31), '2028-02-29'); eq(R.nextIncomeAfter('2027-12-01', 1), '2028-01-01'); });

test('FR-HAB-02: weekly streaks: rest days, current week, pauses', () => {
  const h = { cadence: 'weekly', target: 3, start: '2027-01-04' }, d = l => new Set(l.map(x => `2027-01-${x}`));
  eq(R.streak(h, d(['04', '06', '08', '11', '12', '17']), '2027-01-19').n, 2);
  eq(R.streak(h, d(['04', '06', '08', '11', '12', '17', '18', '19', '20']), '2027-01-20').n, 3);
  eq(R.streak(h, d(['04', '06', '08', '11']), '2027-01-19').n, 0);
  eq(R.streak({ ...h, pauses: [{ from: '2027-01-12', to: '2027-01-15' }] }, d(['04', '06', '08', '11']), '2027-01-19').n, 1);
  eq(R.streak({ ...h, start: '2027-01-08' }, d(['08', '11', '12', '13']), '2027-01-19').n, 1);
});
test('FR-HAB-02: daily streaks: today never breaks one', () => {
  const h = { cadence: 'daily', start: '2027-01-01' };
  eq(R.streak(h, new Set(['2027-01-01', '2027-01-02', '2027-01-03']), '2027-01-04').n, 3);
  eq(R.streak(h, new Set(['2027-01-01', '2027-01-02']), '2027-01-04').n, 0);
});
test('FR-BOD-12: sleep across midnight', () => { eq(R.sleepMinutes('23:30', '06:45'), 435); eq(R.sleepMinutes('00:30', '07:00'), 390); });

test('FR-MON-03: amounts in Indian formats', () => {
  const A = { 'coffee 150': 150, 'rent 1.5k': 1500, 'car 1 lakh': 100000, 'flat 1.5 cr': 15000000, 'laptop 1,25,000': 125000, 'tea ₹20': 20, 'milk rs. 64.50': 64.5, '2 coffee 300': 300, '7up 40': 40, 'rice 5kg 420': 420, 'shoes 2,499/-': 2499, 'auto 80 rupees': 80, 'gold 2 lakhs': 200000 };
  for (const [t, v] of Object.entries(A)) assert.equal(R.parseExpense(t, '2027-01-05').amount, Math.round(v * 100), t);
  eq(R.parseExpense('coffee', '2027-01-05').amount, null);
  eq(R.parseExpense('coffee 150 yesterday', '2027-01-01'), { note: 'coffee', amount: 15000, date: '2026-12-31' });
});
test('FR-DAY-13: brain dump examples from the PRD, with D-104 (always ask am/pm)', () => {
  const t = '2027-01-08'; // a Friday
  eq(R.sortLine('call the bank 2pm', t), { kind: 'task', title: 'call the bank', date: t, time: '14:00', askAmPm: null });
  eq(R.sortLine('dentist tue 4', t), { kind: 'appointment', title: 'dentist', date: '2027-01-12', time: null, askAmPm: '04:00' });
  eq(R.sortLine('buy flowers', t), { kind: 'task', title: 'buy flowers', date: null, time: null, askAmPm: null });
  eq(R.sortLine('coffee 150', t, n => n === 'coffee').kind, 'expense');
  eq(R.sortLine('doctor ₹800', t).kind, 'expense');
  eq(R.sortLine('sunset was lovely', t).kind, 'note');
  eq(R.sortLine('gym tomorrow 18:30', t).time, '18:30');
  eq(R.sortLine('meeting 12 jan at 11', t).askAmPm, '11:00');
  eq(R.sortLine('submit report 15/1', t).date, '2027-01-15');
  eq(R.sortLine('pay rent 1.5k tomorrow', t).kind, 'task');
});
test('FR-MND-02 FR-VIS-04: goals and wheel', () => {
  eq(R.goalProgress({ method: 'weight', startValue: 80, targetValue: 72, current: 78 }), 0.25);
  eq(R.goalProgress({ method: 'milestones', milestones: [] }), null);
  eq(R.wheelScore([0.5], [1]), 0.75); eq(R.wheelScore([], [0.4]), 0.4); eq(R.wheelScore([null], []), null);
});
