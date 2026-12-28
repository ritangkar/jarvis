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
