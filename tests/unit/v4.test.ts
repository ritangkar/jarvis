import { saves } from '../../src/rules/insight';
import { freeIn, goalState, heldIn, twinId } from '../../src/rules/book';
import { expect, test } from 'vitest';
import { ALL_PAGES, KEYS, MODULES, pageName, placeOf, backOf } from '../../src/app/map';
import { greeting, marks, nextUp, running, type Mark } from '../../src/rules/strip';
const m = (at: number, len: number, done = false, kind: Mark['kind'] = 'plan'): Mark => ({ kind, at, len, done, label: `at ${at}` });
test('V4-6 the map: seven areas, every address once, every key once', () => {
  expect(MODULES.map(x => x.name)).toEqual(['Today', 'Money', 'Body', 'Mind', 'Work', 'Life', 'Insights']); const paths = ALL_PAGES.map(p => p.page[0]); expect(new Set(paths).size).toBe(paths.length); expect(new Set(KEYS.map(k => k[0])).size).toBe(KEYS.length); for (const [, p] of KEYS) if (p !== 'settings') expect(placeOf(p), p).not.toBeNull();
});
test('V4-6 a record belongs to the page above it; an unknown address to none', () => {
  expect(placeOf('money/goals/savingsgoal_1')?.page[1]).toBe('Savings goals'); expect(placeOf('money/entry/txn_1')?.page[1]).toBe('Transactions'); expect(placeOf('travel/trip_1/plan')?.module.name).toBe('Life'); expect(placeOf('day/2027-02-09')?.module.name).toBe('Today'); expect(placeOf('')?.page[1]).toBe('Today'); expect(placeOf('settings')).toBeNull(); expect(placeOf('nothing/here')).toBeNull(); expect(pageName('money')).toBe('Money'); expect(pageName('money/worth')).toBe('Net worth'); expect(pageName('bin')).toBe('Bin'); expect(pageName('nothing/here')).toBe('');
  // One step back: a record to its list, a view to its area, an area to More; the four on the bar have no arrow.
  expect(backOf('money/entry/txn_1')?.path).toBe('money/list'); expect(backOf('money/budgets')?.path).toBe('money'); expect(backOf('money/check')?.path).toBe('money/accounts'); expect(backOf('work')?.path).toBe('more'); expect(backOf('settings/today')?.path).toBe('settings'); expect(backOf('sync')?.path).toBe('settings/device'); expect(['', 'money', 'body', 'habits'].map(backOf)).toEqual([null, null, null, null]);
});
test('V4-7 what is on now and what comes next', () => {
  const l = [m(540, 60, true), m(600, 30), m(640, 0, true, 'pay'), m(700, 45)]; expect(running(l, 610)?.at).toBe(600); expect(running(l, 635)).toBeNull(); expect(nextUp(l, 610)).toEqual({ mark: l[3], inMin: 90 }); expect(nextUp(l, 720)).toBeNull();
  expect([200, 480, 800, 1100].map(greeting)).toEqual(['Good night', 'Good morning', 'Good afternoon', 'Good evening']);
});
test('V4-7 a mark knows the record it stands for, and an appointment from a task', () => {
  const at = new Date(2027, 1, 10, 9, 0).getTime(), l = marks({ day: '2027-02-10', today: '2027-02-10', now: 600, items: [{ id: 'series_1', occ: '2027-02-10', kind: 'series', title: 'Run', time: '07:00', done: false, steps: [] }, { id: 'appointment_1', kind: 'appointment', title: 'Dentist', time: '16:00', done: false, steps: [] }] as never, money: [{ date: '2027-02-10', at, amount: 100, name: 'Tea', id: 'txn_1' }] });
  expect(l.map(x => [x.id, x.occ, x.appt])).toEqual([['series_1', '2027-02-10', undefined], ['txn_1', undefined, undefined], ['appointment_1', undefined, true]]);
});

const al = (id: string, day: string, d: object) => ({ id, day, createdAt: 1, data: { goalId: 'g', ...d } }) as never;
test('V4.1 money for a goal can stand in a fund or deposit: it counts as saved, but not as new money of this period', () => {
  const g = { id: 'g', day: null, createdAt: 1, data: { name: 'Emergency', target: 100000, planned: 20000, status: 'active' } } as never;
  const fd = al('1', '2027-02-05', { kind: 'setAside', amount: 60000, account: 'asset_fd' }), bank = al('2', '2027-02-06', { kind: 'setAside', amount: 5000, account: 'account_b' }), s = goalState(g, [fd, bank], '2027-02-01');
  expect([s.saved, s.inPeriod, s.plannedNow, s.reserved]).toEqual([65000, 5000, 20000, { asset_fd: 60000, account_b: 5000 }]); expect(saves([fd, bank], 'g')).toEqual([{ day: '2027-02-06', amount: 5000 }]);
  // Moved from the bank into the deposit: saved and the period stay the same.
  const moved = [fd, bank, al('3', '2027-02-07', { kind: 'release', amount: 5000, account: 'account_b', txnId: 't' }), al('4', '2027-02-07', { kind: 'setAside', amount: 5000, account: 'asset_fd', txnId: 't' })], m = goalState(g, moved, '2027-02-01'); expect([m.saved, m.inPeriod, m.reserved]).toEqual([65000, 5000, { asset_fd: 65000, account_b: 0 }]);
});
test('V4.1 one deposit can serve several goals, never beyond its value', () => {
  const l = [al('1', '2027-02-05', { kind: 'setAside', amount: 60000, account: 'asset_fd' }), { id: '2', day: '2027-02-05', createdAt: 1, data: { goalId: 'h', kind: 'setAside', amount: 30000, account: 'asset_fd' } } as never]; expect(heldIn(l, 'asset_fd')).toBe(90000); expect(freeIn(100000, l, 'asset_fd')).toBe(10000); expect(freeIn(80000, l, 'asset_fd')).toBe(0);
  expect([twinId('txn_swap_a1_out'), twinId('txn_swap_a1_in'), twinId('txn_a1')]).toEqual(['txn_swap_a1_in', 'txn_swap_a1_out', null]);
});
