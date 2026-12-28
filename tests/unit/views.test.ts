import { describe, expect, test } from 'vitest';
import * as L from '../../src/rules/letter';
import { habitShare } from '../../src/rules/wheel';
import { RecordIndex, type Doc } from '../../src/search/records';
import type { Figures } from '../../src/rules/review';
import { addDays } from '../../src/rules/dates';

let s = 5; const rnd = (n: number) => (s = (s * 1103515245 + 12345) % 2147483648, (s >>> 9) % n);
const figures = (from: string, o: Partial<Figures> = {}): Figures => ({ from, to: addDays(from, 6), partial: false, loggedDays: 6, tasksDone: 14, tasksPlanned: 17, fullDays: 1, fullDay: null, habits: [], money: null, foodDays: 5, waterDays: 5, workouts: 0, records: [], sleep: null, energy: null, mood: null, goals: [], achieved: [], achievements: [], checkedOn: null, ...o });
const facts = (o: Partial<L.LetterFacts> = {}, f: Partial<Figures> = {}): L.LetterFacts => ({ figures: figures('2027-02-01', f), allowance: null, billsDue: [], oldTask: null, ...o });
const habit = (name: string, done: number, target: number, streak: number, unit: 'day' | 'week' = 'week') => ({ id: name, name, done, target, met: done >= target, streak, unit }), text = (l: L.Letter) => [...l.lines.map(x => x.text), l.signed].join(' ');
describe('FR-VIS-05 weekly letter', () => {
  test('the win: first that applies, in the order of the rules', () => {
    const w = (o: Partial<L.LetterFacts>, f: Partial<Figures> = {}) => L.winOf(facts(o, f))[0], all: Partial<Figures> = { achieved: ['G'], records: ['Row: 9 kg, up from 8 kg'], habits: [habit('Gym', 3, 3, 4)], fullDays: 3, achievements: ['A'] };
    expect(w({}, all)).toBe('achieved'); expect(w({}, { ...all, achieved: [] })).toBe('record'); expect(L.winOf(facts({}, { ...all, achieved: [], records: [] }))).toEqual(['habit', { habit: 'Gym', run: 'for the fourth week running' }]); expect(w({}, { ...all, achieved: [], records: [], habits: [] })).toBe('fullDays'); expect(w({}, { achievements: ['A'] })).toBe('achievement'); expect(w({ allowance: { allowed: 500, spent: 400, days: 3 } })).toBe('allowance'); expect(w({ allowance: { allowed: 300, spent: 400, days: 7 } })).toBe('logged'); expect(w({ allowance: { allowed: 500, spent: 400, days: 2 } })).toBe('logged');
    expect([[1, 'week'], [12, 'week'], [9, 'day']].map(([n, u]) => L.winOf(facts({}, { habits: [habit('H', 7, 7, n as number, u as 'day')] }))[1].run)).toEqual(['with 7 of 7', 'for the 12th week running', 'with 9 days in a row']);
  });
  test('one thing still open: bill, balance check, oldest task, closest habit, or nothing', () => {
    const m = { income: 0, spending: 0, bills: 0, kept: 0, shared: 0 }, o = (x: Partial<L.LetterFacts>, f: Partial<Figures> = {}) => L.openOf(facts(x, f)), bill = { name: 'Rent', due: '2027-02-11' }, oldTask = { title: 'Fix it.', day: '2027-01-30' };
    expect(o({ billsDue: [{ name: 'Late', due: '2027-02-13' }, bill], oldTask }, { money: m })).toEqual(['openBill', { name: 'Rent', day: 'Thursday, 11 February' }]); expect(o({ oldTask }, { money: m })[0]).toBe('openCheck'); expect(o({ oldTask }, { money: m, checkedOn: '2027-02-06' })).toEqual(['openTask', { title: 'Fix it', day: '30 January' }]); expect(o({}, { habits: [habit('A', 1, 7, 0), habit('B', 2, 3, 0), habit('C', 0, 1, 0)] })).toEqual(['openHabit', { habit: 'B', n: '2', all: '3' }]); expect(o({})[0]).toBe('openNone');
  });
  test('1: 52 weeks of random logs: every sentence is its template with its values, 60 to 120 words, never last week\'s wording', () => {
    let last: L.Letter | null = null; const used = new Set<string>();
    for (let i = 0; i < 52 * 6; i++) {
      if (i % 52 === 0) last = null; const from = addDays('2027-01-04', (i % 52) * 7), money = rnd(3) ? { income: rnd(2) * rnd(90000) * 100, spending: rnd(40000) * 100, bills: 0, kept: 0, shared: 0 } : null; if (money) money.kept = money.income - money.spending; const f = figures(from, { loggedDays: 1 + rnd(7), tasksPlanned: rnd(20), tasksDone: 0, fullDays: rnd(6), money, foodDays: rnd(8), workouts: rnd(4), sleep: rnd(2) ? { avg: 300 + rnd(200), days: 1 + rnd(7) } : null, records: rnd(5) ? [] : ['Row: 9.5 kg, up from 8 kg'], habits: rnd(2) ? [habit('Reading ten pages in the evening', rnd(8), 7, rnd(9), rnd(2) ? 'day' : 'week')] : [], goals: rnd(2) ? [{ id: 'g', title: 'Walk a 10 km loop by the lake', from: 0.1, to: 0.35 }] : [], achieved: rnd(8) ? [] : ['Paint the fence'], achievements: rnd(4) ? [] : ['JDK upgrade'], checkedOn: rnd(2) ? from : null }); f.tasksDone = rnd(f.tasksPlanned + 1);
      const x = facts({ allowance: rnd(2) ? { allowed: 1400000, spent: rnd(2000000), days: 1 + rnd(7) } : null, billsDue: rnd(3) ? [] : [{ name: 'Electricity', due: addDays(from, 7 + rnd(7)) }], oldTask: rnd(2) ? { title: 'Call the electrician', day: from } : null }); x.figures = f; const l: L.Letter = L.writeLetter(x, last), n = text(l).split(/\s+/).length; expect(n, text(l)).toBeGreaterThanOrEqual(60); expect(n, text(l)).toBeLessThanOrEqual(120);
      const again = new Map([L.winOf(x), ...L.factsOf(x, L.winOf(x)[0]), L.openOf(x)]); // the source, asked a second time
      for (const p of l.lines) { used.add(p.source); expect(p.text).toBe(L.fill(L.WORDS[p.source]![p.at]!, p.vars)); if (!['greeting', 'closing'].includes(p.source)) expect(p.vars).toEqual(again.get(p.source)); if (p.source !== 'short') expect(last?.lines.some(q => q.source === p.source && q.at === p.at) ?? false).toBe(false); }
      if (f.tasksPlanned) expect(l.lines.find(p => p.source === 'tasks')?.vars ?? { n: String(f.tasksDone), all: String(f.tasksPlanned) }).toEqual({ n: String(f.tasksDone), all: String(f.tasksPlanned) }); expect(L.writeLetter(x, last)).toEqual(l); last = l;
    }
    expect([...used].sort()).toEqual(Object.keys(L.WORDS).sort());
  });
  test('2 and 3: at least six wordings, none pretends to be a person or judges', () => {
    for (const [k, w] of Object.entries(L.WORDS)) { if (k !== 'short') expect(new Set(w).size, k).toBeGreaterThanOrEqual(6); for (const t of w) expect(t).not.toMatch(/\b(I|I'm|me|my|we|us|our|proud|noticed|feel|hope|think|glad|sorry|should|must|try to|better|worse|great job)\b/i); }
    expect(() => L.fill('{x}', {})).toThrow('No value'); expect(L.writeLetter(facts({}, { loggedDays: 1 })).lines.map(l => l.text)).toContain('Only 1 day has entries, so this is a short one.');
  });
});
test('FR-VIS-04 habits in the wheel: 28 days, without pauses and days before the start; today only when ticked', () => {
  const T = '2027-02-28', days = (n: number, from = 1) => new Set(Array.from({ length: n }, (_, i) => addDays(T, -from - i))); expect(habitShare({ cadence: 'daily', start: '2027-01-01' }, days(27), T)).toEqual({ done: 27, planned: 27, share: 1 }); expect(habitShare({ cadence: 'daily', start: '2027-02-18', pauses: [{ from: '2027-02-20', to: '2027-02-21' }] }, days(4), T)).toEqual({ done: 4, planned: 8, share: 0.5 }); expect(habitShare({ cadence: 'weekly', target: 3, start: '2027-01-01' }, new Set([T, ...days(20)]), T)).toEqual({ done: 21, planned: 12, share: 1 }); expect(habitShare({ cadence: 'weekly', start: '2027-02-14' }, new Set(), T)).toEqual({ done: 0, planned: 2, share: 0 }); expect(habitShare({ cadence: 'daily', start: T }, new Set(), T)).toBeNull();
});
describe('FR-SYS-16 search', () => {
  const d = (id: string, o: Partial<Doc> = {}): Doc => ({ id, type: 'note', area: 'Mind', title: id, text: '', tags: [], date: '2027-02-01', stamp: '1', ...o }), ix = new RecordIndex(), ids = (q: Parameters<RecordIndex['find']>[0]) => ix.find(q).map(x => x.id);
  ix.update([d('n1', { title: 'Lake path', text: 'Bring water', tags: ['walk'] }), d('n2', { title: 'Lake house', date: '2027-02-05' }), d('t1', { title: 'Call the electrician', type: 'task', area: 'Day' }), d('m1', { title: 'Coffee', area: 'Money', text: '150', date: '2027-01-02' })]);
  test('titles, text and tags; the start of a word; one mistake in longer words', () => { expect(ids({ words: 'lake' })).toEqual(['n2', 'n1']); expect(ids({ words: 'water' })).toEqual(['n1']); expect(ids({ words: 'walk' })).toEqual(['n1']); expect(ids({ words: 'elec' })).toEqual(['t1']); expect(ids({ words: 'electrican' })).toEqual(['t1']); expect(ids({ words: 'lale' })).toEqual([]); expect(ids({ words: 'lake water' })).toEqual(['n1']); expect(ids({ words: '150' })).toEqual(['m1']); });
  test('filters by area, date and tag, also without words', () => { expect(ids({ words: 'lake', from: '2027-02-02' })).toEqual(['n2']); expect(ids({ words: 'coffee', area: 'Day' })).toEqual([]); expect(ids({ words: '', tag: 'walk' })).toEqual(['n1']); expect(ids({ words: '', to: '2027-01-31' })).toEqual(['m1']); expect(ids({ words: ' ' })).toEqual([]); expect(ix.tags()).toEqual(['walk']); });
  test('follows changes and removals', () => { expect(ix.update([d('n1', { title: 'Hill path', stamp: '2' }), d('n2', { title: 'Lake house', date: '2027-02-05' })])).toBe(3); expect(ids({ words: 'lake' })).toEqual(['n2']); expect(ids({ words: 'hill' })).toEqual(['n1']); expect(ix.size).toBe(2); });
});
