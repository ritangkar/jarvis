import { describe, expect, test } from 'vitest';
import * as P from '../../src/rules/plan';
import { bestStreak, dueToday, sayStreak } from '../../src/rules/streaks';
import { dayHeadline, type DayFacts } from '../../src/rules/headline';
import { dismiss, snooze, visiblePrompts } from '../../src/rules/prompts';
import type { PromptMap } from '../../src/data/shapes';
import type { TaskSeriesData } from '../../src/data/schema.gen';
import { addDays } from '../../src/rules/dates';

const T = '2027-02-10', s = (d: Partial<TaskSeriesData>): P.Of<TaskSeriesData> => ({ id: 's', data: { title: 'Plants', rule: { freq: 'daily' }, start: '2027-01-01', ...d } }), none = { tasks: [], appointments: [], series: [] };
const days = (x: P.Of<TaskSeriesData>, from: string, n: number) => Array.from({ length: n }, (_, i) => addDays(from, i)).filter(d => P.occursOn(x.data, d));
describe('FR-DAY-07 repeating tasks', () => {
  test('daily, chosen days, monthly at month ends, quarterly, yearly, start and end', () => {
    expect(days(s({ start: '2027-02-03', end: '2027-02-05' }), '2027-02-01', 9)).toEqual(['2027-02-03', '2027-02-04', '2027-02-05']);
    expect(days(s({ rule: { freq: 'weekly', days: [0, 3] } }), '2027-02-08', 14)).toEqual(['2027-02-08', '2027-02-11', '2027-02-15', '2027-02-18']);
    expect(days(s({ rule: { freq: 'weekly' }, start: '2027-01-08' }), '2027-02-08', 7)).toEqual(['2027-02-12']);
    expect(days(s({ rule: { freq: 'monthly', dayOfMonth: 31 } }), '2027-01-01', 121)).toEqual(['2027-01-31', '2027-02-28', '2027-03-31', '2027-04-30']);
    expect(days(s({ rule: { freq: 'quarterly', dayOfMonth: 30 }, start: '2026-11-30' }), '2027-01-01', 200)).toEqual(['2027-02-28', '2027-05-30']);
    expect(days(s({ rule: { freq: 'yearly' }, start: '2028-02-29' }), '2028-01-01', 800)).toEqual(['2028-02-29', '2029-02-28', '2030-02-28']);
    expect([P.nextOccurrence(s({ rule: { freq: 'monthly', dayOfMonth: 5 } }).data, T), P.nextOccurrence(s({ end: '2027-02-01' }).data, T), P.nextOccurrence(s({ start: '2027-03-01' }).data, T)]).toEqual(['2027-03-05', null, '2027-03-01']);
  });
  test('said in words', () => {
    expect([{ freq: 'daily' }, { freq: 'weekly', days: [4, 0] }, { freq: 'weekly', days: [0, 1, 2, 3, 4] }, { freq: 'weekly', days: [0, 1, 2, 3, 4, 5, 6] }, { freq: 'weekly' }, { freq: 'monthly', dayOfMonth: 1 }, { freq: 'monthly', dayOfMonth: 31 }, { freq: 'quarterly', dayOfMonth: 12 }, { freq: 'yearly', dayOfMonth: 23 }].map(r => P.sayRule(r as never, T)))
      .toEqual(['Every day', 'Every Monday and Friday', 'Every weekday', 'Every day', 'Every Wednesday', 'Every month on the 1st', 'Every month on the 31st, or the last day', 'Every three months on the 12th', 'Every year on the 23rd']);
  });
  test('1. finishing one leaves the others; moved, skipped and changed ones show where they belong', () => {
    const x = s({ steps: [{ id: 'a', text: 'Pots', done: true }], exceptions: { [T]: { status: 'done' }, '2027-02-11': { movedTo: '2027-02-13' }, '2027-02-12': { status: 'skipped' }, '2027-02-14': { override: { title: 'Plants and pots', time: '09:00' } } } });
    const on = (d: string) => P.itemsOn(d, { ...none, series: [x] }).map(i => [i.occ, i.done, i.title, i.time]);
    expect(on(T)).toEqual([[T, true, 'Plants', undefined]]); expect(on('2027-02-11')).toEqual([]); expect(on('2027-02-12')).toEqual([]);
    expect(on('2027-02-13').map(r => r[0])).toEqual(['2027-02-11', '2027-02-13']); expect(on('2027-02-14')).toEqual([['2027-02-14', false, 'Plants and pots', '09:00']]); expect(on('2027-02-15')).toEqual([['2027-02-15', false, 'Plants', undefined]]);
    expect(P.itemsOn('2027-02-15', { ...none, series: [x] })[0]!.steps).toEqual([{ id: 'a', text: 'Pots', done: false }]);
  });
  test('2. only the newest missed one is asked about', () => {
    const left = (e: TaskSeriesData['exceptions'], d: Partial<TaskSeriesData> = {}) => P.leftovers(T, { tasks: [], series: [s({ exceptions: e, ...d })] }).map(i => [i.occ, i.day]);
    expect(left({})).toEqual([['2027-02-09', '2027-02-09']]); expect(left({ '2027-02-09': { status: 'done' } })).toEqual([]); expect(left({ '2027-02-09': { status: 'dropped' } })).toEqual([]);
    expect(left({ '2027-02-09': { movedTo: '2027-02-12' }, '2027-02-08': { status: 'done' } })).toEqual([]); expect(left({ '2027-02-05': { movedTo: '2027-02-09' }, '2027-02-09': { status: 'done' } })).toHaveLength(1);
    expect(left({}, { start: T })).toEqual([]); expect(left({}, { rule: { freq: 'monthly', dayOfMonth: 3 } })).toEqual([['2027-02-03', '2027-02-03']]);
  });
  test('3. "all future" ends the old one and keeps later changes; the past stays', () => {
    const old = s({ exceptions: { '2027-02-01': { status: 'done' }, '2027-02-12': { status: 'skipped' } } }).data, { old: a, next: b } = P.splitSeries(old, T, { title: 'Water plants' });
    expect([a!.end, a!.exceptions, a!.title]).toEqual(['2027-02-09', { '2027-02-01': { status: 'done' } }, 'Plants']); expect([b.start, b.end, b.exceptions, b.title]).toEqual([T, undefined, { '2027-02-12': { status: 'skipped' } }, 'Water plants']);
    const first = P.splitSeries(old, '2027-01-01', { rule: { freq: 'weekly', days: [0] } }); expect([first.old, first.next.start]).toEqual([null, '2027-01-01']); expect(first.next.exceptions).toEqual({ '2027-02-01': { status: 'done' } }); // 1 February is a Monday, the 12th is not
  });
});
describe('FR-DAY-04 FR-DAY-06 FR-DAY-10 lists of the day', () => {
  const t = (id: string, d: object, createdAt = 1) => ({ id, createdAt, data: { title: id, ...d } });
  test('leftovers are open tasks before today; undated ones never are; appointments never are', () => {
    const tasks = [t('a', { date: '2027-02-09' }), t('b', { date: '2027-02-09', status: 'done' }), t('c', {}), t('d', { date: T }), t('e', { date: '2027-01-02' }), t('f', { date: '2027-02-01', status: 'dropped' })];
    expect(P.leftovers(T, { tasks, series: [] }).map(i => i.id)).toEqual(['a', 'e']); expect(P.backlog([...tasks, t('g', { priority: 1 }), t('h', {}, 5)]).map(i => i.id)).toEqual(['g', 'h', 'c']);
  });
  test('by time, then priority; parts follow the time', () => {
    const items = P.itemsOn(T, { ...none, tasks: [t('late', { date: T, time: '18:00' }), t('plain', { date: T }), t('high', { date: T, priority: 1, part: 'morning' })], appointments: [{ id: 'ap', data: { title: 'Dentist', date: T, time: '09:30' } }] });
    expect(items.map(i => [i.id, P.partOfItem(i)])).toEqual([['ap', 'morning'], ['late', 'evening'], ['high', 'morning'], ['plain', null]]);
  });
});
describe('FR-DAY-11 FR-DAY-14 timeline and month', () => {
  test('overlapping blocks stand side by side, later ones start again', () => {
    const b = P.placeBlocks([{ time: '09:00', duration: 60 }, { time: '09:30', duration: 60 }, { time: '10:00', duration: 30 }, { time: '12:00' }, {}]);
    expect(b.map(x => [x.top, x.height, x.col, x.cols])).toEqual([[540, 60, 0, 2], [570, 60, 1, 2], [600, 30, 0, 2], [720, 30, 0, 1]]);
  });
  test('moves stay inside the day; month grids hold whole weeks', () => {
    expect([P.shiftTime('09:00', -15), P.shiftTime('00:05', -15), P.shiftTime('23:40', 30)]).toEqual(['08:45', '00:00', '23:45']);
    const g = P.monthGrid('2027-02'); expect([g.length, g[0], g[27]]).toEqual([28, '2027-02-01', '2027-02-28']); expect(P.monthGrid('2027-05').length).toBe(42);
  });
});
describe('FR-HAB-01 FR-HAB-02 FR-HAB-03 habits', () => {
  const daily = { cadence: 'daily', start: '2027-02-01' }, three = { cadence: 'weekly', target: 3, start: '2027-01-01' }, d = (...x: number[]) => new Set(x.map(n => `2027-02-${String(n).padStart(2, '0')}`));
  test('due today', () => {
    expect([dueToday(daily, d(), T), dueToday({ ...daily, pauses: [{ from: '2027-02-09', to: null }] }, d(), T), dueToday({ ...daily, start: '2027-03-01' }, d(), T), dueToday(three, d(8, 9), T), dueToday(three, new Set([...d(8, 9), '2027-02-11']), T), dueToday(three, d(8, 9, 10), T)]).toEqual([true, false, false, true, false, true]);
  });
  test('best streak and the words under a name', () => {
    expect(bestStreak(daily, d(1, 2, 3, 4, 6, 7, 9), T)).toEqual({ n: 4, unit: 'day' }); expect(bestStreak({ ...daily, pauses: [{ from: '2027-02-05', to: '2027-02-05' }] }, d(1, 2, 3, 4, 6, 7, 9), T).n).toBe(6); expect(bestStreak(daily, d(8, 9), T).n).toBe(2); expect(bestStreak(daily, d(), T).n).toBe(0);
    const w = new Set(['2027-01-04', '2027-01-05', '2027-01-06', '2027-01-11', '2027-01-12', '2027-01-13', '2027-01-25', '2027-01-26', '2027-01-27', ...d(8, 9)]); expect(bestStreak(three, w, T)).toEqual({ n: 2, unit: 'week' }); expect(bestStreak({ ...three, pauses: [{ from: '2027-01-18', to: '2027-01-20' }] }, w, T).n).toBe(3);
    expect([sayStreak(daily, d(8, 9), T), sayStreak(daily, d(9), T), sayStreak(daily, d(), T), sayStreak(three, d(8, 9), T), sayStreak(three, d(1, 2, 3, 8, 9, 10), T), sayStreak({ ...daily, pauses: [{ from: T, to: null }] }, d(), T)]).toEqual(['2 days in a row', '1 day', 'Daily', '2 of 3 this week', '3 of 3 this week · 2 weeks in a row', 'Paused']);
  });
});
describe('FR-DAY-02 headline: every row of the rules', () => {
  const base: DayFacts = { money: null, overdueBills: [], now: '10:00', appointments: [], tasksLeft: 0, tasksAll: 0, habitsLeft: 0, anything: true }, h = (f: Partial<DayFacts>) => { const x = dayHeadline({ ...base, ...f }); return [x.main, x.second]; };
  const parts = {} as never, ok = { state: 'ok', safe: 150000, allowance: 200000, parts } as const;
  test.each([
    ['1 short', { money: { state: 'short', short: 240000, before: '2027-02-01', parts }, tasksLeft: 3, tasksAll: 4 }, ["You're ₹2,400 short before 1 February.", 'Three tasks left.']],
    ['2 income', { money: { state: 'incomeDue', expected: T }, tasksLeft: 1, tasksAll: 1 }, ['Has your income arrived?', 'One task left.']],
    ['3 one bill', { money: ok, overdueBills: [{ name: 'Rent', due: '2027-02-05' }] }, ['Rent was due 5 February.', 'Nothing planned yet.']], ['3 more bills', { overdueBills: [{ name: 'a', due: T }, { name: 'b', due: T }] }, ['Two bills are overdue.', 'Nothing planned yet.']],
    ['4 over', { money: { state: 'over', over: 30000, allowance: 1, parts } }, ["₹300 over today's allowance.", 'Nothing planned yet.']],
    ['5 soon', { money: ok, appointments: [{ title: 'Dentist', time: '11:00' }, { title: 'Late', time: '11:01' }] }, ['Dentist at 11 am.', 'You can spend ₹1,500 today.']], ['5 past', { appointments: [{ title: 'Gone', time: '09:59' }] }, ['Nothing planned yet.', undefined]],
    ['6 ok, 7 left', { money: ok, tasksLeft: 12, tasksAll: 12 }, ['You can spend ₹1,500 today.', '12 tasks left.']], ['8 all done', { tasksAll: 2 }, ['Everything on your list is done.', undefined]],
    ['9 evening', { now: '17:00', habitsLeft: 2, tasksAll: 1 }, ['Everything on your list is done.', 'Two habits to go.']], ['9 not before', { now: '16:59', habitsLeft: 2 }, ['Nothing planned yet.', undefined]], ['9 first', { now: '20:00', habitsLeft: 1 }, ['One habit to go.', 'Nothing planned yet.']],
    ['11 new', { anything: false }, ['Welcome to Jarvis.', 'Start with one thing.']], ['missing money', { money: { state: 'missing', what: 'account' }, tasksLeft: 1, tasksAll: 1 }, ['One task left.', undefined]],
  ] as [string, Partial<DayFacts>, (string | undefined)[]][])('%s', (_n, f, want) => { expect(h(f)).toEqual(want); expect(h(f)).toEqual(h(f)); });
});
test('FR-DAY-15 prompts: order, snooze, dismiss, and a tidy memory', () => {
  const all = [{ key: 'letter', order: 12 }, { key: 'bill:b', order: 2, date: '2027-02-05' }, { key: 'bill:a', order: 2, date: '2027-02-01' }, { key: 'sync', order: 1 }], keys = (st: PromptMap, t = T) => visiblePrompts(all, st, t).map(p => p.key);
  expect(keys({})).toEqual(['sync', 'bill:a', 'bill:b', 'letter']); const z = snooze({}, 'sync', 3, T, 1), g = dismiss(z, 'letter', 2); expect(keys(g)).toEqual(['bill:a', 'bill:b']); expect(keys(g, '2027-02-13')).toEqual(['sync', 'bill:a', 'bill:b']);
  const full = Object.fromEntries(Array.from({ length: 180 }, (_, i) => [`k${i}`, { dismissed: true, at: i + 1 }])); expect(Object.keys(dismiss(full, 'new', 200))).toHaveLength(101);
});

test('FR-DAY-07 FR-DAY-10 smaller cases: skipped moves, ties, prompts without dates', () => {
  const x = s({ rule: { freq: 'monthly', dayOfMonth: 10 }, start: '2027-02-10', exceptions: { '2027-03-10': { movedTo: '2027-03-12', status: 'dropped' } } }); expect(P.itemsOn('2027-03-12', { ...none, series: [x] })).toEqual([]); expect(P.itemsOn('2027-03-10', { ...none, series: [x] })).toEqual([]);
  const two = { id: 'b', data: { title: 'B', date: T } }, one = { id: 'a', data: { title: 'A', date: T } }; expect(P.itemsOn(T, { ...none, tasks: [two, one] }).map(i => i.id)).toEqual(['a', 'b']);
  expect(P.splitSeries(s({}).data, T, {}).next.exceptions).toBeUndefined(); expect(P.placeBlocks([])).toEqual([]); expect(['1st', '2nd', '3rd', '4th', '11th', '22nd']).toEqual([1, 2, 3, 4, 11, 22].map(P.ordinal));
  expect(visiblePrompts([{ key: 'b', order: 1 }, { key: 'a', order: 1 }], { a: {} }, T).map(p => p.key)).toEqual(['a', 'b']);
});
