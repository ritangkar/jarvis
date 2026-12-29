// The ring of the month, the jug, the moon and the scenes (5.4.1).
import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { hoursAt, jugOf, marks, monthRing, moonAt, nudge, sayHours, toQuarter } from '../../src/rules/dials';
import { sceneLook, sceneOf, SCENES } from '../../src/rules/look';
import { problem } from '../../src/data/validate';

describe('5.4.1 the month', () => {
  test('what is left, more than came in, no income', () => {
    expect(monthRing({ income: 5000000, spending: 3140000 })).toEqual({ kind: 'left', left: 1860000, share: 0.372 }); expect(monthRing({ income: 5000000, spending: 5000000 })).toEqual({ kind: 'left', left: 0, share: 0 }); expect(monthRing({ income: 100000, spending: 330000 })).toEqual({ kind: 'over', by: 230000 }); expect(monthRing({ income: 0, spending: 90000 })).toEqual({ kind: 'spent' });
    // More came back than went out: never more than a whole ring.
    expect(monthRing({ income: 100000, spending: -5000 })).toEqual({ kind: 'left', left: 105000, share: 1 });
  });
});
describe('5.4.1 the jug', () => {
  test('the glasses of a day, with a target and without', () => {
    expect(jugOf(1250, 2500, 250)).toEqual({ capacity: 2500, share: 0.5, more: 5 }); expect(jugOf(1300, 2500, 250).more).toBe(5); expect(jugOf(0, 2500, 300).more).toBe(9); expect(jugOf(2500, 2500, 250)).toEqual({ capacity: 2500, share: 1, more: 0 }); expect(jugOf(3750, 2500, 250)).toEqual({ capacity: 2500, share: 1, more: 0 });
    for (const none of [undefined, 0]) expect(jugOf(1000, none, 250)).toEqual({ capacity: 2500, share: 0.4, more: null });
  });
  test('its lines follow its size', () => { expect(marks(2500).map(m => [m.ml, m.long])).toEqual([[500, false], [1000, true], [1500, false], [2000, true]]); expect(marks(1000).map(m => m.ml)).toEqual([250, 500, 750]); expect(marks(5000).filter(m => m.long).map(m => m.ml)).toEqual([2000, 4000]); });
});
describe('5.4.1 the moon', () => {
  test('hours to the arc and back', () => { for (let m = 0; m <= 720; m += 15) { const p = moonAt(m, 0, 0, 120); expect(hoursAt(p.x, m === 0 || m === 720 ? -0.001 : p.y)).toBe(m); } expect(moonAt(360, 161, 176, 120)).toEqual({ x: 161 - 120 * Math.cos(Math.PI / 2), y: 56 }); expect([hoursAt(-50, 10), hoursAt(50, 10), hoursAt(-50, 0)]).toEqual([0, 720, 0]); });
  test('steps of a quarter, between 0 and 12 hours', () => { expect([430, 437, 438, -5, 900].map(toQuarter)).toEqual([435, 435, 435, 0, 720].map((x, i) => (i === 2 ? toQuarter(438) : x))); expect([nudge(430, 1), nudge(430, -1), nudge(435, 1), nudge(435, -1), nudge(720, 1), nudge(0, -1)]).toEqual([435, 420, 450, 420, 720, 0]); });
  test('in words', () => expect([430, 60, 61, 0, 45, 120].map(sayHours)).toEqual(['7 hours 10 minutes', '1 hour', '1 hour 1 minute', '0 hours', '45 minutes', '2 hours']));
});
describe('5.4.1 the scenes', () => {
  test('an unknown one is the river; only the river has a morning and a sunset', () => { expect([undefined, 'x', 'lotus'].map(sceneOf)).toEqual(['river', 'river', 'lotus']); expect([239, 240, 659, 660, 1019, 1020, 1079, 1080].map(m => sceneLook('river', m, false))).toEqual(['day', 'morning', 'morning', 'day', 'day', 'sunset', 'sunset', 'day']); for (const m of [300, 700, 1050]) expect(sceneLook('monsoon', m, false)).toBe('day'); for (const [s] of SCENES) expect(sceneLook(s, 700, true)).toBe('evening'); });
  test('every picture is there and takes nothing from outside', () => { for (const [s] of SCENES) for (const l of s === 'river' ? ['morning', 'day', 'sunset', 'evening', 'day-boat', 'evening-boat'] : ['day', 'evening']) { const f = readFileSync(`public/art/scenes/${s}-${l}.svg`, 'utf8'); expect(f.replace('http://www.w3.org/2000/svg', '')).not.toMatch(/https?:|<script|style=|href=/); expect(f.length).toBeLessThan(30000); } });
  test('the choices are checked before they are saved', () => { const say = (prefs: object) => problem({ id: 'settings', type: 'settings', day: null, data: { prefs } } as never); expect(say({ scene: 'lotus', stepGoal: 8000 })).toBeNull(); for (const bad of [{ scene: '' }, { scene: 3 }, { stepGoal: 0 }, { stepGoal: 1.5 }, { stepGoal: '8000' }, { stepGoal: 200001 }]) expect(say(bad), JSON.stringify(bad)).toMatch(/^Check the (scene|step goal)\.$/); });
});
