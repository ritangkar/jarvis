// Sends waiting changes and receives other devices' changes (FR-SYS-04, FR-SYS-05).
// Nothing leaves the outbox before the cloud has confirmed it.
import { signal } from '@preact/signals';
import { SCHEMA_VERSION, TYPES } from './schema.gen';
import type { AnyRec, OutItem, Version } from './db';
import { applyPaths, mergeOut, type MergeResult } from './merge';
import { CloudError, setName, setNo, type Cloud, type CloudCode, type MetaState } from './cloud';
import { linkIdsOf, type Store } from './store';

/** deleting: everything is being removed. gone: it was removed from another device. */
export type SyncPhase = 'idle' | 'working' | CloudCode | 'update' | 'never' | 'deleting' | 'gone';
export const KEEP_OLD_SET = 7 * 864e5;
const DAY = 864e5, OVERLAP = 60_000, LONG_AWAY = 25 * DAY;
class SetChanged extends Error {}

export class Sync {
  readonly phase = signal<SyncPhase>('never');
  readonly lastDone = signal<number | null>(null);
  /** Server time minus device time, when it can be told. */
  readonly clockGap = signal<number | null>(null);
  /** When each change left this device, by its own clock: the server's time for the same change shows how far apart the clocks are. */
  private left = new Map<string, number>();
  private running: Promise<void> | null = null;
  private again = false;
  constructor(private store: Store, private cloud: Cloud, private lockName = 'jarvis-sync') {}

  /** Runs a full round. Calls during a round cause one more round, never two at once, also across tabs. */
  run(): Promise<void> {
    if (this.running) { this.again = true; return this.running; }
    const once = async (): Promise<void> => { do { this.again = false; await this.round(); } while (this.again && this.phase.value === 'idle'); };
    const locks = typeof navigator !== 'undefined' ? navigator.locks : undefined;
    this.running = (locks ? locks.request(this.lockName, once) as Promise<void> : once()).finally(() => { this.running = null; });
    return this.running;
  }

  private async round(): Promise<void> {
    this.phase.value = 'working';
    try {
      // Only a device that never synced may begin a new store: otherwise it would bring back what was deleted elsewhere.
      const meta = await this.cloud.state(await this.store.kv<string>('set') === undefined ? { schema: SCHEMA_VERSION, activeSet: 'main', deleting: false } : undefined);
      if (!meta) { this.phase.value = 'gone'; return; }
      if (meta.deleting) { this.phase.value = 'deleting'; return; }
      if (meta.schema > SCHEMA_VERSION) { this.phase.value = 'update'; return; } // an older app must not write newer data
      const set = await this.store.kv<string>('set'), last = await this.store.kv<number>('lastSync');
      const away = last !== undefined && this.store.env.now() - last > LONG_AWAY;
      await this.sendAll(meta);
      if ((set !== undefined && set !== meta.activeSet) || away) await this.startOver();
      await this.store.setKv('set', meta.activeSet);
      await this.receive(meta.activeSet);
      await this.purge(meta.activeSet); await this.dropOldSets(meta);
      const now = this.store.env.now();
      await this.store.setKv('lastSync', now); this.lastDone.value = now; this.phase.value = 'idle';
    } catch (e) {
      if (e instanceof SetChanged) { this.again = true; this.phase.value = 'idle'; return; }
      this.phase.value = e instanceof CloudError ? e.code : 'other';
      if (!(e instanceof CloudError)) throw e;
    } finally { await this.store.count(); }
  }

  // ---------- sending ----------
  private async sendAll(meta: MetaState): Promise<void> {
    const { db } = this.store;
    for (;;) {
      const first = await db.outbox.orderBy('seq').filter(i => i.state === 'waiting').first();
      if (!first) return;
      const unit = first.grp ? await db.outbox.where('grp').equals(first.grp).sortBy('seq') : [first];
      const resent = unit.some(i => i.tried);
      await db.outbox.bulkPut(unit.map(i => ({ ...i, tried: true })));
      try {
        const at = this.store.env.now(); await this.accept(unit, await this.send(meta, unit, resent)); if (!resent) for (const i of unit) this.left.set(i.opId, at);
      } catch (e) {
        // A refusal can mean "wrong account" or "this one change is not allowed". If the set-up is readable, it is the change.
        if (e instanceof CloudError && e.code === 'refused' && await this.cloud.state().catch(() => null)) {
          await db.outbox.bulkPut(unit.map(i => ({ ...i, tried: true, state: 'attention' as const, error: 'The database refused this change.' })));
          continue;
        }
        throw e;
      }
    }
  }

  private async send(meta: MetaState, unit: OutItem[], resent: boolean): Promise<MergeResult[]> {
    const verIds = unit.flatMap(i => i.verIds), vers = new Map((await this.store.db.versions.bulkGet(verIds)).filter((v): v is Version => !!v).map(v => [v.opId, v]));
    return this.cloud.transact(meta.activeSet, async tx => {
      const state = await tx.state();
      if (!state || state.activeSet !== meta.activeSet) throw new SetChanged();
      const out: MergeResult[] = [], writes: (() => void)[] = [];
      for (const item of unit) {
        const cloud = await tx.get(item.recId);
        // A repeat whose first try did arrive: the record was made by us, or its old version is already there.
        if (resent && cloud && !item.paths && ((item.baseOp === null && cloud.createdAt === item.doc.createdAt) || (item.verIds[0] && await tx.hasVersion(item.verIds[0])))) {
          out.push({ write: null, result: cloud, conflict: null }); continue;
        }
        const m = mergeOut(cloud, item); out.push(m);
        const arrived = cloud?.opId === item.opId;
        if (arrived) continue;
        const conflict = m.conflict && TYPES[item.type].versions !== 'none' ? m.conflict : null;
        const list = [...item.verIds.map(id => vers.get(id)).filter((v): v is Version => !!v), ...(conflict ? [conflict] : [])];
        const fresh: Version[] = []; for (const v of list) if (!resent || !await tx.hasVersion(v.opId)) fresh.push(v);
        writes.push(() => { if (m.write) tx.put(m.write); fresh.forEach(v => tx.putVersion(v)); });
      }
      writes.forEach(w => w()); // Firestore wants all reads before the first write
      return out;
    });
  }

  private async accept(unit: OutItem[], results: MergeResult[]): Promise<void> {
    const { db } = this.store;
    await db.transaction('rw', db.records, db.versions, db.outbox, async () => {
      for (let n = 0; n < unit.length; n++) {
        const item = unit[n]!, { result, conflict } = results[n]!;
        await db.outbox.delete(item.seq!);
        if (conflict && TYPES[item.type].versions !== 'none') await db.versions.put(conflict);
        const later = (await db.outbox.where('recId').equals(item.recId).sortBy('seq'));
        let local = result;
        if (later.length && item.paths) { // edits made while sending go on top of the merged copy
          let base = result.opId;
          for (const l of later) {
            const doc = { ...applyPaths(local, l.paths ?? {}), opId: l.opId, editedAt: l.editedAt, editedBy: l.doc.editedBy, syncedAt: null } as AnyRec;
            await db.outbox.put({ ...l, doc, baseOp: base }); local = doc; base = l.opId;
          }
        } else if (later.length) local = later[later.length - 1]!.doc;
        await db.records.put({ ...local, linkIds: linkIdsOf(local) });
      }
    });
    await this.store.refresh(unit.map(i => i.recId));
  }

  // ---------- receiving ----------
  private async receive(set: string): Promise<void> {
    const { db } = this.store, cursor = await this.store.kv<number>('cursor') ?? 0;
    let max = cursor;
    for await (const page of this.cloud.changes(set, Math.max(0, cursor - OVERLAP))) {
      const changed: string[] = [];
      await db.transaction('rw', db.records, db.outbox, db.device, async () => {
        for (const rec of page) {
          max = Math.max(max, rec.syncedAt ?? 0); const at = this.left.get(rec.opId); if (at !== undefined && rec.syncedAt) { this.clockGap.value = rec.syncedAt - at; this.left.delete(rec.opId); }
          if (await db.outbox.where('recId').equals(rec.id).count()) continue; // our unsent change goes through sending first
          const mine = await db.records.get(rec.id);
          if (mine && mine.syncedAt === rec.syncedAt && mine.opId === rec.opId) continue;
          if (mine?.syncedAt && rec.syncedAt && mine.syncedAt > rec.syncedAt) continue;
          await db.records.put({ ...rec, linkIds: linkIdsOf(rec) }); changed.push(rec.id);
        }
        await db.device.put({ key: 'cursor', value: max });
      });
      if (changed.length) await this.store.refresh(changed);
    }
  }

  /** After a restore elsewhere, or 25 days away: forget the local copy and download it again. Unsent changes stay. */
  private async startOver(): Promise<void> {
    const { db } = this.store;
    const gone = await db.transaction('rw', db.records, db.versions, db.outbox, db.device, async () => {
      const keep = new Set((await db.outbox.toArray()).map(i => i.recId)), ids = await db.records.toCollection().primaryKeys(), drop = ids.filter(i => !keep.has(i));
      await db.records.bulkDelete(drop); if (!keep.size) await db.versions.clear();
      await db.device.delete('cursor'); return drop;
    });
    await this.store.refresh(gone);
  }

  /** The bin empties itself: up to 200 records older than 30 days, whenever Jarvis is online (FR-SYS-09). */
  async purge(set: string): Promise<void> {
    const { db, env } = this.store, limit = env.now() - 30 * DAY;
    const old = await db.records.where('deletedAt').below(limit).filter(r => r.deletedAt !== null).limit(200).toArray();
    const waiting = new Set((await db.outbox.toArray()).map(i => i.recId)), ids = old.map(r => r.id).filter(i => !waiting.has(i));
    if (ids.length) { await this.cloud.dropRecords(set, ids); await db.records.bulkDelete(ids); await this.store.refresh(ids); }
    const year = env.now() - 366 * DAY;
    const stale = (await db.versions.where('editedAt').below(year).filter(v => TYPES[v.type].versions !== 'forever').limit(200).primaryKeys());
    if (stale.length) { await this.cloud.dropVersions(set, stale); await db.versions.bulkDelete(stale); }
  }

  /** What was replaced by a restore is kept for 7 days, then removed. Looked at once a day. Starting a restore renews the date, so one under way is safe. */
  private async dropOldSets(meta: MetaState): Promise<void> {
    const now = this.store.env.now(), seen = await this.store.kv<number>('setsSeen') ?? 0; if (now - seen < DAY || meta.changedAt === undefined || now - meta.changedAt < KEEP_OLD_SET) return;
    const at = setNo(meta.activeSet); for (let n = 0; n <= at + 1; n++) if (n !== at && !(await this.cloud.isEmpty(setName(n)))) await this.cloud.clearSet(setName(n)); await this.store.setKv('setsSeen', now);
  }

  /** Earlier copies that only the cloud has, for example on a new phone. */
  async fetchVersions(recId: string): Promise<void> {
    const set = await this.store.kv<string>('set'); if (!set) return;
    for await (const page of this.cloud.versions(set, recId)) await this.store.db.versions.bulkPut(page);
  }
  /** Permanently removes one binned record now ("Delete for good"). */
  async dropNow(id: string): Promise<void> {
    const { db } = this.store, set = await this.store.kv<string>('set');
    if (!set || await db.outbox.where('recId').equals(id).count()) throw new CloudError('busy', 'This is still waiting to sync. Try again when it has synced.');
    await this.cloud.dropRecords(set, [id]); await db.records.delete(id); await this.store.refresh([id]);
  }
}
