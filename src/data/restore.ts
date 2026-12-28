// Restoring and deleting everything (10-Architecture, sections 8.2 and 8.5). The present records stay untouched until one single write at the end.
import { SCHEMA_VERSION } from './schema.gen';
import type { AnyRec, Version } from './db';
import { checksum, type Backup } from './backup';
import { CloudError, setName, setNo, type Cloud } from './cloud';
import type { Store } from './store';
import type { Sync } from './sync';
import { KEEP_OLD_SET } from './sync';

/** Kept on this device, so a restore goes on after a break, a closed app or a daily limit. */
export interface Job { from: string; to: string; backup: Backup; cleared: boolean; done: number }
export class RestoreError extends Error {}
export const pending = (store: Store): Promise<Job | undefined> => store.kv<Job>('restore').then(j => j ?? undefined);
export const giveUp = (store: Store): Promise<void> => store.db.device.delete('restore');
const CHUNK = 200, WEIGHT = 4_000_000;
/** At most 200 at a time, and never more than a batch may weigh: pictures are heavy. */
export function chunk<T>(list: T[], from = 0): T[] { const out: T[] = []; let w = 0; for (let i = from; i < list.length && out.length < CHUNK; i++) { const size = JSON.stringify(list[i]).length; if (out.length && w + size > WEIGHT) break; out.push(list[i]!); w += size; } return out; }

export async function begin(store: Store, cloud: Cloud, backup: Backup): Promise<Job> {
  const meta = await cloud.state(); if (!meta || meta.deleting) throw new RestoreError('Your records could not be reached.'); await cloud.setState({ schema: meta.schema, activeSet: meta.activeSet, deleting: false }); // renews the date: other devices leave the new set alone
  const job: Job = { from: meta.activeSet, to: setName(setNo(meta.activeSet) + 1), backup, cleared: false, done: 0 }; await store.setKv('restore', job); return job;
}
/** Runs or continues a restore. Throws without having changed anything the user sees. */
export async function carryOn(store: Store, cloud: Cloud, sync: Sync, tick: (share: number, what: 'write' | 'check') => void): Promise<void> {
  const job = await pending(store); if (!job) return; const { records, versions } = job.backup, all = records.length + versions.length;
  if (!job.cleared) { await cloud.clearSet(job.to); job.cleared = true; await store.setKv('restore', job); }
  while (job.done < all) {
    const isRec = job.done < records.length, part = isRec ? chunk(records, job.done) : chunk(versions, job.done - records.length); await cloud.writeBatch(job.to, isRec ? part as AnyRec[] : [], isRec ? [] : part as Version[]);
    job.done += part.length; await store.setKv('restore', job); tick(job.done / Math.max(1, all), 'write');
  }
  tick(1, 'check'); const recs: AnyRec[] = [], vers: Version[] = []; for await (const p of cloud.changes(job.to, 0)) recs.push(...p); for await (const p of cloud.versions(job.to)) vers.push(...p);
  if (recs.length !== records.length || vers.length !== versions.length || await checksum(recs, vers) !== job.backup.checksum) { job.cleared = false; job.done = 0; await store.setKv('restore', job); throw new RestoreError('What was written did not match the file. Nothing was changed. Try again.'); }
  const meta = await cloud.state(); if (!meta || meta.deleting || meta.activeSet !== job.from) { await giveUp(store); throw new RestoreError('Your records were restored or deleted on another device meanwhile. Nothing was changed here.'); }
  await cloud.setState({ schema: Math.max(meta.schema, SCHEMA_VERSION), activeSet: job.to, deleting: false }); // the one write that counts
  await giveUp(store); await sync.run();
}
/** The set from before the last restore, while it is still kept. */
export async function before(store: Store, cloud: Cloud): Promise<{ set: string; until: number } | null> {
  const meta = await cloud.state(); if (!meta || meta.deleting || meta.changedAt === undefined) return null; const n = setNo(meta.activeSet), until = meta.changedAt + KEEP_OLD_SET;
  return n > 0 && store.env.now() < until && !(await cloud.isEmpty(setName(n - 1))) ? { set: setName(n - 1), until } : null;
}
export async function goBack(store: Store, cloud: Cloud, sync: Sync): Promise<void> { const b = await before(store, cloud), meta = await cloud.state(); if (!b || !meta) throw new RestoreError('The earlier records are not there any more.'); await cloud.setState({ schema: meta.schema, activeSet: b.set, deleting: false }); await sync.run(); }

/** Removes every record in the cloud. Can be called again after a break or a daily limit; it goes on where it stopped. */
export async function eraseCloud(cloud: Cloud, tick: (removed: number) => void): Promise<void> {
  const meta = await cloud.state(); if (!meta) return; if (!meta.deleting) await cloud.setState({ schema: meta.schema, activeSet: meta.activeSet, deleting: true });
  const last = setNo(meta.activeSet) + 3; let n = 0; for (let i = 0; i <= last; i++) { let here = 0; await cloud.clearSet(setName(i), k => { tick(n + k); here = k; }); n += here; }
  for (let i = 0; i <= last; i++) if (!(await cloud.isEmpty(setName(i)))) throw new CloudError('busy', 'Something was added meanwhile.'); await cloud.dropState(); if (await cloud.state()) throw new CloudError('other', 'state is still there');
}
