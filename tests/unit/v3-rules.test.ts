// The calculations of 3.0, each with a case worked out by hand.
import { describe, expect, test } from 'vitest';
import type { CardData, DayData, HabitData, TaskData, TxnData } from '../../src/data/schema.gen';
import { commitments, emi, mean, median, monthsBefore, pace, project, runway, sayMonths, toRupees, whatIf, yearly } from '../../src/rules/ahead';
import { entries, type Book, type R } from '../../src/rules/book';
import { focus, freeMinutes, type FocusInput, type FocusTask } from '../../src/rules/focus';
import { findingId, rulesOf, runRules, stdId, TEMPLATES, type Ctx } from '../../src/rules/insight';
import { check, type QRec } from '../../src/rules/quality';
import { isDue, nextGap, practice, queue, revise, strength } from '../../src/rules/revise';
import { dueState, nextDue, step } from '../../src/rules/upkeep';
import { addDays } from '../../src/rules/dates';

const rs = (n: number): number => n * 100;
describe('V3-5.2 runway', () => {
  test('V3-5.2 money divided by an average month, whole months only', () => {
    const e = [['2027-01-05', 30000, 'category_home'], ['2027-01-20', 10000, 'category_fun'], ['2027-02-03', 20000, 'category_home'], ['2027-03-02', 9999, 'category_home']].map(([date, a, c], i) => ({ id: `t${i}`, at: i, kind: 'expense', amount: rs(a as number), date: date as string, category: c as string, from: 'a' }));
    const m = monthsBefore(e as never, new Set(['category_home']), '2027-03-10', 6); expect(m).toEqual([{ month: '2027-01', total: rs(40000), essential: rs(30000) }, { month: '2027-02', total: rs(20000), essential: rs(20000) }].slice(1)); // January began late, so it is not a whole month
    expect(runway(rs(90000), rs(30000))).toBe(3); expect(runway(rs(90000), 0)).toBeNull(); expect(runway(-5, rs(1))).toBe(0); expect(sayMonths(14.6)).toBe('1 year 2 months'); expect(sayMonths(0.5)).toBe('15 days'); expect(mean([])).toBeNull(); expect(median([5, 1, 9])).toBe(5); expect(median([1, 2, 3, 4])).toBe(3);
  });
});
describe('V3-5.3 goal projections', () => {
  test('V3-5.3 time to finish, and what the date needs', () => {
    expect(project(rs(18000), rs(40000), rs(3000), '2027-10-01', '2027-02-10')).toMatchObject({ left: rs(22000), months: 8, done: '2027-10-10', needed: rs(2750), onTrack: true, short: 0 });
    expect(project(0, rs(12000), rs(500), '2027-08-10', '2027-02-10')).toMatchObject({ months: 24, needed: rs(2000), short: rs(1500), onTrack: false });
    expect(project(rs(5), rs(5), 0, undefined, '2027-02-10')).toMatchObject({ left: 0, months: 0, onTrack: true }); expect(project(0, rs(100), 0, undefined, '2027-02-10')).toMatchObject({ months: null, done: null, needed: null, onTrack: null });
    expect(pace([{ day: '2027-01-10', amount: rs(3000) }, { day: '2027-02-09', amount: rs(3000) }], '2027-02-10')).toBe(Math.round(rs(6000) / (31 / 30.4375)));
  });
});
describe('V3-5.8 what if', () => {
  test('V3-5.8 saving more, spending more, a loan, a target', () => {
    const base = { income: rs(60000), spending: rs(40000), start: rs(10000), months: 12 };
    expect(whatIf(base).balance.at(-1)).toBe(rs(250000)); expect(whatIf({ ...base, save: rs(15000) }).balance.at(-1)).toBe(rs(430000)); expect(whatIf({ ...base, spendingChange: 10 }).kept).toBe(rs(16000)); expect(whatIf({ ...base, incomeChange: -20 }).kept).toBe(rs(8000));
    expect(whatIf({ ...base, target: rs(90000) }).reach).toBe(4); expect(whatIf({ ...base, buy: rs(50000), buyIn: 2 }).balance.slice(0, 4)).toEqual([rs(10000), rs(30000), 0, rs(20000)]);
    expect(emi(rs(1000000), 9, 60)).toBe(2075836); expect(emi(rs(12000), 0, 12)).toBe(rs(1000)); const car = whatIf({ ...base, start: rs(300000), buy: rs(1000000), down: rs(200000), loanMonths: 60, rate: 9, buyIn: 0 }); expect(car.balance[0]).toBe(rs(100000)); expect(car.emi).toBe(1660668); expect(car.balance[1]).toBe(rs(100000) + rs(20000) - 1660668);
  });
});
test('V3-5.9 foreign money becomes whole paise', () => { expect(toRupees({ amount: 1250, rate: 83.4567 })).toBe(104321); expect(toRupees({ amount: 100000, rate: 0.55 })).toBe(55000); });
test('V3-5.7 commitments over a year', () => {
  const b = (id: string, amount: number, freq: string, o = {}): R<never> => ({ id, day: null, createdAt: 0, data: { name: id, amount: rs(amount), rule: { freq, dayOfMonth: 20 }, start: '2027-01-20', ...o } as never });
  expect(yearly({ amount: rs(100), rule: { freq: 'weekly' } })).toBe(521429); expect(commitments([b('music', 119, 'monthly', { subscription: true }), b('insurance', 24000, 'yearly', { kind: 'insurance' }), b('old', 1, 'monthly', { archived: true })], '2027-02-10').map(c => [c.id, c.yearly, c.next, c.kind])).toEqual([['insurance', rs(24000), '2028-01-20', 'insurance'], ['music', rs(1428), '2027-02-20', 'subscription']]);
});
describe('V3-9.5 revision', () => {
  const c: CardData = { front: 'a', kind: 'word' };
  test('V3-9.5 gaps grow, a miss starts again', () => {
    let x = revise(c, 3, '2027-02-10'); expect(x).toMatchObject({ gap: 2, due: '2027-02-12', reps: 1, log: { '2027-02-10': 3 } }); x = revise(x, 3, '2027-02-12'); expect(x.gap).toBe(5); x = revise(x, 4, '2027-02-17'); expect(x.gap).toBe(16); expect(x.ease).toBe(2.6); x = revise(x, 1, '2027-03-05'); expect(x).toMatchObject({ gap: 1, reps: 0, lapses: 1, due: '2027-03-06' });
    expect(nextGap({ gap: 300, ease: 3, reps: 9 }, 4)).toBe(365); expect(nextGap({ gap: 10, ease: 2, reps: 3 }, 2)).toBe(12); expect(nextGap({ gap: 10, ease: 2, reps: 3 }, 2, { hard: 1.5, good: 2.5, easy: 1.3 })).toBe(15);
    expect(isDue(c, '2027-02-10')).toBe(true); expect(isDue({ ...c, paused: true }, '2027-02-10')).toBe(false); expect(strength(c)).toBe('new'); expect(strength({ gap: 30, log: { a: 3 } })).toBe('known');
    const q = queue([{ id: '1', data: { ...c, due: '2027-02-08' } }, { id: '2', data: { ...c, due: '2027-02-12' } }, { id: '3', data: c }], '2027-02-10'); expect(q.due.map(x => x.id)).toEqual(['1', '3']); expect(q.late).toBe(1); expect(q.soon.map(x => x.id)).toEqual(['2']); expect(practice([{ data: x }]).get('2027-03-05')).toEqual({ n: 1, knew: 0 });
  });
  test('V3-9.5 the log never grows past its limit', () => { let x = c; for (let i = 0; i < 80; i++) x = revise(x, 3, addDays('2027-01-01', i)); expect(Object.keys(x.log!)).toHaveLength(60); });
});
test('V3-7.3 V3-6.4 the next service or check-up', () => {
  expect(step('2027-01-31', 1, 'months')).toBe('2027-02-28'); expect(nextDue({ every: 6, unit: 'months', start: '2027-07-05' })).toBe('2027-07-05'); expect(nextDue({ every: 6, unit: 'months', start: '2027-07-05', log: { a: { date: '2027-08-01' }, b: { date: '2027-07-06' } } })).toBe('2028-02-01'); expect(dueState('2027-02-09', '2027-02-10')).toBe('late'); expect(dueState('2027-03-01', '2027-02-10')).toBe('soon'); expect(dueState('2027-06-01', '2027-02-10')).toBe('later');
});

// ---------- rules ----------
const T = '2027-02-18', empty: Book = { accounts: [], txns: [], bills: [], plans: [], goals: [], allocations: [], debts: [], assets: [], valuations: [] }; // a Thursday
const txn = (id: string, day: string, amount: number, o: Partial<TxnData> = {}): R<TxnData> => ({ id, day, createdAt: 1, data: { kind: 'expense', amount: rs(amount), from: 'a', category: 'category_food', note: 'food', ...o } });
const cats = ['food', 'home', 'fun'].map(n => ({ id: `category_${n}`, data: { name: n[0]!.toUpperCase() + n.slice(1) } }));
const ctx = (o: Partial<Ctx> & { txns?: R<TxnData>[] } = {}): Ctx => { const { txns = [], ...rest } = o, book = { ...empty, ...o.book, txns }; return { today: T, money: entries(book), cats, budgets: [], checks: [], days: new Map(), sessions: [], habits: [], habitDays: () => new Set(), plan: { tasks: [], series: [], appointments: [] }, tasks: [], projects: [], documents: [], items: [], upkeep: [], medicines: [], cards: [], paths: [], trips: [], measures: [], ...rest, book }; };
const run = (id: string, c: Ctx, w?: Record<string, number>) => runRules(rulesOf(w ? [{ id: stdId(id), data: { template: id, on: true, with: w } }] : []).filter(r => r.template.id === id), c);
describe('V3-4.1 V3-4.4 V3-4.5 rules', () => {
  test('V3-4.5 every rule is complete, says nothing without records, and names no unknown', () => {
    expect(new Set(TEMPLATES.map(t => t.id)).size).toBe(TEMPLATES.length); expect(runRules(rulesOf([]), ctx())).toEqual([]);
    for (const t of TEMPLATES) { expect(t.name && t.when && t.explain && t.why, t.id).toBeTruthy(); for (const p of t.params) expect(p.first >= p.min && p.first <= p.max, `${t.id} ${p.key}`).toBe(true); }
  });
  test('V3-4.5 a changed rule, one switched off, an own one, a broken number', () => {
    const l = rulesOf([{ id: stdId('spend-month'), data: { template: 'spend-month', on: false } }, { id: 'rule_x', data: { template: 'duplicate', name: 'Mine', on: true, with: { days: 99, least: Number.NaN } } }, { id: 'rule_y', data: { template: 'gone', on: true } }]);
    expect(l).toHaveLength(TEMPLATES.length + 1); expect(l.find(r => r.template.id === 'spend-month')!.on).toBe(false); expect(l.at(-1)).toMatchObject({ name: 'Mine', own: true, with: { days: 7, least: 10000 } });
  });
  test('V3-4.1 spending against the same days last month, with its sum', () => {
    const [f] = run('spend-month', ctx({ txns: [txn('1', '2027-01-03', 1000), txn('2', '2027-01-25', 9000), txn('3', '2027-02-02', 1180)] })); expect(f).toMatchObject({ title: 'Spending this month is 18% higher than last month', calc: '₹1,180 ÷ ₹1,000 − 1 = 18%', period: '1 Feb to 18 Feb 2027, against 1 Jan to 18 Jan 2027' }); expect(f!.refs).toEqual([{ type: 'txn', id: '3' }]); expect(f!.why).toBeTruthy();
    expect(run('spend-month', ctx({ txns: [txn('1', '2027-01-03', 1000), txn('3', '2027-02-02', 1180)] }), { percent: 20 })).toEqual([]); expect(run('spend-month', ctx({ txns: [txn('3', '2027-02-02', 1180)] }))).toEqual([]);
  });
  test('V3-4.4 potential duplicates, but not a daily ride', () => {
    expect(run('duplicate', ctx({ txns: [txn('1', '2027-02-10', 860, { note: 'Dinner' }), txn('2', '2027-02-11', 860, { note: 'dinner ' })] })).map(f => [f.title, f.refs.length])).toEqual([['Potential duplicate: dinner, ₹860', 2]]);
    expect(run('duplicate', ctx({ txns: ['08', '09', '10', '11'].map(d => txn(d, `2027-02-${d}`, 120, { note: 'Auto' })) }))).toEqual([]); expect(run('duplicate', ctx({ txns: [txn('1', '2027-02-10', 860), txn('2', '2027-02-14', 860)] }))).toEqual([]);
  });
  test('V3-4.4 an unusual expense, an unusual category, a balance that is off', () => {
    const old = Array.from({ length: 8 }, (_, i) => txn(`o${i}`, `2027-01-0${i + 1}`, 400)); expect(run('unusual-expense', ctx({ txns: [...old, txn('big', '2027-02-15', 4000)] }))[0]!.detail).toBe('10 times the usual size in Food.'); expect(run('unusual-expense', ctx({ txns: [...old.slice(1), txn('big', '2027-02-15', 4000)] }))).toEqual([]);
    expect(run('category-unusual', ctx({ txns: [...old, txn('big', '2027-02-15', 6400)] }))[0]).toMatchObject({ title: 'Unusual change in Food', calc: '₹6,400 ÷ ₹3,200 − 1 = 100%' });
    expect(run('balance-off', ctx({ checks: [{ id: 'k', day: '2027-02-14', createdAt: 0, data: { entries: [{ account: 'a', expected: rs(1000), actual: rs(400) }] } }] }))[0]!.detail).toContain('₹600 less');
  });
  test('V3-4.4 missing payment, renewal, budget, bill soon', () => {
    const bill = (id: string, dom: number, o = {}) => ({ id, day: null, createdAt: 0, data: { name: id, amount: rs(500), rule: { freq: 'monthly' as const, dayOfMonth: dom }, start: `2027-02-${dom}`, ...o } }), c = ctx({ book: { ...empty, bills: [bill('Rent', 12), bill('Music', 24, { subscription: true })] } }); expect(run('missing-bill', c).map(f => f.title)).toEqual(['No payment seen for Rent']); expect(run('renewal', c).map(f => f.title)).toEqual(['Music renews in 6 days']); expect(run('bill-soon', c).map(f => f.title)).toEqual(['Music is due in 6 days']);
    expect(run('budget', ctx({ budgets: [{ id: 'b', day: null, createdAt: 0, data: { category: 'category_food', month: '2027-02', limit: rs(1000) } }], txns: [txn('1', '2027-02-02', 950)] }))[0]!.title).toBe('Food: 95% of the budget is used');
  });
  test('V3-4.1 a savings goal behind its plan', () => {
    const g = { id: 'g', day: null, createdAt: Date.parse('2027-01-01'), data: { name: 'Trip', target: rs(12000), date: '2027-08-18' } }, a = (day: string, n: number) => ({ id: day, day, createdAt: 0, data: { goalId: 'g', kind: 'setAside', amount: rs(n) } }); expect(run('goal-behind', ctx({ book: { ...empty, goals: [g], allocations: [a('2027-01-18', 500)] } }))[0]!.title).toBe('Trip is behind its plan'); expect(run('goal-behind', ctx({ book: { ...empty, goals: [g], allocations: [a('2027-01-18', 5000)] } }))).toEqual([]);
  });
  test('V3-4.1 sleep and workouts: only with enough nights, and never as a cause', () => {
    const days = new Map<string, DayData>(Array.from({ length: 28 }, (_, i) => [addDays(T, -i), { sleep: { minutes: i < 7 ? 360 : 420 } }])); expect(run('sleep-week', ctx({ days }))[0]!.title).toBe('You slept 1 h less a night than usual'); expect(run('sleep-week', ctx({ days: new Map([...days].slice(0, 12)) }))).toEqual([]);
    const s = (day: string, h: string) => ({ id: day + h, day, at: new Date(`${day}T${h}:00`).getTime(), items: [] }), late = Array.from({ length: 6 }, (_, i) => s(addDays(T, -2 - i * 3), '21:30')), slept = new Map<string, DayData>(Array.from({ length: 30 }, (_, i) => [addDays(T, -i), { sleep: { minutes: late.some(x => addDays(x.day, 1) === addDays(T, -i)) ? 360 : 430 } }])); const f = run('sleep-late', ctx({ days: slept, sessions: late }))[0]!; expect(f.title).toContain('shorter on nights after late workouts'); expect(f.detail).toContain('not a cause');
    expect(run('workouts-week', ctx({ sessions: [s('2027-02-15', '07:00'), s('2027-02-16', '07:00'), s('2027-02-17', '07:00'), s('2027-02-09', '07:00')] }))[0]!.title).toBe('Workouts on 3 days this week, 1 last week');
  });
  test('V3-4.4 habits: slipping, and the same weekday missed', () => {
    const h: { id: string; data: HabitData }[] = [{ id: 'h', data: { name: 'Read', area: 'mind', cadence: 'daily', target: 1, start: '2027-01-01' } }], but = (f: (i: number) => boolean) => new Set(Array.from({ length: 40 }, (_, i) => addDays(T, -i)).filter((_, i) => f(i))); expect(run('habit-low', ctx({ habits: h, habitDays: () => but(i => i % 3 === 0) }))[0]!.title).toMatch(/^Read: done \d of 14 times/);
    const sat = but(() => true); for (const d of [...sat]) if (new Date(`${d}T00:00Z`).getUTCDay() === 6) sat.delete(d); expect(run('habit-weekday', ctx({ habits: h, habitDays: () => sat })).map(f => f.title)).toEqual(['Read is missed on Saturdays']);
  });
  test('V3-4.4 postponed tasks, overdue work, measurements, expiry, care, cards, paths', () => {
    const task = (id: string, d: Partial<TaskData>) => ({ id, data: { title: id, status: 'open', ...d } }); expect(run('postponed', ctx({ tasks: [task('Call', { moved: 3 }), task('Old', { moved: 9, status: 'done' })] })).map(f => f.title)).toEqual(['You have postponed "Call" 3 times']);
    expect(run('overdue-project', ctx({ tasks: [task('Paint', { projectId: 'p', date: '2027-02-10' })], projects: [{ id: 'p', data: { title: 'Kitchen', kind: 'home', status: 'active' } }] }))[0]!.title).toBe('Kitchen: 1 task overdue');
    expect(run('measure-jump', ctx({ days: new Map([70, 70, 70.4, 70, 77].map((k, i) => [addDays(T, -8 + i * 2), { weightG: k * 1000 }])) }))[0]!.title).toBe('Weight: unusual change detected');
    expect(run('expiry', ctx({ documents: [{ id: 'd', data: { name: 'Passport', kind: 'travel', expiry: '2027-03-01' } }], items: [{ id: 'i', data: { name: 'Fridge', warrantyTo: '2027-02-20' } }] })).map(f => f.title)).toEqual(['Passport expires in 11 days', 'The warranty of Fridge expires in 2 days']);
    expect(run('upkeep', ctx({ upkeep: [{ id: 'u', data: { name: 'Dentist', kind: 'care', every: 6, unit: 'months', start: '2027-02-17' } }] }))[0]!.title).toBe('Dentist was due yesterday'); expect(run('revise', ctx({ cards: Array.from({ length: 20 }, (_, i) => ({ id: `${i}`, data: { front: 'x', kind: 'word', due: '2027-02-10' } })) }))[0]!.detail).toBe('20 from earlier days.');
    expect(run('path-still', ctx({ paths: [{ id: 'l', editedAt: '2027-01-20', data: { name: 'Kana', status: 'active', modules: [{ id: 'm', name: 'A', lessons: [{ id: '1', text: 'x' }] }] } }] }))[0]!.title).toBe('Kana: nothing for 29 days'); expect(findingId('a', 'b')).toBe(findingId('a', 'b')); expect(findingId('a', 'b')).not.toBe(findingId('a', 'c'));
  });
});
describe('V3-4.2 what to focus on', () => {
  const t = (id: string, o: Partial<FocusTask> = {}): FocusTask => ({ key: id, id, title: id, day: T, high: false, ...o }), base: FocusInput = { today: T, now: '09:00', tasks: [], appointments: [], projects: new Map(), goals: new Map(), open: new Set(), put: new Set() };
  test('V3-4.2 late, important and due work first, each with its reasons', () => {
    const l = focus({ ...base, tasks: [t('plain'), t('late', { day: '2027-02-15' }), t('star', { high: true }), t('blocked', { high: true, data: { title: 'x', needs: ['plain'] } }), t('someday', { day: null })], open: new Set(['plain']) }); expect(l.map(f => f.task.id)).toEqual(['star', 'late', 'plain', 'blocked']); expect(l[1]!.reasons).toEqual(['3 days late']);
    const p = focus({ ...base, topGoal: 'g', goals: new Map([['g', { title: 'Home', area: 'x', status: 'active', method: 'milestones' }]]), projects: new Map([['p', { title: 'Kitchen', kind: 'home', status: 'active', deadline: '2027-02-20', goalId: 'g' }]]), tasks: [t('tile', { projectId: 'p' })] }); expect(p[0]!.reasons).toEqual(['planned for today', 'Kitchen is due in 2 days', 'moves your top goal']);
  });
  test('V3-4.2 the time that is left, and energy', () => { expect(freeMinutes('18:00', [{ time: '19:00', duration: 60 }, { time: '19:30', duration: 60 }])).toBe(90); expect(freeMinutes('22:00', [])).toBe(0); expect(focus({ ...base, now: '20:30', tasks: [t('long', { duration: 120 })] })[0]!.fits).toBe(false); expect(focus({ ...base, energy: 1, tasks: [t('short', { duration: 20 })] })[0]!.reasons).toContain('short, for a day with little energy'); expect(focus({ ...base, tasks: [t('gone')], put: new Set(['gone']) })).toEqual([]); });
});
test('V3-14.2 doubles, broken links, dates, categories, papers without a file', () => {
  const r = (type: QRec['type'], id: string, data: object, createdAt = 0): QRec => ({ type, id, data: data as never, createdAt, day: null }), l = check([r('contact', 'c1', { name: 'Asha' }), r('contact', 'c2', { name: ' asha' }, 1), r('task', 't', { title: 'x', projectId: 'gone' }), r('txn', 'e', { kind: 'expense', amount: 1, from: 'a', category: 'category_food' }), r('txn', 'f', { kind: 'expense', amount: 1, from: 'a' }), r('account', 'a', { name: 'Bank', type: 'bank' }), r('trip', 'v', { name: 'Hills', start: '2027-03-05', end: '2027-03-01' }), r('document', 'd', { name: 'Lease', kind: 'home' })], T, new Set(['category_food']));
  expect(l.map(i => [i.kind, i.rec.id])).toEqual([['broken', 't'], ['category', 'f'], ['dates', 'v'], ['lonely', 'd'], ['twin', 'c2']]); expect(l[0]!.can).toEqual({ drop: 'projectId' }); expect(l.at(-1)!.other).toBe('c1');
});
