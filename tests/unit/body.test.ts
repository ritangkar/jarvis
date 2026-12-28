import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import * as B from '../../src/rules/body';
import { FoodIndex, unpackFoods, type Packed } from '../../src/search/foods';

const foods = unpackFoods(JSON.parse(readFileSync('public/foods.json', 'utf8')) as Packed[]), ix = new FoodIndex(foods);
describe('FR-BOD-01 starter foods', () => {
  test('1 and 3: 1,672 foods, 165 Bengali, 847 stay marked as estimates; 60 exercises, 6 plans, no calorie guesses', () => {
    expect([foods.length, foods.filter(f => f.bengali).length, foods.filter(f => f.confidence === 'estimate').length, new Set(foods.map(f => f.id)).size]).toEqual([1672, 165, 847, 1672]);
    const ex = JSON.parse(readFileSync('public/exercises.json', 'utf8')), plans = JSON.parse(readFileSync('public/plans.json', 'utf8')); expect([ex.length, plans.length]).toEqual([60, 6]); expect(JSON.stringify([ex, plans])).not.toMatch(/kcal|monday|friday/i); expect(new Set(ex.map((e: { kind: string }) => e.kind))).toEqual(new Set(['weight', 'bodyweight', 'timed']));
    for (const p of plans) for (const i of p.items) expect(ex.some((e: { id: string }) => e.id === i.exerciseId), i.exerciseId).toBe(true);
  });
  test('2: common spellings and small mistakes find the food', () => {
    const first = (q: string) => ix.search(q).slice(0, 5).map(f => f.name).join(' | '); expect(first('bhat')).toContain('Rice, white, cooked'); expect(first('chawal')).toContain('Rice, white'); expect(first('chaval')).toContain('Rice'); expect(first('machher jhol')).toContain('Macher jhol'); expect(first('biriyani')).toMatch(/biryani/i); expect(first('egg')).toMatch(/egg/i); expect(ix.search('zzzzqq')).toEqual([]); expect(ix.search(' ')).toEqual([]);
  });
});
describe('FR-BOD-02 FR-BOD-03 FR-BOD-04 sums', () => {
  test('per 100 g or per piece; blank is unknown, not 0', () => {
    expect(B.valuesFor({ kcal: 130, protein: 2.7, carbs: 28.2 }, { amount: 100, unit: 'g' }, 160)).toEqual({ kcal: 208, protein: 4.3, carbs: 45.1 }); expect(B.valuesFor({ kcal: 78, fat: 0 }, { amount: 1, unit: 'piece' }, 2)).toEqual({ kcal: 156, fat: 0 });
    const a = [{ kcal: 100, protein: 4 }, { kcal: 50 }]; expect(B.sayTotal(B.total(a, 'kcal'), 'kcal')).toBe('150 kcal'); expect(B.sayTotal(B.total(a, 'protein'), 'g')).toBe('at least 4 g'); expect(B.sayTotal(B.total(a, 'fat'), 'g')).toBe('Unknown'); expect(B.sayTotal(B.total([], 'fat'), 'g')).toBe('0 g');
  });
  test('a recipe serving is the sum divided by the servings', () => {
    const r = B.recipeServing([{ name: 'rice', grams: 200, kcal: 260, protein: 5 }, { name: 'dal', grams: 100, kcal: 110 }], 4); expect([r.kcal, r.protein, r.fat]).toEqual([{ sum: 93, atLeast: false, none: false }, { sum: 1.3, atLeast: true, none: false }, { sum: 0, atLeast: true, none: true }]); expect(B.recipeServing([], 0).kcal.sum).toBe(0);
  });
  test('FR-BOD-05: the newest target on or before the day, else none', () => { const t = (from: string, at = 1) => ({ createdAt: at, data: { from } }), all = [t('2027-01-01'), t('2027-02-01'), t('2027-02-01', 2)]; expect([B.targetOn(all, '2026-12-31'), B.targetOn(all, '2027-01-31'), B.targetOn(all, '2027-03-01')]).toEqual([null, all[0], all[2]]); });
  test('meals by the clock, in the order eaten', () => { expect(['07:00', '13:00', '17:00', '21:00', '01:00'].map(B.mealAt)).toEqual(['breakfast', 'lunch', 'snacks', 'dinner', 'dinner']); const i = (meal: string, at: number) => ({ meal, name: 'x', qty: 1, unit: 'g', at }); expect(B.itemsOfMeal({ a: i('lunch', 2), b: i('lunch', 1), c: i('dinner', 0) }, 'lunch').map(x => x[0])).toEqual(['b', 'a']); });
});
describe('FR-BOD-07 FR-BOD-08 workouts', () => {
  const it = (exerciseId: string, kind: string, sets: object[], o = {}) => ({ exerciseId, name: exerciseId, kind, sets, ...o }) as never, s = (id: string, day: string, items: never[], routineId?: string) => ({ id, day, at: 1, items, routineId }), W = (kg: number, reps: number, done = true) => ({ weightG: kg * 1000, reps, done });
  const past = [s('1', '2027-01-01', [it('row', 'weight', [W(10, 12), W(12, 8), W(20, 5, false)]), it('plank', 'timed', [{ seconds: 30, done: true }]), it('push', 'bodyweight', [{ reps: 10, done: true }])], 'A'), s('2', '2027-01-03', [it('row', 'weight', [W(11, 10)])], 'B')];
  test('last time of this routine, else of this exercise, else the plan', () => {
    const plan = it('row', 'weight', [{ reps: 12, weightG: 5000 }]); expect(B.startSets(plan, 'A', past)).toEqual([{ weightG: 10000, reps: 12 }, { weightG: 12000, reps: 8 }]); expect(B.startSets(plan, 'C', past)).toEqual([{ weightG: 11000, reps: 10 }]); expect(B.startSets(it('new', 'weight', [{ reps: 3 }]), 'A', past)).toEqual([{ reps: 3 }]); expect(B.startSets(plan, 'A', [s('x', '2027-01-09', [it('row', 'weight', [W(50, 1)], { skipped: true })], 'A')])).toEqual([{ reps: 12, weightG: 5000 }]);
  });
  test('records: ticked sets only, the first time sets the start, a correction takes a record away', () => {
    const third = s('3', '2027-01-05', [it('row', 'weight', [W(13, 1), W(10, 13)]), it('plank', 'timed', [{ seconds: 95, done: true }]), it('push', 'bodyweight', [{ reps: 11, done: true }]), it('squat', 'bodyweight', [{ reps: 40, done: true }])]); expect(B.newRecords('1', past)).toEqual([]); expect(B.newRecords('3', [...past, third])).toEqual(['row: 13 kg, up from 12 kg', 'plank: 1 min 35 s, up from 30 s', 'push: 11 reps, up from 10']); expect(B.newRecords('nope', past)).toEqual([]);
    const fixed = s('3', '2027-01-05', [it('row', 'weight', [W(10, 13), W(0, 5)])]); expect(B.newRecords('3', [...past, fixed])).toEqual(['row: 13 reps at 10 kg, up from 12']); expect(B.bests([...past, fixed]).get('row')).toMatchObject({ weightG: 12000, day: '2027-01-01' }); expect(B.setsDone(past[0]!.items)).toBe(4);
  });
  test('sets in words', () => { expect([B.saySet(W(12.5, 8), 'weight'), B.saySet({ reps: 3 }, 'weight'), B.saySet({ seconds: 600 }, 'timed'), B.saySet({ reps: 12 }, 'bodyweight'), B.saySet({}, 'timed'), B.saySet({}, 'bodyweight')]).toEqual(['12.5 kg × 8', 'No weight × 3', '10 min', '12 reps', '0 s', '0 reps']); });
});
test('FR-BOD-13 FR-BOD-17 FR-BOD-14 averages say their days; words are not numbers; units must match; past means ended', () => {
  expect(B.average([1, null, 2])).toEqual({ avg: 1.5, days: 2 }); expect(B.average([null])).toBeNull(); expect(['5.6', '1,200', '<0.5', 'negative', '1/40'].map(B.asNumber)).toEqual([5.6, 1200, 0.5, null, null]);
  expect([B.sameTest({ name: 'HbA1c', unit: '%' }, { name: 'hba1c ', unit: '%' }), B.sameTest({ name: 'Iron', unit: 'a' }, { name: 'Iron' })]).toEqual([true, false]); expect([B.isPast(undefined, '2027-01-02'), B.isPast('2027-01-02', '2027-01-02'), B.isPast('2027-01-01', '2027-01-02')]).toEqual([false, false, true]);
});
