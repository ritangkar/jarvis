// The tree, its waterings and how two devices agree (5.4.2). The first four tests came with the drawing.
import { describe, expect, test } from 'vitest';
import { drawTree, PINK } from '../../src/rules/blossom';
import { breathAt, mergeTree, plant, sayClock, stageOf, treeState, water, waterings } from '../../src/rules/tree';
import { mergeOut } from '../../src/data/merge';
import { problem } from '../../src/data/validate';
import type { AnyRec, OutItem } from '../../src/data/db';

const all = (g: number) => { const t = drawTree(g); return [...t.wood, ...t.leaves].map(x => x.d).join(''); }, pink = (g: number) => drawTree(g).leaves.filter(l => PINK.includes(l.c)).map(l => l.d).join('').split('M').length - 1;
describe('5.4.2 the drawing', () => {
  test('the same growth draws the same tree', () => expect(all(0.5)).toBe(all(0.5)));
  test('a seed has no wood, a sprout has', () => { expect(all(0)).not.toMatch(/Q/); expect(all(1 / 60)).toMatch(/Q/); });
  test('blossom comes late and only grows', () => { expect(pink(0.5)).toBeLessThan(5); let was = 0; for (let i = 38; i <= 60; i++) { const n = pink(i / 60); expect(n, String(i)).toBeGreaterThanOrEqual(was); was = n; } });
  test('nothing is NaN and the full tree stays in its box', () => { for (let i = 0; i <= 60; i++) expect(all(i / 60)).not.toMatch(/NaN|undefined/); for (const [, , x, y] of drawTree(1).wood.map(w => w.d).join('').matchAll(/([MQ ])(-?[\d.]+) (-?[\d.]+)/g)) { expect(+x!).toBeGreaterThan(4); expect(+x!).toBeLessThan(318); expect(+y!).toBeGreaterThan(4); expect(+y!).toBeLessThan(300); } });
});
const t0 = { since: '2027-02-08', used: 0, grove: [] }, day = (d: string, ...h: boolean[]) => ({ day: d, habits: Object.fromEntries(h.map((x, i) => [`h${i}`, x])) });
describe('5.4.2 the waterings', () => {
  test('one for each finished habit, from the first day on', () => { expect(waterings([day('2027-02-07', true, true), day('2027-02-08', true, false, true), day('2027-02-09', true), { day: '2027-02-10' }, day('2027-02-12', true)], '2027-02-08', '2027-02-10')).toBe(3); expect(waterings([], '2027-02-08', '2027-02-10')).toBe(0); });
  test('pressing uses what waits; pressing alone never makes it grow', () => { const a = water(t0, 3); expect(a.used).toBe(3); expect(treeState(a, 3)).toEqual({ grown: 3, waiting: 0, full: false }); expect(water(a, 3)).toBe(a); expect(water(t0, 0)).toBe(t0); });
  test('a habit that is undone takes back an unused watering, never growth', () => { expect(treeState(t0, 2).waiting).toBe(2); expect(treeState(t0, 1).waiting).toBe(1); const a = water(t0, 3); expect(treeState(a, 2)).toEqual({ grown: 3, waiting: 0, full: false }); expect(treeState(a, 4).waiting).toBe(1); expect(water(a, 2)).toBe(a); });
  test('a finished tree, the rest for the next one, and the grove', () => { const a = water(t0, 64); expect(a.used).toBe(60); expect(treeState(a, 64)).toEqual({ grown: 60, waiting: 4, full: true }); expect(water(a, 64)).toBe(a); expect(plant(t0, 'x')).toBe(t0); const b = plant(a, '2027-03-20'); expect(b.grove).toEqual([{ from: '2027-02-08', to: '2027-03-20' }]); expect(treeState(b, 64)).toEqual({ grown: 0, waiting: 4, full: false }); const c = plant(water(b, 130), '2027-05-01'); expect(c.grove[1]).toEqual({ from: '2027-03-20', to: '2027-05-01' }); expect(treeState(c, 130)).toEqual({ grown: 0, waiting: 10, full: false }); });
  test('words and the clock', () => { expect([0, 1, 7, 8, 34, 59, 60].map(stageOf)).toEqual(['A seed. Finish a habit to wake it.', 'A sprout.', 'A sprout.', 'A sapling.', 'In full leaf.', 'The first blossoms.', 'In full blossom.']); expect([0, 3, 4, 9, 10, 14].map(breathAt)).toEqual(['in', 'in', 'out', 'out', 'in', 'out']); expect([60, 599, 5, 0].map(sayClock)).toEqual(['1:00', '9:59', '0:05', '0:00']); });
});
describe('5.4.2 two devices', () => {
  const g = [{ from: '2027-02-08', to: '2027-03-20' }];
  test('the higher number, never the sum', () => { expect(mergeTree({ ...t0, used: 3 }, { ...t0, used: 5 })).toEqual({ ...t0, used: 5 }); expect(mergeTree({ ...t0, used: 5 }, { ...t0, used: 5 })!.used).toBe(5); expect(mergeTree({ ...t0, used: 61, grove: g }, { ...t0, since: '2027-02-07', used: 60 })).toEqual({ since: '2027-02-07', used: 61, grove: g }); expect(mergeTree({ ...t0, used: 40 }, { ...t0, used: 60, grove: g })).toEqual({ ...t0, used: 60, grove: g }); expect(mergeTree(undefined, t0)).toBe(t0); expect(mergeTree(t0, undefined)).toBe(t0); expect(mergeTree(null, 'x')).toBeUndefined(); });
  const rec = (prefs: object, opId: string, editedAt: number): AnyRec => ({ id: 'settings', type: 'settings', v: 1, data: { prefs }, day: null, createdAt: 1, editedAt, editedBy: 'd', deletedAt: null, opId }) as never;
  const item = (from: object, to: object, at: number): OutItem => ({ opId: `me${at}`, recId: 'settings', type: 'settings', baseOp: 'old', doc: rec(to, `me${at}`, at), editedAt: at, verIds: [], paths: { prefs: { from, to } }, tried: false, state: 'waiting' }) as never;
  test('a watering on one device and another choice on the other both stay, whoever was later', () => {
    const was = { tree: { ...t0, used: 2 } }, mine = { tree: { ...t0, used: 6 } }, theirs = { scene: 'lotus', tree: { ...t0, used: 2 } };
    for (const at of [5, 50]) { const r = mergeOut(rec(theirs, 'other', 20), item(was, mine, at)); expect((r.result.data as { prefs: { tree: { used: number } } }).prefs.tree.used, `at ${at}`).toBe(6); expect(r.write).not.toBeNull(); }
    // The one that was earlier keeps the other device's choice as before, and only adds its growth.
    expect((mergeOut(rec(theirs, 'other', 20), item(was, mine, 5)).result.data as { prefs: object }).prefs).toEqual({ scene: 'lotus', tree: { ...t0, used: 6 } });
    // My own choice does not take away what the other device watered.
    expect((mergeOut(rec({ tree: { ...t0, used: 9 } }, 'other', 20), item(was, { scene: 'monsoon', tree: { ...t0, used: 2 } }, 50)).result.data as { prefs: object }).prefs).toEqual({ scene: 'monsoon', tree: { ...t0, used: 9 } });
  });
  test('nothing changes for settings without a tree', () => { const r = mergeOut(rec({ scene: 'lotus' }, 'other', 20), item({}, { scene: 'monsoon' }, 5)); expect(r.write).toBeNull(); expect(r.conflict).not.toBeNull(); });
});
test('5.4.2 the tree is checked before it is saved', () => { const say = (tree: unknown) => problem({ id: 'settings', type: 'settings', day: null, data: { prefs: { tree } } } as never); expect(say({ since: '2027-02-08', used: 61, grove: [{ from: '2027-02-08', to: '2027-03-20' }] })).toBeNull(); for (const bad of [null, 3, { used: 1, grove: [] }, { since: 'x', used: 1, grove: [] }, { since: '2027-02-08', used: -1, grove: [] }, { since: '2027-02-08', used: 1.5, grove: [] }, { since: '2027-02-08', used: 1, grove: [{ from: '2027-02-08' }] }, { since: '2027-02-08', used: 1, grove: {} }]) expect(say(bad), JSON.stringify(bad)).toBe('Check the tree.'); });
