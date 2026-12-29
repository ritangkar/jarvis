// Home and the look of 5.4: the clock, the places of the habits, and the schedule with its gaps.
import { describe, expect, test } from 'vitest';
import { choiceOf, isDark } from '../../src/rules/look';
import { FLOWERS, LAMPS, placeOfHabit, PLACES, spots } from '../../src/rules/bloom';
import { quarter, scheduleOf, type Slot } from '../../src/rules/schedule';
import { fromMinutes } from '../../src/rules/dates';
import type { PlanItem } from '../../src/rules/plan';

describe('5.4 the look', () => {
  const at = [239, 240, 1079, 1080]; // 03:59, 04:00, 17:59, 18:00
  test('each choice on the minutes where the day turns', () => {
    expect(at.map(m => isDark('day', m, false))).toEqual([true, false, false, true]); expect(at.map(m => isDark('day', m, true))).toEqual([true, false, false, true]);
    for (const d of [true, false]) { expect(at.map(m => isDark('device', m, d))).toEqual([d, d, d, d]); expect(at.some(m => isDark('light', m, d))).toBe(false); expect(at.every(m => isDark('dark', m, d))).toBe(true); }
  });
  test('who never chose follows the day; a choice stays', () => { expect([null, undefined, 'x', 3].map(choiceOf)).toEqual(['day', 'day', 'day', 'day']); expect(['device', 'light', 'dark', 'day'].map(choiceOf)).toEqual(['device', 'light', 'dark', 'day']); });
});
describe('5.4 the habits in the picture', () => {
  const made = (n: number) => Array.from({ length: n }, (_, i) => ({ id: `h${i}`, createdAt: 100 + i }));
  test('0, 1, 6, 10 and 14 habits', () => {
    expect(placeOfHabit([]).size).toBe(0); expect(spots(new Map(), [])).toEqual([]); for (const n of [1, 6, 10]) expect(new Set(placeOfHabit(made(n)).values()).size).toBe(n);
    const p = placeOfHabit(made(14)); expect([...p.values()]).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 0, 1, 2, 3]); const s = spots(p, made(14).map((h, i) => ({ id: h.id, done: i !== 10 }))); expect(s).toHaveLength(PLACES); expect(s[0]).toEqual({ place: 0, ids: ['h0', 'h10'], open: false }); expect(s[1]).toEqual({ place: 1, ids: ['h1', 'h11'], open: true });
  });
  test('a habit keeps its place when another is made, or is not due', () => { const six = placeOfHabit(made(6)), more = placeOfHabit([...made(8)].reverse()); for (const [id, place] of six) expect(more.get(id)).toBe(place); expect(spots(six, [{ id: 'h4', done: true }])).toEqual([{ place: 4, ids: ['h4'], open: true }]); expect([...placeOfHabit([{ id: 'b', createdAt: 1 }, { id: 'a', createdAt: 1 }])]).toEqual([['a', 0], ['b', 1]]); expect(spots(new Map(), [{ id: 'gone', done: false }])[0]!.place).toBe(0); });
  test('every place is inside the picture and apart from the others', () => { for (const l of [FLOWERS, LAMPS]) { expect(l).toHaveLength(PLACES); for (const a of l) { expect(a.x).toBeGreaterThan(12); expect(a.x).toBeLessThan(380); expect(a.y).toBeLessThan(290); for (const b of l) if (a !== b) expect(Math.hypot(a.x - b.x, a.y - a.h - (b.y - b.h))).toBeGreaterThan(26); } } });
});
describe('5.4 the schedule', () => {
  const p = (id: string, time?: string, o: Partial<PlanItem> = {}): PlanItem => ({ kind: 'task', id, day: 'd', title: id, time, high: false, done: false, steps: [], at: 0, ...o }), say = (l: Slot[]): string => l.map(s => (s.kind === 'item' ? s.item.id : `${fromMinutes(s.from)}-${s.to === null ? '' : fromMinutes(s.to)}`)).join(' ');
  const day = [p('dinner', '19:30', { kind: 'appointment', duration: 60 }), p('bank', '14:00'), p('any'), p('review', '11:30', { kind: 'appointment', duration: 60 })];
  test('in order, with what is free between', () => expect(say(scheduleOf(day, 581))).toBe('review 12:30-14:00 bank 14:30-19:30 dinner'));
  test('free time counts from now, and what is over is not free any more', () => { expect(say(scheduleOf(day, 800))).toBe('review 13:20-14:00 bank 14:30-19:30 dinner'); expect(say(scheduleOf(day, 815))).toBe('review bank 14:30-19:30 dinner'); });
  test('the evening leaves out what is over, and shows what is free after the last one', () => { expect(say(scheduleOf(day, 1182, true))).toBe('bank dinner 20:30-'); expect(say(scheduleOf(day.map(i => ({ ...i, done: i.id === 'bank' })), 1182, true))).toBe('dinner 20:30-'); expect(say(scheduleOf([p('late', '23:20')], 1182, true))).toBe('late'); });
  test('from 30 minutes; overlaps leave no gap; nothing with a time is nothing', () => {
    expect(say(scheduleOf([p('a', '10:00'), p('b', '11:00')], 0))).toBe('a 10:30-11:00 b'); expect(say(scheduleOf([p('a', '10:00'), p('b', '10:59')], 0))).toBe('a b'); expect(say(scheduleOf([p('long', '10:00', { duration: 180 }), p('in', '10:30', { duration: 15 }), p('c', '13:10')], 0))).toBe('long in c'); expect(scheduleOf([p('x')], 0, true)).toEqual([]); expect(say(scheduleOf([p('a', '10:00'), p('b', '10:00')], 0))).toBe('a b');
  });
  test('a press on a gap begins at the next quarter', () => expect([870, 871, 1439].map(quarter)).toEqual([870, 885, 1425]));
});
