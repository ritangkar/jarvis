import 'fake-indexeddb/auto';
import { afterEach, expect, test } from 'vitest';
import { JarvisDb, type AnyRec } from '../../src/data/db';
import { Store } from '../../src/data/store';
import { upgrade, type Steps } from '../../src/data/migrate';
import { TYPES, type RecType } from '../../src/data/schema.gen';
import { KINDS, titleOf } from '../../src/areas/shared/names';
import { SAMPLES } from '../samples';
import { layoutTree, ticks, twoLines } from '../../src/design/charts';

const open: Store[] = []; let n = 0;
const make = (today: string, db = `m-${++n}`): Store => { const s = new Store(new JarvisDb(db), { now: () => 1_800_000_000_000, today: () => today, deviceId: 'd' }); open.push(s); return s; };
afterEach(async () => { for (const s of open.splice(0)) { s.close(); await s.db.delete(); } });

test('NFR-09 T-NFR-09 migration: each step runs once, in order, and nothing else changes', () => {
  const steps: Steps = { task: { 1: d => ({ ...d, notes: `${d.notes ?? ''}a` }), 2: d => ({ ...d, notes: `${d.notes}b` }) } };
  const r = { id: 't', type: 'task', v: 1, day: null, createdAt: 1, editedAt: 2, editedBy: 'd', syncedAt: 3, opId: 'o', deletedAt: null, data: { title: 'x' } } as AnyRec, before = structuredClone(r);
  const up = upgrade(r, steps, 3); expect(up).toEqual({ ...r, v: 3, data: { title: 'x', notes: 'ab' } }); expect(r).toEqual(before);
  expect(upgrade(up, steps, 3)).toBe(up); expect(upgrade({ ...r, type: 'note' } as AnyRec, steps, 3).data).toEqual({ title: 'x' });
});
test('FR-SYS-17: daily logs from 1 January 2027 to today; later corrections of the same day are fine', async () => {
  const s = make('2027-02-10'), log = (day: string) => s.add('txn', { kind: 'expense', amount: 100 }, day);
  const { ids } = await log('2027-01-01'); await expect(log('2026-12-31')).rejects.toThrow('1 January 2027'); await expect(log('2027-02-11')).rejects.toThrow("hasn't come yet");
  await s.edit('txn', ids[0]!, d => ({ ...d, amount: 200 })); await s.add('task', { title: 'later', date: '2027-05-01' }); expect(await s.db.records.count()).toBe(2);
});
test('FR-SYS-04: an unfinished form survives closing the app', async () => {
  const s = make('2027-02-10', 'draft-db'); await s.setDraft('task', { title: 'half' }); s.close(); const again = make('2027-02-10', 'draft-db'); await again.db.open(); expect(await again.draft('task')).toEqual({ title: 'half' });
  await again.setDraft('task', undefined); expect(await again.draft('task')).toBeUndefined();
});
test('FR-SYS-09 NFR-12: every record type has a readable name', () => {
  for (const type of Object.keys(TYPES) as RecType[]) { const t = titleOf({ type, day: '2027-01-08', data: SAMPLES[type] } as AnyRec); expect(t, type).toMatch(/\S/); expect(t, type).not.toMatch(/undefined|NaN|\[object/); expect(KINDS[type].name).toBeTruthy(); }
});
test('NFR-07 charts: round steps, a tidy tree, labels on two lines', () => {
  expect(ticks(0, 1400, true)).toEqual([0, 500, 1000, 1500]); expect(ticks(-250, 100, true)).toEqual([-400, -200, 0, 200]); expect(ticks(5, 5, false).length).toBeGreaterThan(1); expect(ticks(0, 0, true)[0]).toBe(0);
  const roots = [{ id: 'a', label: 'A', kids: [{ id: 'b', label: 'B' }, { id: 'c', label: 'C' }] }, { id: 'd', label: 'D' }];
  expect(layoutTree(roots, new Set(['a'])).list.map(p => [p.node.id, p.y / 74])).toEqual([['a', 0.5], ['b', 0], ['c', 1], ['d', 2]]); expect(layoutTree(roots, new Set()).list).toHaveLength(2);
  expect(twoLines('Short')).toEqual(['Short', '', false]); expect(twoLines('Walk eight kilometres without a break')).toEqual(['Walk eight kilometres', 'without a break', false]); expect(twoLines('x'.repeat(80))[2]).toBe(true);
});
