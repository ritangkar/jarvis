// The app's own store and sync against Google's emulator with the real rules: what the phones will do.
import 'fake-indexeddb/auto';
import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, expect, test } from 'vitest';
import { initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing';
import { deleteApp, initializeApp, type FirebaseApp } from 'firebase/app';
import { connectFirestoreEmulator, getFirestore } from 'firebase/firestore/lite';
import { fillRules } from '../../src/auth/rules-text';
import { FirestoreCloud } from '../../src/data/firestore';
import { JarvisDb } from '../../src/data/db';
import { Store, type Op } from '../../src/data/store';
import { Sync } from '../../src/data/sync';
import { TYPES, type RecType } from '../../src/data/schema.gen';
import { makeBackup } from '../../src/data/backup';
import { begin, carryOn, eraseCloud, goBack } from '../../src/data/restore';
import { SAMPLES } from '../samples';

const OWNER = 'ownerUid123', PROJECT = 'demo-roundtrip', apps: FirebaseApp[] = []; let env: RulesTestEnvironment, n = 0;
beforeAll(async () => { env = await initializeTestEnvironment({ projectId: PROJECT, firestore: { host: '127.0.0.1', port: 8085, rules: fillRules(readFileSync('firebase/firestore.rules.template', 'utf8'), OWNER) } }); await env.clearFirestore(); });
afterAll(async () => { await Promise.all(apps.map(a => deleteApp(a))); await env.cleanup(); });
function device(uid = OWNER) {
  const app = initializeApp({ projectId: PROJECT, apiKey: 'demo' }, `d${++n}`); apps.push(app);
  const fs = getFirestore(app); connectFirestoreEmulator(fs, '127.0.0.1', 8085, { mockUserToken: { sub: uid } });
  const store = new Store(new JarvisDb(`rt-${n}`), { now: () => Date.now(), today: () => '2027-01-08', deviceId: `d${n}` }), cloud = new FirestoreCloud(fs, uid);
  return { store, cloud, sync: new Sync(store, cloud, `l${n}`) };
}
test('FR-SYS-04 FR-SYS-05: one record of every type goes up and comes down the same', async () => {
  const a = device(), b = device(), types = Object.keys(TYPES) as RecType[];
  await a.store.commit(types.map(t => ({ put: { type: t, day: '2027-01-08', data: SAMPLES[t] } } as unknown as Op)));
  await a.sync.run(); expect([a.sync.phase.value, a.store.waiting.value, a.store.attention.value]).toEqual(['idle', 0, 0]);
  await b.sync.run(); expect(b.sync.phase.value).toBe('idle');
  const strip = (r: object) => ({ ...r, syncedAt: null, linkIds: null }), read = async (d: typeof a) => (await d.store.db.records.orderBy('id').toArray()).map(strip);
  const [x, y] = [await read(a), await read(b)]; expect(y).toHaveLength(types.length); expect(y).toEqual(x);
});
test('FR-SYS-05 FR-SYS-14: edits on two devices, an atomic group, the bin and old versions', async () => {
  const a = device(), b = device(); await a.sync.run(); await b.sync.run();
  const { ids } = await a.store.commit([1, 2, 3].map(i => ({ put: { type: 'txn', day: '2027-01-08', data: { kind: 'expense', amount: i * 100, note: `n${i}` } } } as Op)), { atomic: true });
  await a.sync.run(); await b.sync.run();
  await a.store.edit('txn', ids[0]!, d => ({ ...d, amount: 500 })); await a.sync.run();
  await b.store.edit('txn', ids[0]!, d => ({ ...d, note: 'later' })); await b.sync.run(); await a.sync.run();
  expect((await a.store.get(ids[0]!))!.data).toEqual((await b.store.get(ids[0]!))!.data);
  await b.store.remove(ids[1]!); await b.sync.run(); await a.sync.run(); expect((await a.store.get(ids[1]!))!.deletedAt).not.toBeNull();
  await a.sync.fetchVersions(ids[0]!); expect((await a.store.versionsOf(ids[0]!)).length).toBeGreaterThan(0);
  expect([a.sync.phase.value, b.sync.phase.value, a.store.waiting.value, b.store.waiting.value]).toEqual(['idle', 'idle', 0, 0]);
});
test('FR-SYS-02: another account is refused and its entry stays on its own device', async () => {
  const s = device('stranger99'); await s.store.add('task', { title: 'x' }); await s.sync.run(); expect([s.sync.phase.value, s.store.waiting.value]).toEqual(['refused', 1]);
});
test('FR-SYS-06 FR-SYS-07 FR-SYS-10: backup, restore, going back and deleting everything under the real rules', async () => {
  await env.clearFirestore(); const a = device(), types = Object.keys(TYPES) as RecType[]; await a.store.commit(types.map(t => ({ put: { type: t, day: '2027-01-08', data: SAMPLES[t] } } as unknown as Op))); const t = await a.store.add('txn', { kind: 'expense', amount: 5000 }, '2027-01-08'); await a.sync.run(); await a.store.edit('txn', t.ids[0]!, x => ({ ...x, amount: 6000 })); const g = await a.store.add('task', { title: 'gone' }); await a.sync.run(); await a.store.remove(g.ids[0]!); await a.sync.run(); expect(a.store.waiting.value).toBe(0);
  const back = (await makeBackup(a.store, a.cloud)).backup; expect(back.versions.length).toBeGreaterThan(0); await a.store.add('task', { title: 'after' }); await a.sync.run(); await begin(a.store, a.cloud, back); await carryOn(a.store, a.cloud, a.sync, () => {}); expect((await a.cloud.state())!.activeSet).toBe('s1'); expect((await makeBackup(a.store, a.cloud)).backup.checksum).toBe(back.checksum);
  const b = device(); await b.sync.run(); expect((await makeBackup(b.store, b.cloud)).backup.checksum).toBe(back.checksum); await goBack(a.store, a.cloud, a.sync); expect((await a.store.db.records.toArray()).some(r => (r.data as { title?: string }).title === 'after')).toBe(true);
  await eraseCloud(a.cloud, () => {}); expect(await a.cloud.state()).toBeNull(); for (const s of ['main', 's1', 's2']) expect(await a.cloud.isEmpty(s)).toBe(true); await b.store.add('task', { title: 'late' }); await b.sync.run(); expect(b.sync.phase.value).toBe('gone'); expect(await a.cloud.isEmpty('s1')).toBe(true);
}, 60_000);
test('FR-SYS-07 FR-SYS-02: nobody else can restore or delete, and living records of the set in use can\'t be removed', async () => {
  await env.clearFirestore(); const a = device(), x = device('someoneElse'); const t = await a.store.add('task', { title: 'mine' }); await a.sync.run(); const theirs = new FirestoreCloud((x.cloud as unknown as { fs: never }).fs, OWNER); for (const f of [() => theirs.setState({ schema: 1, activeSet: 's1', deleting: true }), () => theirs.clearSet('main'), () => theirs.dropState(), () => theirs.isEmpty('main')]) await expect(f()).rejects.toMatchObject({ code: 'refused' }); await expect(a.cloud.clearSet('main')).rejects.toMatchObject({ code: 'refused' }); await expect(a.cloud.dropState()).rejects.toMatchObject({ code: 'refused' }); expect(await a.cloud.isEmpty('main')).toBe(false); expect(t.ids).toHaveLength(1);
});
