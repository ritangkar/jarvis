import { existsSync, readdirSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { billLine, boatAt, dueWord, foodNames, HABIT_PICS, habitPic, homeHidden, homeOrder, HOME_PARTS, isEvening, mealNow, mealPic, sceneAt, spans, usualMeal, weekFacts, weekRow, type WeekLogs } from '../../src/rules/home';
import { dayHeadline, type DayFacts } from '../../src/rules/headline';
import { addDays } from '../../src/rules/dates';
import { problem } from '../../src/data/validate';

const at = (h: number, m = 0) => h * 60 + m, T = '2027-02-12'; // a Friday
describe('5.0 the scene', () => {
  test('morning, day, evening and night begin on their minute', () => {
    expect([at(3, 59), at(4), at(10, 59), at(11), at(16, 59), at(17), at(20, 59), at(21), 0].map(m => sceneAt(m))).toEqual(['night', 'morning', 'morning', 'day', 'day', 'evening', 'evening', 'night', 'night']);
    expect([at(8), at(13), at(18), at(23)].map(m => sceneAt(m, true))).toEqual(['evening', 'evening', 'evening', 'night']);
  });
  test('the boat goes from 06:00 to 22:00 and waits at the ends', () => { expect([at(4), at(6), at(14), at(22), at(23, 59), at(2)].map(boatAt)).toEqual([0, 0, 0.5, 1, 1, 1]); });
  test('the evening page: from 18:00 until 04:00', () => { expect([at(17, 59), at(18), at(23, 59), 0, at(3, 59), at(4)].map(isEvening)).toEqual([false, true, true, true, true, false]); });
});
describe('5.0 the sentence', () => {
  const f: DayFacts = { money: { state: 'ok', safe: 124000, allowance: 200000, parts: {} as never }, overdueBills: [], now: '13:00', appointments: [], tasksLeft: 2, tasksAll: 5, habitsLeft: 2, anything: true };
  test('names the money first, at every hour, in whole rupees', () => {
    expect(dayHeadline(f)).toEqual({ main: 'You can spend ₹1,240 today.', second: 'Two tasks left.' }); expect(dayHeadline({ ...f, now: '20:40', tasksAll: 0, tasksLeft: 0, habitsLeft: 1 })).toEqual({ main: 'You can spend ₹1,240 today.', second: 'One habit to go.' });
    expect(dayHeadline({ ...f, money: { state: 'over', over: 29950, allowance: 200000, parts: {} as never } }).main).toBe("₹300 over today's allowance."); expect(dayHeadline({ ...f, money: { state: 'short', short: 4215044, before: '2027-03-01', parts: {} as never } }).main).toBe("You're ₹42,151 short before 1 March."); expect(dayHeadline({ ...f, money: { state: 'ok', safe: 124050, allowance: 200000, parts: {} as never } }).main).toContain('₹1,240 '); expect(dayHeadline({ ...f, money: null, tasksAll: 0, tasksLeft: 0, habitsLeft: 0, anything: false }).main).toBe('Welcome to Jarvis.');
  });
});
describe('5.0 the usual meal', () => {
  const i = (meal: string, name: string, kcal = 100, qty = 1, n = 1) => ({ meal, name, qty, unit: 'plate', kcal, at: n }), d = (back: number, ...l: ReturnType<typeof i>[]) => ({ day: addDays(T, -back), items: Object.fromEntries(l.map((x, k) => [`m${k}`, { ...x, at: k }])) });
  test('three times makes it usual, two do not', () => {
    const two = [d(3, i('dinner', 'Roti'), i('dinner', 'Egg curry')), d(2, i('dinner', 'egg  curry'), i('dinner', 'Roti'))]; expect(usualMeal(two, 'dinner', T)).toBeNull();
    const u = usualMeal([...two, d(1, i('dinner', 'Roti', 120, 3), i('dinner', 'Egg curry'))], 'dinner', T)!; expect(u.times).toBe(3); expect(u.items.map(x => [x.name, x.qty])).toEqual([['Roti', 3], ['Egg curry', 1]]);
  });
  test('the most frequent wins, then the newest; not when it is logged; not older than 28 days', () => {
    const a = [9, 8, 7].map(n => d(n, i('lunch', 'Rice'))), b = [6, 5, 4].map(n => d(n, i('lunch', 'Poha'))); expect(usualMeal([...a, ...b], 'lunch', T)!.items[0]!.name).toBe('Poha'); expect(usualMeal([d(10, i('lunch', 'Rice')), ...a, ...b], 'lunch', T)!.items[0]!.name).toBe('Rice');
    expect(usualMeal([...a, d(0, i('lunch', 'Dal'))], 'lunch', T)).toBeNull(); expect(usualMeal([...a, d(0, i('breakfast', 'Dal'))], 'lunch', T)).not.toBeNull(); expect(usualMeal([31, 30, 29, 2].map(n => d(n, i('lunch', 'Rice'))), 'lunch', T)).toBeNull();
  });
  test('its time, and its words', () => {
    expect([at(0, 30), at(4), at(11, 29), at(11, 30), at(16), at(18, 59), at(19), at(23, 59)].map(mealNow)).toEqual([null, 'breakfast', 'breakfast', 'lunch', 'snacks', 'snacks', 'dinner', 'dinner']);
    expect(foodNames([{ name: 'rice' }, { name: 'Dal' }, { name: 'Dal' }])).toBe('Rice, dal'); expect(foodNames(['A', 'B', 'C', 'D', 'E'].map(name => ({ name })))).toBe('A, b, c and 2 more');
  });
});
describe('5.0 the last seven days', () => {
  test('the average leaves out today and the days without a log; a gap is not a zero', () => {
    const r = weekRow({ [T]: 9000, [addDays(T, -1)]: 100, [addDays(T, -3)]: 200, [addDays(T, -6)]: 300, [addDays(T, -7)]: 9999 }, T)!; expect(r.average).toBe(200); expect(r.logged).toBe(3); expect(r.days.map(d => d.value)).toEqual([300, null, null, 200, null, 100, 9000]);
  });
  test('two logged days are not enough; sleep counts the night that is over; never logged is left out', () => { const two = { [T]: 60, [addDays(T, -1)]: 90, [addDays(T, -2)]: 90 }; expect(weekRow(two, T)!.average).toBeNull(); expect(weekRow(two, T, true)!.average).toBe(80); expect(weekRow({}, T)).toBeNull(); expect(weekRow({ [addDays(T, 2)]: 1 }, T)).toBeNull(); });
});
describe('5.0 what changed this week', () => {
  const none: WeekLogs = { spent: [], sleep: {}, water: {}, food: {}, workouts: [] }, name = (c: string) => ({ out: 'Eating out', cab: 'Cabs', gas: 'Gas' })[c] ?? c, days = (from: string, n: number) => Array.from({ length: n }, (_, k) => addDays(from, k)), MON = '2027-02-08', WAS = '2027-02-01';
  const each = (a: number, b: number, n = 4) => Object.fromEntries([...days(MON, n).map(d => [d, a]), ...days(WAS, n).map(d => [d, b])]) as Record<string, number>, spent = (a: number, b: number, category = 'out') => [...days(MON, 4).map((day, k) => ({ day, category, amount: k ? 0 : a })), ...days(WAS, 4).map((day, k) => ({ day, category, amount: k ? 0 : b }))];
  test('the same weekdays; on a Monday the two finished weeks', () => { expect(spans(T)).toEqual({ now: [MON, '2027-02-11'], was: [WAS, '2027-02-04'], done: false }); expect(spans(MON)).toEqual({ now: [WAS, '2027-02-07'], was: ['2027-01-25', '2027-01-31'], done: true }); });
  test('money from ₹200 and 20 percent', () => {
    expect(weekFacts({ ...none, spent: spent(115000, 75000) }, T, name)).toEqual(['Eating out is ₹1,150, up ₹400 on last week.']); expect(weekFacts({ ...none, spent: spent(75000, 115000) }, T, name)).toEqual(['Eating out is ₹750, down ₹400 on last week.']);
    expect(weekFacts({ ...none, spent: spent(94900, 75000) }, T, name)).toEqual([]); expect(weekFacts({ ...none, spent: spent(1190000, 1000000) }, T, name)).toEqual([]); expect(weekFacts({ ...none, spent: spent(20000, 0) }, T, name)).toHaveLength(1);
  });
  test('sleep from 20 minutes, the rest from 15 percent', () => {
    expect(weekFacts({ ...none, sleep: each(435, 400) }, T, name)).toEqual(['You slept 35 min longer a night.']); expect(weekFacts({ ...none, sleep: each(400, 420) }, T, name)).toEqual(['You slept 20 min less a night.']); expect(weekFacts({ ...none, sleep: each(400, 419) }, T, name)).toEqual([]);
    expect(weekFacts({ ...none, water: each(2300, 2000) }, T, name)).toEqual(['Water is 2.3 L a day, up from 2 L.']); expect(weekFacts({ ...none, water: each(2290, 2000) }, T, name)).toEqual([]); expect(weekFacts({ ...none, food: each(1700, 2000) }, T, name)).toEqual(['Food is 1,700 kcal a day, down from 2,000.']);
    expect(weekFacts({ ...none, workouts: [...days(MON, 4), ...days(WAS, 3)] }, T, name)).toEqual(['4 workouts, 1 more than by this day last week.']); expect(weekFacts({ ...none, workouts: [...days(MON, 3), ...days(WAS, 4)] }, T, name)).toEqual(['3 workouts, 1 fewer than by this day last week.']);
  });
  test('at least three logged days on each side, and at most three facts', () => {
    expect(weekFacts({ ...none, sleep: each(500, 400, 2) }, T, name)).toEqual([]); const all = weekFacts({ spent: [...spent(200000, 50000), ...spent(150000, 50000, 'cab'), ...spent(90000, 10000, 'gas')], sleep: each(480, 400), water: each(3000, 2000), food: each(3000, 2000), workouts: [] }, T, name); expect(all).toEqual(['Eating out is ₹2,000, up ₹1,500 on last week.', 'You slept 1 h 20 min longer a night.', 'Water is 3 L a day, up from 2 L.']);
    expect(weekFacts({ ...none, spent: [...spent(200000, 50000), ...spent(150000, 50000, 'cab')] }, T, name)).toHaveLength(2);
  });
  test('on a Monday it speaks of the week that is over', () => { const before = days('2027-01-25', 7), last = days(WAS, 7); const l = { ...none, spent: [...before.map(day => ({ day, category: 'out', amount: 10000 })), ...last.map(day => ({ day, category: 'out', amount: 20000 }))], water: Object.fromEntries([...before.map(d => [d, 1000]), ...last.map(d => [d, 2000])]), food: Object.fromEntries([...before.map(d => [d, 1000]), ...last.map(d => [d, 2000])]), workouts: [...before.slice(0, 3), ...last.slice(0, 5)] }; expect(weekFacts(l, MON, name)).toEqual(['Eating out was ₹1,400, up ₹700 on the week before.', 'Water was 2 L a day, up from 1 L.', '5 workouts, 2 more than the week before.']); expect(weekFacts({ ...l, spent: [], water: {} }, MON, name)[1]).toBe('Food was 2,000 kcal a day, up from 1,000.'); });
});
describe('5.0 the line about bills', () => {
  const b = (name: string, plus: number, amount = 100000, kind: 'bill' | 'loan' = 'bill') => ({ name, due: addDays(T, plus), amount, kind });
  test('soon', () => { expect(billLine([b('A', 3), b('B', 3), b('C', 3)], T)).toMatchObject({ now: [], text: '3 bills due Monday', amount: '₹3,000' }); expect(billLine([b('Rent', 1)], T).text).toBe('Rent due tomorrow'); expect(billLine([b('A', 1), b('B', 5)], T).text).toBe('2 bills due by Wednesday'); expect(billLine([b('A', 1), b('B', 9)], T).text).toBe('2 bills due by 21 February'); expect(billLine([b('A', 2, 1, 'loan'), b('B', 2, 1, 'loan')], T).text).toBe('2 payments due Sunday'); });
  test('today and late stay as rows, mixed ones are split, none is no line', () => { const r = billLine([b('Late', -2), b('Today', 0), b('Soon', 2)], T); expect(r.now.map(x => x.name)).toEqual(['Late', 'Today']); expect(r.text).toBe('Soon due Sunday'); expect(billLine([b('Late', -2)], T)).toMatchObject({ soon: [], text: '', amount: '' }); expect(dueWord(addDays(T, 7), T)).toBe('19 February'); });
});
describe("5.0 the owner's order", () => {
  const all = HOME_PARTS.map(x => x[0]);
  test('nobody chose: the new order', () => { for (const o of [undefined, [], ['focus', 'glance', 'checkin', 'attention', 'plan', 'beyond'], ['attention', 'plan', 'checkin', 'glance', 'beyond'], ['glance']]) expect(homeOrder(o)).toEqual(all); });
  test('a choice made before is carried over, a new one is kept as it is', () => {
    const o = homeOrder(['checkin', 'plan', 'glance', 'attention', 'beyond']); expect(o.slice(0, 1)).toEqual(['meds']); expect(o.indexOf('meds')).toBeLessThan(o.indexOf('attention')); expect([...o].sort()).toEqual([...all].sort()); const mine = [...all].reverse(); expect(homeOrder(mine)).toEqual(mine);
    // An order from 5.3: the plan and the habits stand above now, the rest keeps its order.
    const old = homeOrder(['week', 'next', 'days', 'feel', 'attention', 'habits', 'eaten', 'tomorrow', 'changed']); expect(old).toEqual(['week', 'days', 'feel', 'attention', 'meds', 'eaten', 'tomorrow', 'changed']);
  });
  test('hidden stays hidden', () => { expect(homeHidden(['plan', 'checkin', 'glance', 'beyond', 'meds', 'attention'])).toEqual(['priorities', 'schedule', 'habits', 'feel', 'tiles', 'goal', 'meds', 'attention']); expect(homeHidden(['next', 'habits', 'scene', 'type'])).toEqual(['priorities', 'schedule', 'habits', 'scene', 'type']); expect(homeHidden(undefined)).toEqual([]); });
});
describe('5.0 pictures', () => {
  test('a habit finds its picture by its words', () => { expect(Object.fromEntries(['Walk 20 minutes', '8,000 steps', 'Read 10 pages', 'Vitamin D', 'Sleep before 11', 'Gym', 'No phone in bed', 'Phone-free evening', 'Call mum', 'Drink water', 'Cook at home', 'Study Japanese', 'Tidy the desk', 'Guitar', 'Yoga', 'Meditate', 'Write a journal', 'Rent a cow'].map(n => [n, habitPic(n)]))).toEqual({ 'Walk 20 minutes': 'walk', '8,000 steps': 'walk', 'Read 10 pages': 'read', 'Vitamin D': 'vitamin', 'Sleep before 11': 'sleep', Gym: 'gym', 'No phone in bed': 'no-phone', 'Phone-free evening': 'no-phone', 'Call mum': 'call-family', 'Drink water': 'water', 'Cook at home': 'cook', 'Study Japanese': 'study', 'Tidy the desk': 'clean', Guitar: 'music', Yoga: 'stretch', Meditate: 'meditate', 'Write a journal': 'journal', 'Rent a cow': 'any' }); });
  test('a meal finds its plate, or a plain one', () => { expect([['Rice', 'Dal', 'Fish'], ['Poha', 'Tea'], ['Curd', 'Banana'], ['Roti', 'Egg curry'], ['Boiled egg'], ['Salad'], ['Paratha'], ['Rasgulla'], ['Burger'], ['Coffee'], ['Thing'], []].map(mealPic)).toEqual(['rice-dal-fish', 'poha', 'curd-fruit', 'curry', 'egg', 'salad', 'bread', 'sweet', 'fast-food', 'tea', 'plain', 'plain']); });
  test('every picture is there, small, and draws nothing from outside', () => { for (const [id] of HABIT_PICS) expect(existsSync(`public/art/habits/${id}.svg`), id).toBe(true); expect(readdirSync('public/art/meals').sort()).toEqual(['bread', 'curd-fruit', 'curry', 'egg', 'fast-food', 'plain', 'poha', 'rice-dal-fish', 'salad', 'sweet', 'tea'].map(x => `${x}.svg`)); for (const t of ['morning', 'day', 'evening', 'night']) for (const k of ['', '-wide', '-boat']) expect(existsSync(`public/art/river/${t}${k}.svg`)).toBe(true); });
  test('the choice of a picture is checked before it is saved', () => { const say = (prefs: unknown) => problem({ id: 'settings', type: 'settings', data: { prefs }, day: null, createdAt: 1, editedAt: 1, deletedAt: null } as never); expect(say({ habitPics: { habit_1: { pic: 'walk' }, habit_2: { image: 'image_1' } }, order: ['next'], hide: [] })).toBeNull(); expect(say({})).toBeNull(); for (const bad of [{ habitPics: [] }, { habitPics: null }, { habitPics: { a: { pic: 'x', image: 'y' } } }, { habitPics: { a: { pic: '' } } }, { habitPics: { a: { b64: 'x' } } }, { order: 'x' }, { hide: [1] }]) expect(say(bad)).toMatch(/^Check/); expect(say('x')).toBe('Check prefs.'); });
});
