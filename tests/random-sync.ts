// RISK-18. Two devices, random edits, drops before and after arrival, restarts, and edits made in the middle of a send.
import 'fake-indexeddb/auto';
import { expect } from 'vitest';
import { JarvisDb } from '../src/data/db';
import { Store } from '../src/data/store';
import { Sync } from '../src/data/sync';
import { FakeCloud, type Fault } from './fake-cloud';

let n = 0;
function device(cloud: FakeCloud, name: string, dbName = `r-${++n}`) {
  const store = new Store(new JarvisDb(dbName), { now: () => 0, today: () => '2027-01-08', deviceId: name });
  return { store, sync: new Sync(store, cloud), dbName, name };
}
type Dev = ReturnType<typeof device>;
const tap = (d: Dev, id: string, ml: number) => d.store.commit([{ edit: 'day_2027-01-08', type: 'day', day: '2027-01-08', change: (x: any) => ({ ...x, water: { ...x.water, [id]: ml } }) }]);
const water = async (d: Dev) => Object.values(((await d.store.get('day_2027-01-08'))?.data as any)?.water ?? {}).reduce((a: number, b: any) => a + b, 0);
const live = async (d: Dev) => (await d.store.db.records.toArray()).map(({ linkIds: _l, syncedAt: _s, ...r }) => r).sort((a, b) => a.id.localeCompare(b.id));
const START = Date.parse('2027-01-08T06:00:00Z');

export async function randomRuns(shard: number, shards: number, runs: number): Promise<void> {
  for (let seed = shard; seed < runs; seed += shards) {
    let s = seed * 7919 + 13; const rnd = (k: number) => (s = (s * 1103515245 + 12345) % 2147483648) % k;
    const c = new FakeCloud(); c.fault = () => (['none', 'none', 'none', 'before', 'after', 'quota'] as Fault[])[rnd(6)]!;
    let devs = [device(c, 'A'), device(c, 'B')]; const taps = new Map<string, number>(), notes = new Set<string>(), money = new Set<string>(); let t = START;
    for (const d of devs) (d.store.env as any).now = () => t;
    for (let step = 0; step < 24; step++) {
      t += rnd(5) * 100; const k = rnd(2), d = devs[k]!;
      const act = async () => { switch (rnd(7)) {
        case 0: case 1: { const id = `w${step}${rnd(1e6)}`, ml = 100 + rnd(300); taps.set(id, ml); await tap(d, id, ml); break; }
        case 2: { const { ids } = await d.store.add('txn', { kind: 'expense', amount: 100 + rnd(9999) }, '2027-01-08'); money.add(ids[0]!); break; }
        case 3: { const all = await d.store.db.records.where('type').equals('note').toArray(); const text = `text ${step}`;
          if (all.length) { const r = all[rnd(all.length)]!; await d.store.edit('note', r.id, x => ({ ...x, text })); } else notes.add((await d.store.add('note', { text, kind: 'note' })).ids[0]!); break; }
        case 4: { await d.store.commit([{ edit: 'list_x', type: 'list', change: (x: any) => ({ name: 'Shop', ...x, items: { ...x.items, [`i${rnd(4)}`]: { text: `v${step}` } } }) }]); break; }
        case 5: await d.store.commit([{ put: { type: 'task', data: { title: `g${step}` } } }, { put: { type: 'task', data: { title: `h${step}` } } }], { atomic: true }); break;
        default: break;
      } };
      if (rnd(3) === 0) await Promise.all([d.sync.run(), act()]); else { await act(); if (rnd(2)) await d.sync.run(); }
      if (rnd(9) === 0) { d.store.close(); const nd = device(c, d.name, d.dbName); (nd.store.env as any).now = () => t; devs = devs.map((x, i) => (i === k ? nd : x)); } // the app was closed
    }
    c.fault = () => 'none';
    for (let r = 0; r < 3; r++) for (const d of devs) await d.sync.run();
    const [a, b] = await Promise.all(devs.map(live)), want = [...taps.values()].reduce((x, y) => x + y, 0);
    expect(a, `seed ${seed}`).toEqual(b);
    expect([await water(devs[0]!), devs[0]!.store.waiting.value, devs[1]!.store.attention.value], `seed ${seed}`).toEqual([want, 0, 0]);
    expect(a!.filter(r => r.type === 'txn').map(r => r.id).sort(), `seed ${seed}`).toEqual([...money].sort());
    expect(a!.filter(r => r.type === 'task').length % 2, `seed ${seed}`).toBe(0);
    const cl = [...c.set('main').values()].map(({ syncedAt: _s, ...r }) => r).sort((x, y) => x.id.localeCompare(y.id)); expect(cl, `seed ${seed}`).toEqual(a);
    for (const d of devs) { d.store.close(); await d.store.db.delete(); }
  }
}
