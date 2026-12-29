import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import * as M from '../../src/rules/mind';
import * as R from '../../src/rules/review';
import { addDays } from '../../src/rules/dates';
import type { GoalData } from '../../src/data/schema.gen';

const T = '2027-02-10', g = (o: Partial<GoalData>): GoalData => ({ title: 'G', area: 'health', status: 'active', method: 'milestones', ...o });
const logs: M.GoalLogs = { weights: [{ day: '2027-02-01', grams: 79000 }, { day: '2027-02-08', grams: 77000 }], workouts: ['2027-01-30', '2027-02-02', '2027-02-09'], habitDays: id => (id === 'h' ? ['2027-02-01', '2027-02-10', '2027-02-11'] : []), saved: (id, on) => (id === 's' ? { saved: on >= '2027-02-05' ? 300 : 100, target: 1000 } : null) };
describe('FR-MND-02 progress by method, on any day', () => {
  test.each([
    ['savings', g({ method: 'savings', metric: { savingsGoalId: 's' } }), T, 0.3], ['savings earlier', g({ method: 'savings', metric: { savingsGoalId: 's' } }), '2027-02-04', 0.1], ['savings goal gone', g({ method: 'savings', metric: { savingsGoalId: 'x' } }), T, null], ['savings not chosen', g({ method: 'savings' }), T, null],
    ['weight', g({ method: 'weight', metric: { startValue: 80000, targetValue: 74000 } }), T, 0.5], ['weight before any', g({ method: 'weight', metric: { startValue: 80000, targetValue: 74000 } }), '2027-01-01', null], ['weight not set', g({ method: 'weight' }), T, null],
    ['workouts since the start', g({ method: 'count', metric: { count: 'workouts', targetValue: 4, start: '2027-02-01' } }), T, 0.5], ['workouts without a number', g({ method: 'count' }), T, null], ['a habit', g({ method: 'habit', metric: { habitId: 'h', targetValue: 10 } }), T, 0.2], ['habit without a number', g({ method: 'habit', metric: { habitId: 'h' } }), T, null], ['habit not chosen', g({ method: 'habit' }), T, null],
    ['milestones', g({ milestones: [{ id: 'a', text: 'a', done: true, date: '2027-02-09' }, { id: 'b', text: 'b' }] }), T, 0.5], ['milestones before', g({ milestones: [{ id: 'a', text: 'a', done: true, date: '2027-02-09' }, { id: 'b', text: 'b', done: true }] }), '2027-02-08', 0.5], ['no milestones', g({}), T, null],
  ] as [string, GoalData, string, number | null][])('%s', (_n, goal, on, want) => { expect(M.progressOn(goal, logs, on)).toBe(want); });
});
test('FR-MND-05 questions: two a day, always the same for a day, never the same pair two days running', () => {
  for (let i = -10; i < 400; i++) { const a = M.questionsFor(addDays('2027-01-01', i)), b = M.questionsFor(addDays('2027-01-01', i + 1)); expect(a).toHaveLength(2); expect(a[0]!.id).not.toBe(b[0]!.id); expect(M.questionsFor(addDays('2027-01-01', i))).toEqual(a); }
});
test('FR-PRF-01 FR-PRF-03 yearly dates and expiry steps', () => {
  expect([M.nextYearly('02-10', T), M.nextYearly('02-09', T), M.nextYearly('02-29', T), M.nextYearly('02-29', '2028-01-01')]).toEqual([T, '2028-02-09', '2027-02-28', '2028-02-29']); expect(['02-29', '02-30', '13-01', '1-1', '00-10'].map(M.isMonthDay)).toEqual([true, false, false, false, false]);
  const d = { name: 'x', monthDay: '02-17' }; expect(M.dateSoon({ ...d, year: 1990 }, T)).toEqual({ on: '2027-02-17', days: 7, years: 37 }); expect(M.dateSoon(d, '2027-02-09')).toBeNull(); expect(M.dateSoon({ ...d, promptDays: 30 }, '2027-01-20')).toMatchObject({ years: null });
  expect([undefined, addDays(T, 91), addDays(T, 90), addDays(T, 30), addDays(T, 7), T, addDays(T, -1)].map(x => M.expiryStep(x, T)?.step ?? null)).toEqual([null, null, 'd90', 'd30', 'd7', 'd7', 'expired']);
});
const input = (o: Partial<R.ReviewInput> = {}): R.ReviewInput => ({
  today: '2027-02-09', days: new Map([['2027-02-01', { sleep: { minutes: 420 }, mood: 4, habits: { h: true }, water: { a: 250 } }], ['2027-02-03', { sleep: { minutes: 480 }, energy: 2, habits: { h: true } }], ['2027-02-05', { journal: { q1: { q: 'q', text: 'x' } } }], ['2027-02-06', { opened: true }]]), mealDays: new Set(['2027-02-02']),
  plan: { tasks: [{ id: 'a', data: { title: 'a', date: '2027-02-01', status: 'done' } }, { id: 'b', data: { title: 'b', date: '2027-02-02', status: 'done' } }, { id: 'c', data: { title: 'c', date: '2027-02-02', status: 'open' } }], series: [], appointments: [{ id: 'p', data: { title: 'p', date: '2027-02-01', time: '10:00' } }] },
  habits: [{ id: 'h', data: { name: 'Gym', area: 'health', cadence: 'weekly', target: 3, start: '2027-01-01' } }, { id: 'd', data: { name: 'Read', area: 'mind', cadence: 'daily', target: 1, start: '2027-02-06', pauses: [{ from: '2027-02-07', to: '2027-02-07' }] } }, { id: 'z', data: { name: 'Old', area: 'mind', cadence: 'daily', target: 1, start: '2027-01-01', archived: true } }], habitDays: id => new Set(id === 'h' ? ['2027-02-01', '2027-02-03'] : id === 'd' ? ['2027-02-06'] : []),
  money: [{ id: '1', at: 1, kind: 'income', date: '2027-02-01', amount: 100000 }, { id: '2', at: 2, kind: 'expense', date: '2027-02-04', amount: 30000, billId: 'r' }, { id: '3', at: 3, kind: 'expense', date: '2027-02-08', amount: 999 }], hasMoney: true, sessions: [{ id: 's', day: '2027-02-03', at: 1, items: [] }], goals: [{ id: 'g', editedAt: '2027-02-04', data: g({ title: 'Save', method: 'savings', metric: { savingsGoalId: 's' } }) }, { id: 'k', editedAt: '2027-02-02', data: g({ title: 'Done one', status: 'achieved' }) }], logs, achievements: [{ day: '2027-02-02', title: 'Demo' }, { day: '2027-03-02', title: 'No' }], checks: ['2027-02-06', '2027-02-05'], ...o,
});
describe('FR-MND-06 FR-MND-07 FR-MND-08 review figures against logs', () => {
  test('a finished week, every figure by hand', () => {
    expect(R.figuresFor('week', '2027-02-01', input())).toEqual({ from: '2027-02-01', to: '2027-02-07', partial: false, loggedDays: 5, tasksDone: 2, tasksPlanned: 3, fullDays: 1, fullDay: '2027-02-01', habits: [{ id: 'h', name: 'Gym', done: 2, target: 3, met: false, streak: 0, unit: 'week' }, { id: 'd', name: 'Read', done: 1, target: 1, met: true, streak: 1, unit: 'day' }], money: { income: 100000, spending: 30000, bills: 30000, kept: 70000, shared: 0 }, foodDays: 1, waterDays: 1, workouts: 1, records: [], sleep: { avg: 450, days: 2 }, energy: { avg: 2, days: 1 }, mood: { avg: 4, days: 1 }, goals: [{ id: 'g', title: 'Save', from: 0.1, to: 0.3 }], achieved: ['Done one'], achievements: ['Demo'], checkedOn: '2027-02-06' });
  });
  test('so far, too little data, no money set up, and which one is ready', () => {
    const now = R.figuresFor('week', '2027-02-08', input({ hasMoney: false })); expect([now.partial, now.to, now.money, R.tooLittle(now), R.daysIn(now), now.sleep]).toEqual([true, '2027-02-09', null, true, 2, null]); expect(R.tooLittle(R.figuresFor('week', '2027-02-01', input()))).toBe(false);
    expect([R.latestReady('week', '2027-02-08'), R.latestReady('week', '2027-02-14'), R.latestReady('month', '2027-02-01'), R.latestReady('year', '2028-01-01')]).toEqual(['2027-02-01', '2027-02-01', '2027-01-01', '2027-01-01']); expect([R.periodEnd('month', '2027-02-01'), R.periodEnd('year', '2027-01-01'), R.periodBefore('month', '2027-01-01'), R.periodBefore('year', '2027-01-01'), R.periodStart('month', T), R.periodStart('year', T)]).toEqual(['2027-02-28', '2027-12-31', '2026-12-01', '2026-01-01', '2027-02-01', '2027-01-01']);
    const month = R.figuresFor('month', '2027-02-01', input({ today: '2027-03-05' })); expect(month.habits[0]).toMatchObject({ done: 2, target: 12 }); expect(month.money!.spending).toBe(30999); expect(R.figuresFor('year', '2027-01-01', input({ today: '2028-01-02', habits: [], days: new Map() })).loggedDays).toBe(5);
  });
});
test('T-NFR-14 no text gives advice, a diagnosis or a judgement', () => {
  const words = /\b(should|must|recommend\w*|advis\w*|advice|diagnos\w*|abnormal|healthy|unhealthy|normal|too high|too low|dose|doses|dosage|invest in|buy now|worrying|failed to)\b/i;
  /** Every use there is, read by a person. A new one fails here until it is read too. */
  const fine = ["wanna|want to|must|should", "gonna|should|must|would like to", 'Not medical advice, and one may not cause the other.', 'A guide from what you have logged, not advice.', 'nothing here is advice.', 'A guide from your entries, not advice.', 'not a promise and not advice.', 'gives no tax advice.', 'What should I focus on?', "Jarvis doesn't send dose reminders, give dose advice or check interactions.", "Jarvis doesn't send dose reminders.", 'Dose, as written for you', 'A guide, not advice.', 'A guide from what you have logged, not financial advice.', 'Jarvis fetches no prices and gives no advice.', 'Normal priority.', 'must not appear', 'The last day must be after the first.', 'must be a whole number', 'must be a number', 'The amount must be more than zero.', 'Links must start with https://', 'A link must start with https://', 'never advice', 'Dose as written', 'The report must be one JSON object.', 'must be a list.', 'must hold short sentences.', 'mutual fund advice|loan should', 'diagnos|symptom|dose|dosage|treat'];
  const bad: string[] = [];
  for (const f of execSync('git ls-files -co --exclude-standard src', { encoding: 'utf8' }).split('\n').filter(x => /\.tsx?$/.test(x) && !x.includes('.gen.') && !x.startsWith('src/dev'))) readFileSync(f, 'utf8').split('\n').forEach((line, i) => {
    let l = line.replace(/^\s*(\/\/|\*|\/\*\*).*$/, '').replace(/\/\/ .*$/, '').replace(/\/\*\*?.*?\*\//g, ''); for (const ok of fine) l = l.split(ok).join(''); const m = words.exec(l.replace(/<strong>|<\/strong>/g, '')); if (m && /['"`>]/.test(l)) bad.push(`${f}:${i + 1} "${l.slice(Math.max(0, m.index - 30), m.index + 40).trim()}"`);
  });
  expect(bad).toEqual([]);
});
