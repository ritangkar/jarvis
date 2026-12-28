import 'fake-indexeddb/auto';
import { effect } from '@preact/signals';
import { afterEach, expect, test } from 'vitest';
import { JarvisDb } from '../../src/data/db';
import { SaveError, Store, type Op } from '../../src/data/store';
import { Sync } from '../../src/data/sync';
import { FakeCloud } from '../fake-cloud';

let n = 0; const open: Store[] = [];
const clock = { t: Date.parse('2027-01-08T06:00:00Z') };
function device(cloud: FakeCloud, name = `d${++n}`, dbName = `t-${++n}`) {
  const store = new Store(new JarvisDb(dbName), { now: () => clock.t, today: () => '2027-01-08', deviceId: name });
  open.push(store); return { store, sync: new Sync(store, cloud), dbName, name };
}
type Dev = ReturnType<typeof device>;
afterEach(async () => { for (const s of open.splice(0)) { s.close(); await s.db.delete(); } });
const tap = (d: Dev, id: string, ml = 250) => d.store.commit([{ edit: 'day_2027-01-08', type: 'day', day: '2027-01-08', change: (x: any) => ({ ...x, water: { ...x.water, [id]: ml } }) }]);
const water = async (d: Dev) => Object.values(((await d.store.get('day_2027-01-08'))?.data as any)?.water ?? {}).reduce((a: number, b: any) => a + b, 0);

test('FR-SYS-04: saved offline, shown as waiting, then synced once', async () => {
  const c = new FakeCloud(), a = device(c); c.fault = () => 'before';
  await a.store.add('task', { title: 'Buy flowers' }); await a.sync.run();
  expect([a.store.waiting.value, a.sync.phase.value, c.writes]).toEqual([1, 'offline', 0]);
  c.fault = () => 'none'; await a.sync.run(); await a.sync.run();
  expect([a.store.waiting.value, a.sync.phase.value, c.writes]).toEqual([0, 'idle', 1]);
});
test('FR-SYS-05: water from two devices adds up; undo removes only its own tap', async () => {
  const c = new FakeCloud(), a = device(c), b = device(c);
  await tap(a, 'w1'); const second = await tap(a, 'w2'); await tap(b, 'w3', 300);
  await a.sync.run(); await b.sync.run(); await a.sync.run();
  expect([await water(a), await water(b)]).toEqual([800, 800]);
  await tap(a, 'w4', 100); await second.undo(); await a.sync.run(); await b.sync.run();
  expect([await water(a), await water(b)]).toEqual([650, 650]);
});
test('FR-SYS-05: the later edit wins and the other copy can be seen and restored', async () => {
  const c = new FakeCloud(), a = device(c), b = device(c);
  const { ids: [id] } = await a.store.add('note', { text: 'first', kind: 'note' }); await a.sync.run(); await b.sync.run();
  clock.t += 1000; await a.store.edit('note', id!, d => ({ ...d, text: 'from A' }));
  clock.t += 1000; await b.store.edit('note', id!, d => ({ ...d, text: 'from B' }));
  await b.sync.run(); await a.sync.run(); await b.sync.run();
  for (const d of [a, b]) expect((await d.store.get(id!))!.data).toMatchObject({ text: 'from B' });
  await b.sync.fetchVersions(id!);
  const lost = (await b.store.versionsOf(id!)).find(v => v.reason === 'conflict')!;
  expect(lost.before!.data).toMatchObject({ text: 'from A' });
  await b.store.revert(lost); await b.sync.run(); await a.sync.run();
  expect((await a.store.get(id!))!.data).toMatchObject({ text: 'from A' });
});
test('NFR-09 FR-SYS-14: a money edit keeps the earlier version with its time', async () => {
  const c = new FakeCloud(), a = device(c);
  const { ids: [id] } = await a.store.add('txn', { kind: 'expense', amount: 15000, note: 'coffee' }, '2027-01-08');
  clock.t += 5; await a.store.edit('txn', id!, d => ({ ...d, amount: 16000 })); await a.sync.run();
  const [v] = await a.store.versionsOf(id!); expect(v!.before!.data).toMatchObject({ amount: 15000 }); expect(v!.editedAt).toBeGreaterThan(0);
  expect(c.verSet('main').size).toBe(1);
});
test('FR-SYS-09: bin, restore, undo, and removal after 30 days without a server', async () => {
  const c = new FakeCloud(), a = device(c), b = device(c);
  const { ids: [id] } = await a.store.add('task', { title: 'x' }); await a.store.load(['task']);
  const d = await a.store.remove(id!); expect(a.store.all('task').length).toBe(0);
  await d.undo(); expect(a.store.all('task').length).toBe(1);
  await a.store.remove(id!); await a.sync.run(); await b.sync.run();
  clock.t += 29 * 864e5; await a.sync.run(); expect(c.set('main').size).toBe(1);
  await a.store.commit([{ unbin: id! }]); expect(a.store.all('task').length).toBe(1); await a.store.remove(id!); await a.sync.run();
  clock.t += 31 * 864e5; await a.sync.run(); await b.sync.run();
  expect([c.set('main').size, await a.store.db.records.count(), await b.store.db.records.count()]).toEqual([0, 0, 0]);
});
test('FR-SYS-04: a repeated send after a lost answer never doubles a record', async () => {
  const c = new FakeCloud(), a = device(c), b = device(c); let once = true;
  await a.sync.run(); c.fault = () => 'none';
  const { ids: [id] } = await a.store.add('txn', { kind: 'expense', amount: 15000 }, '2027-01-08');
  const real = c.transact.bind(c); c.transact = async (s, f) => { const r = await real(s, f); if (once) { once = false; const { CloudError } = await import('../../src/data/cloud'); throw new CloudError('offline'); } return r; };
  await a.sync.run(); expect(a.store.waiting.value).toBe(1);
  await b.sync.run(); clock.t += 10; await b.store.edit('txn', id!, d => ({ ...d, amount: 20000 })); await b.sync.run();
  await a.sync.run(); expect(c.set('main').size).toBe(1);
  expect((await a.store.get(id!))!.data).toMatchObject({ amount: 20000 }); expect(a.store.waiting.value).toBe(0);
});
test('NFR-02: at the daily limit everything stays and syncs later', async () => {
  const c = new FakeCloud(), a = device(c); c.fault = () => 'quota'; await tap(a, 'w1'); await a.sync.run();
  expect([a.sync.phase.value, a.store.waiting.value]).toEqual(['quota', 1]); c.fault = () => 'none'; await a.sync.run(); expect(a.store.waiting.value).toBe(0);
});
test('10 s5.3: refused account keeps everything; one refused change moves to "needs attention"', async () => {
  const c = new FakeCloud(), a = device(c); c.fault = () => 'refused'; await a.store.add('task', { title: 'ok' }); await a.sync.run();
  expect([a.sync.phase.value, a.store.waiting.value, a.store.attention.value]).toEqual(['refused', 1, 0]);
  c.fault = () => 'none'; c.refuse = r => (r.data as any).title === 'bad'; const { ids: [bad] } = await a.store.add('task', { title: 'bad' }); await a.sync.run();
  expect([a.sync.phase.value, a.store.waiting.value, a.store.attention.value]).toEqual(['idle', 0, 1]);
  await a.store.edit('task', bad!, d => ({ ...d, title: 'better' })); await a.sync.run();
  expect([a.store.attention.value, a.store.waiting.value, c.set('main').size]).toEqual([0, 0, 2]);
});
test('10 s5.3: a group is sent whole or not at all; more than 100 is refused', async () => {
  const c = new FakeCloud(), a = device(c); c.refuse = r => (r.data as any).title === 't3';
  const ops = (k: number): Op[] => Array.from({ length: k }, (_, i) => ({ put: { type: 'task', data: { title: `t${i}` } } }) as Op);
  await a.store.commit(ops(5), { atomic: true }); await a.sync.run(); expect([c.set('main').size, a.store.attention.value]).toEqual([0, 5]);
  await expect(a.store.commit(ops(101), { atomic: true })).rejects.toThrow(SaveError); expect(await a.store.db.records.count()).toBe(5);
});
test('10 s5.4: 25 days away sends first, then downloads again; purged records stay gone', async () => {
  const c = new FakeCloud(), a = device(c), b = device(c);
  const { ids: [id] } = await a.store.add('task', { title: 'old' }); await a.sync.run(); await b.sync.run();
  await a.store.remove(id!); await a.sync.run(); clock.t += 31 * 864e5; await a.sync.run();
  await tap(b, 'late'); await b.sync.run();
  expect([await b.store.db.records.count(), await water(b), c.set('main').size]).toEqual([1, 250, 1]);
});
test('10 s5.4: a restore elsewhere moves waiting edits to the new set', async () => {
  const c = new FakeCloud(), a = device(c); await a.store.add('task', { title: 'old set' }); await a.sync.run();
  c.meta = { schema: 1, activeSet: 'r2', deleting: false }; await tap(a, 'w9'); await a.sync.run();
  expect([c.set('r2').size, await a.store.db.records.count(), await water(a)]).toEqual([1, 1, 250]);
});
test('10 s8.4: an older app does not write to newer data', async () => {
  const c = new FakeCloud(), a = device(c); c.meta = { schema: 99, activeSet: 'main', deleting: false }; await tap(a, 'x'); await a.sync.run();
  expect([a.sync.phase.value, c.writes, a.store.waiting.value]).toEqual(['update', 0, 1]);
});

test('NFR-12: a new entry is never shown without its waiting mark, not even for a moment', async () => {
  const a = device(new FakeCloud()); await a.store.load(['note']); const seen: boolean[] = [];
  const stop = effect(() => { for (const r of a.store.all('note')) seen.push(a.store.unsynced.value.has(r.id)); });
  await a.store.add('note', { text: 'x', kind: 'note' }); stop(); expect(seen.length).toBeGreaterThan(0); expect(seen).not.toContain(false);
});
test('FR-SYS-05 NFR-12: the clock is compared with the server only once a change of this start has gone through', async () => {
  const c = new FakeCloud(), a = device(c); await a.sync.run(); expect(a.sync.clockGap.value).toBeNull();
  c.time = clock.t + 600_000; await a.store.add('task', { title: 'x' }); await a.sync.run(); await a.sync.run(); expect(Math.round(a.sync.clockGap.value! / 60_000)).toBe(10);
  clock.t = c.time; await a.store.add('task', { title: 'y' }); await a.sync.run(); await a.sync.run(); expect(Math.round(a.sync.clockGap.value! / 60_000)).toBe(0);
});
