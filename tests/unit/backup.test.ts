import 'fake-indexeddb/auto';
import { afterEach, describe, expect, test } from 'vitest';
import { JarvisDb, type AnyRec } from '../../src/data/db';
import { Store } from '../../src/data/store';
import { KEEP_OLD_SET, Sync } from '../../src/data/sync';
import { canonical, checkFile, checksum, makeBackup, stamp, type Backup } from '../../src/data/backup';
import { before, begin, carryOn, chunk, eraseCloud, giveUp, goBack, pending, RestoreError } from '../../src/data/restore';
import { setName, setNo } from '../../src/data/cloud';
import { TYPES, type RecType } from '../../src/data/schema.gen';
import { DATED } from '../../src/data/validate';
import { FakeCloud, type Fault } from '../fake-cloud';
import { SAMPLES } from '../samples';

let n = 0; const open: Store[] = [], clock = { t: Date.parse('2027-02-10T06:00:00Z') }, tick = () => {};
const cloudOf = () => { const c = new FakeCloud(); c.now = () => clock.t; return c; };
function device(cloud: FakeCloud, dbName = `b-${++n}`) { const store = new Store(new JarvisDb(dbName), { now: () => clock.t, today: () => '2027-02-10', deviceId: `d${n}` }); open.push(store); return { store, sync: new Sync(store, cloud), dbName }; }
afterEach(async () => { clock.t = Date.parse('2027-02-10T06:00:00Z'); for (const s of open.splice(0)) { s.close(); await s.db.delete(); } });
/** One record of every kind, edits with earlier versions, and one in the bin. */
async function filled(cloud: FakeCloud) {
  const d = device(cloud); for (const type of Object.keys(TYPES) as RecType[]) await d.store.commit([{ put: { type, id: type === 'day' ? 'day_2027-02-09' : type === 'mealDay' ? 'meal_2027-02-09' : type === 'settings' ? 'settings' : type === 'emergency' ? 'emergency' : type === 'handoff' ? 'HOF-20270209-0001-ABCD' : undefined, day: DATED.has(type) ? '2027-02-09' : null, data: SAMPLES[type] } } as never]);
  const t = await d.store.add('txn', { kind: 'expense', amount: 5000, note: 'tea' }, '2027-02-09'); await d.sync.run(); clock.t += 1000; await d.store.edit('txn', t.ids[0]!, x => ({ ...x, amount: 7000 })); const g = await d.store.add('task', { title: 'gone' }); await d.sync.run(); clock.t += 1000; await d.store.remove(g.ids[0]!); await d.sync.run(); return d;
}
const text = (b: Backup) => JSON.stringify(b), all = async (s: Store) => { const m = await makeBackup(s, null); return canonical({ r: m.backup.records, v: m.backup.versions }); };
const load = async (t: string) => { const c = await checkFile(t); if (!c.ok) throw new Error(c.why); return c.backup; };

describe('FR-SYS-06 export', () => {
  test('NFR-13 1: every kind of record, the bin and earlier versions, with counts, versions of the format and a checksum', async () => {
    const c = cloudOf(), a = await filled(c), { backup: b, waiting, partial } = await makeBackup(a.store, c); expect([b.format, b.formatVersion, b.schemaVersion, waiting, partial]).toEqual(['jarvis-backup', 1, 1, 0, false]); expect(Object.keys(b.counts).sort()).toEqual(Object.keys(TYPES).sort()); expect(b.records).toHaveLength(Object.keys(TYPES).length + 2); expect(b.records.some(r => r.deletedAt !== null)).toBe(true); expect(b.versions.length).toBeGreaterThanOrEqual(2); expect(b.checksum).toMatch(/^[0-9a-f]{64}$/); expect((await checkFile(text(b))).ok).toBe(true); expect(stamp(new Date(2027, 0, 5, 7, 8, 9))).toMatch(/^2027-01-05T07:08:09[+-]\d\d:\d\d$/);
  });
  test('waiting changes are in the file and counted; versions that only the cloud has are fetched, or their absence is said', async () => {
    const c = cloudOf(), a = await filled(c), b = device(c); await b.sync.run(); expect(await b.store.db.versions.count()).toBe(0); const full = await makeBackup(b.store, c); expect(full.backup.checksum).toBe((await makeBackup(a.store, c)).backup.checksum); c.fault = () => 'before'; await b.store.add('task', { title: 'offline' }); const off = await makeBackup(b.store, c); expect([off.waiting, off.partial]).toEqual([1, true]); expect(off.backup.records.some(r => (r.data as { title?: string }).title === 'offline')).toBe(true);
  });
});
describe('FR-SYS-07 restore', () => {
  test('1: a damaged, foreign, newer or incomplete file is refused with a reason', async () => {
    const c = cloudOf(), b = (await makeBackup((await filled(c)).store, c)).backup, why = async (f: unknown) => { const r = await checkFile(typeof f === 'string' ? f : JSON.stringify(f)); return r.ok ? 'ok' : r.why; }, edit = async (f: (x: Backup) => void, sum = true) => { const x = structuredClone(b); f(x); if (sum) x.checksum = await checksum(x.records, x.versions); return why(x); };
    expect(await why(text(b).slice(0, -20))).toContain('not complete'); expect(await why([])).toContain('not a Jarvis backup'); expect(await why({ ...b, formatVersion: 2 })).toContain('newer Jarvis'); expect(await why({ ...b, schemaVersion: 9 })).toContain('newer Jarvis'); expect(await why({ ...b, versions: undefined })).toContain('missing parts'); expect(await why({ ...b, records: [1] })).toContain('missing parts');
    expect(await edit(x => { (x.records.find(r => r.type === 'txn')!.data as { amount: number }).amount++; }, false)).toContain('checksum is not right'); expect(await edit(x => { x.records.push(x.records[0]!); })).toContain('same ID'); expect(await edit(x => { (x.records[0] as { type: string }).type = 'virus'; })).toContain('does not know: virus'); expect(await edit(x => { (x.records.find(r => r.type === 'txn')!.data as { amount: number }).amount = 1.5; })).toContain('is not valid'); expect(await edit(x => { x.versions.push(x.versions[0]!); })).toContain('earlier version'); expect(await edit(() => {})).toBe('ok');
  });
  test('3: export, then restore into an empty account: identical records and versions', async () => {
    const one = cloudOf(), a = await filled(one), file = text((await makeBackup(a.store, one)).backup), two = cloudOf(), b = device(two); await b.sync.run(); const back = await load(file); await begin(b.store, two, back); const seen: number[] = []; await carryOn(b.store, two, b.sync, s => seen.push(s)); expect(two.meta).toMatchObject({ activeSet: 's1', deleting: false }); const again = await makeBackup(b.store, two); expect(again.backup.checksum).toBe(back.checksum); expect(await all(b.store)).toBe(await all(a.store)); expect(seen.at(-1)).toBe(1); expect(await pending(b.store)).toBeUndefined();
  });
  test('4: broken at any step, nothing changes; carried on later, it ends the same', async () => {
    const one = cloudOf(), file = text((await makeBackup((await filled(one)).store, one)).backup), back = await load(file);
    for (const kind of ['before', 'quota', 'after'] as Fault[]) for (let at = 0; at < 40; at++) {
      const c = cloudOf(), d = device(c); await d.store.add('task', { title: 'present' }); await d.sync.run(); const was = await all(d.store); await begin(d.store, c, back); let i = 0, hit = false; c.fault = () => (i++ === at ? ((hit = true), kind) : 'none'); let failed = false; try { await carryOn(d.store, c, d.sync, tick); } catch { failed = true; } c.fault = () => 'none'; if (!hit) break;
      if (failed && c.meta!.activeSet === 'main') { await d.sync.run(); expect(await all(d.store), `${kind} at ${at}`).toBe(was); await carryOn(d.store, c, d.sync, tick); } await d.sync.run(); expect(c.meta!.activeSet).toBe('s1'); expect((await makeBackup(d.store, c)).backup.checksum, `${kind} at ${at}`).toBe(back.checksum);
    }
  });
  test('a write that got lost is found by reading back; the present records stay', async () => {
    const one = cloudOf(), back = (await makeBackup((await filled(one)).store, one)).backup, c = cloudOf(), d = device(c); await d.store.add('task', { title: 'present' }); await d.sync.run(); await begin(d.store, c, back); const real = c.writeBatch.bind(c); c.writeBatch = async (s, r, v) => { await real(s, r.slice(1), v); }; await expect(carryOn(d.store, c, d.sync, tick)).rejects.toThrow('did not match the file'); expect(c.meta!.activeSet).toBe('main'); c.writeBatch = real; await carryOn(d.store, c, d.sync, tick); expect(c.meta!.activeSet).toBe('s1');
  });
  test('the other device follows; its waiting entry is not lost; going back works for 7 days, then the old set is removed', async () => {
    const c = cloudOf(), a = await filled(c), back = (await makeBackup(a.store, c)).backup, b = device(c); await b.sync.run(); await a.store.add('task', { title: 'after the backup' }); await a.sync.run(); await b.store.add('task', { title: 'typed offline' }); await begin(a.store, c, back); await carryOn(a.store, c, a.sync, tick); await b.sync.run(); await b.sync.run(); const titles = async (s: Store) => (await s.db.records.toArray()).filter(r => r.type === 'task').map(r => (r.data as { title: string }).title).sort(); await a.sync.run(); expect(await titles(a.store)).toContain('typed offline'); expect(await titles(a.store)).not.toContain('after the backup'); expect(await titles(b.store)).toEqual(await titles(a.store));
    expect(await before(a.store, c)).toMatchObject({ set: 'main' }); await goBack(a.store, c, a.sync); expect(await titles(a.store)).toContain('after the backup'); expect(await before(a.store, c)).toBeNull(); await expect(goBack(a.store, c, a.sync)).rejects.toThrow('not there any more'); expect(await c.isEmpty('s1')).toBe(false); clock.t += KEEP_OLD_SET + 1000; await b.sync.run(); expect(await c.isEmpty('s1')).toBe(true); expect(await titles(b.store)).toContain('after the backup');
  });
  test('restored or deleted elsewhere meanwhile: this restore stops without a change', async () => {
    const c = cloudOf(), a = await filled(c), back = (await makeBackup(a.store, c)).backup; await begin(a.store, c, back); c.meta = { ...c.meta!, activeSet: 's7' }; await expect(carryOn(a.store, c, a.sync, tick)).rejects.toThrow(RestoreError); expect(c.meta.activeSet).toBe('s7'); expect(await pending(a.store)).toBeUndefined(); await carryOn(a.store, c, a.sync, tick); c.meta = null; await expect(begin(a.store, c, back)).rejects.toThrow('could not be reached'); await giveUp(a.store);
  });
  test('batches hold at most 200, and few of the heavy ones; sets are numbered', () => { const l = Array.from({ length: 450 }, (_, i) => ({ i })), big = Array.from({ length: 30 }, () => ({ b: 'x'.repeat(270_000) })); expect([chunk(l).length, chunk(l, 400).length, chunk(big).length, chunk([{ b: 'x'.repeat(5_000_000) }]).length]).toEqual([200, 50, 14, 1]); expect([setNo('main'), setNo('s12'), setNo('odd'), setName(0), setName(3)]).toEqual([0, 12, 0, 'main', 's3']); });
});
describe('FR-SYS-10 delete everything', () => {
  test('3: nothing remains in any set, also after breaks at every step; another device stops and brings nothing back', async () => {
    for (let every = 2; every < 9; every++) {
      const c = cloudOf(), a = await filled(c), b = device(c); await b.sync.run(); await begin(a.store, c, (await makeBackup(a.store, c)).backup); await carryOn(a.store, c, a.sync, tick); await b.sync.run(); await b.store.add('task', { title: 'too late' }); let i = 0, breaks = 0; c.fault = () => (++i % every === 0 && ++breaks <= 12 ? 'quota' : 'none'); let rounds = 0; for (;;) { try { await eraseCloud(c, tick); break; } catch { rounds++; expect(rounds).toBeLessThan(60); } } c.fault = () => 'none';
      expect(c.meta).toBeNull(); expect([...c.recs.values()].every(m => m.size === 0) && [...c.vers.values()].every(m => m.size === 0)).toBe(true); await b.sync.run(); expect(b.sync.phase.value).toBe('gone'); expect(c.meta).toBeNull(); expect([...c.recs.values()].every(m => m.size === 0)).toBe(true); expect(b.store.waiting.value).toBe(1);
    }
  });
  test('while it is going on, other devices neither send nor receive', async () => { const c = cloudOf(), a = await filled(c); c.meta = { ...c.meta!, deleting: true }; await a.store.add('task', { title: 'x' }); const w = c.writes; await a.sync.run(); expect([a.sync.phase.value, c.writes, a.store.waiting.value]).toEqual(['deleting', w, 1]); await eraseCloud(c, tick); await eraseCloud(c, tick); expect(c.meta).toBeNull(); });
});
test('canonical text: order of keys does not matter, undefined does not count', () => { expect(canonical({ b: 1, a: [undefined, null, 'x'], c: undefined })).toBe('{"a":[null,null,"x"],"b":1}'); expect(canonical({ a: { d: 1, c: 2 } } as unknown as AnyRec)).toBe(canonical({ a: { c: 2, d: 1 } })); });
