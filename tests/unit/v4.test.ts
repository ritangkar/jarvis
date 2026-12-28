import { expect, test } from 'vitest';
import { ALL_PAGES, KEYS, MODULES, pageName, placeOf } from '../../src/app/map';
import { greeting, marks, nextUp, running, type Mark } from '../../src/rules/strip';
const m = (at: number, len: number, done = false, kind: Mark['kind'] = 'plan'): Mark => ({ kind, at, len, done, label: `at ${at}` });
test('V4-6 the map: seven areas, every address once, every key once', () => {
  expect(MODULES.map(x => x.name)).toEqual(['Today', 'Money', 'Body', 'Mind', 'Work', 'Life', 'Insights']); const paths = ALL_PAGES.map(p => p.page[0]); expect(new Set(paths).size).toBe(paths.length); expect(new Set(KEYS.map(k => k[0])).size).toBe(KEYS.length); for (const [, p] of KEYS) if (p !== 'settings') expect(placeOf(p), p).not.toBeNull();
});
test('V4-6 a record belongs to the page above it; an unknown address to none', () => {
  expect(placeOf('money/goals/savingsgoal_1')?.page[1]).toBe('Savings goals'); expect(placeOf('money/entry/txn_1')?.page[1]).toBe('Transactions'); expect(placeOf('travel/trip_1/plan')?.module.name).toBe('Life'); expect(placeOf('day/2027-02-09')?.module.name).toBe('Today'); expect(placeOf('')?.page[1]).toBe('Today'); expect(placeOf('settings')).toBeNull(); expect(placeOf('nothing/here')).toBeNull(); expect(pageName('money')).toBe('Money'); expect(pageName('money/worth')).toBe('Net worth'); expect(pageName('bin')).toBe('');
});
test('V4-7 what is on now and what comes next', () => {
  const l = [m(540, 60, true), m(600, 30), m(640, 0, true, 'pay'), m(700, 45)]; expect(running(l, 610)?.at).toBe(600); expect(running(l, 635)).toBeNull(); expect(nextUp(l, 610)).toEqual({ mark: l[3], inMin: 90 }); expect(nextUp(l, 720)).toBeNull();
  expect([200, 480, 800, 1100].map(greeting)).toEqual(['Good night', 'Good morning', 'Good afternoon', 'Good evening']);
});
test('V4-7 a mark knows the record it stands for, and an appointment from a task', () => {
  const at = new Date(2027, 1, 10, 9, 0).getTime(), l = marks({ day: '2027-02-10', today: '2027-02-10', now: 600, items: [{ id: 'series_1', occ: '2027-02-10', kind: 'series', title: 'Run', time: '07:00', done: false, steps: [] }, { id: 'appointment_1', kind: 'appointment', title: 'Dentist', time: '16:00', done: false, steps: [] }] as never, money: [{ date: '2027-02-10', at, amount: 100, name: 'Tea', id: 'txn_1' }] });
  expect(l.map(x => [x.id, x.occ, x.appt])).toEqual([['series_1', '2027-02-10', undefined], ['txn_1', undefined, undefined], ['appointment_1', undefined, true]]);
});
