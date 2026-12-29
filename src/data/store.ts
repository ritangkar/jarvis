// Every read and write of records goes through here. Saving is one local transaction: all of it, or nothing.
import { batch, signal, type Signal } from '@preact/signals';
import { SCHEMA_VERSION, TYPES, type DataOf, type RecType } from './schema.gen';
import { JarvisDb, type AnyRec, type LogRow, type OutItem, type Reason, type Rec, type StoredRec, type Version } from './db';
import { applyPaths, diffRec, joinPaths, same } from './merge';
import { badLogDay, problem } from './validate';
import { upgrade } from './migrate';

export class SaveError extends Error {}

const LETTERS = 'abcdefghjkmnpqrstuvwxyz23456789';
export function randomId(n = 16): string {
  const b = crypto.getRandomValues(new Uint8Array(n)); return Array.from(b, x => LETTERS[x % LETTERS.length]).join('');
}
export const newId = (type: RecType): string => `${type.toLowerCase().slice(0, 14)}_${randomId()}`;

export interface Put<T extends RecType = RecType> { type: T; id?: string; day?: string | null; /** Only for records brought in from a file. */ createdAt?: number; data: DataOf[T] }
export type Op =
  | { [T in RecType]: { put: Put<T> } }[RecType]
  | { edit: string; type?: RecType; day?: string | null; change: (data: never) => unknown }
  | { bin: string } | { unbin: string };
export interface CommitOptions { reason?: Reason; atomic?: boolean }
export interface Done { ids: string[]; undo: () => Promise<void> }
export interface StoreEnv { now: () => number; today: () => string; deviceId: string }

/** In a day record an old version is kept only when something typed changes, not for ticks and taps. */
const TYPED_DAY = /^(sleep|mood|energy|weightG|steps|journal\.)/;
export function keepsVersion(before: AnyRec, after: AnyRec): boolean {
  if (TYPES[before.type].versions === 'none') return false;
  const p = Object.entries(diffRec(before, after));
  if (before.type === 'day') return p.some(([k, c]) => TYPED_DAY.test(k) && c.from !== undefined);
  if (before.type === 'settings') return p.some(([k]) => k === 'areas' || k === 'topGoalId');
  if (before.type === 'mealDay' || before.type === 'taskSeries' || before.type === 'board') return p.some(([, c]) => c.from !== undefined);
  return p.length > 0;
}

const ID_FIELD = /(Id|^account|^from|^to|^card|^category|^parent|^billId|^refundOf|^emiPlan)$/;
export function linkIdsOf(rec: AnyRec): string[] {
  const out = new Set<string>();
  const walk = (v: unknown, k: string): void => {
    if (typeof v === 'string') { if (ID_FIELD.test(k) && /^[a-z]+_/.test(v)) out.add(v); }
    else if (Array.isArray(v)) v.forEach(x => walk(x, k)); else if (v && typeof v === 'object') for (const [kk, x] of Object.entries(v)) walk(x, kk);
  };
  walk(rec.data, ''); return [...out];
}
export const bare = (r: StoredRec): AnyRec => { const { linkIds: _x, ...rest } = r; return rest as AnyRec; };
const clean = <D,>(d: D): D => Object.fromEntries(Object.entries(d as object).filter(([, v]) => v !== undefined)) as D;

export const GROUP_LIMIT = 100;
/** One record per day, or one in all: never put in the bin by an undo. */
const DAILY: ReadonlySet<RecType> = new Set<RecType>(['day', 'mealDay', 'settings']);

export class Store {
  private cache = new Map<RecType, Signal<AnyRec[]>>();
  private loading = new Map<RecType, Promise<void>>();
  readonly waiting = signal(0);
  readonly attention = signal(0);
  /** Record IDs with a change that is not in the cloud yet. */
  readonly unsynced = signal<ReadonlySet<string>>(new Set());
  onLocalChange: () => void = () => {};
  private channel: BroadcastChannel | null = null;

  constructor(readonly db: JarvisDb, readonly env: StoreEnv) {
    if (typeof BroadcastChannel !== 'undefined' && typeof window !== 'undefined') {
      this.channel = new BroadcastChannel(`${db.name}-changes`);
      this.channel.onmessage = e => void this.refresh(e.data as string[], false);
    }
  }
  close(): void { this.channel?.close(); this.forget(); this.db.close(); }
  /** Drops all records from memory, for the lock screen. */
  forget(): void { for (const s of this.cache.values()) s.value = []; this.cache.clear(); this.loading.clear(); }

  // ---------- reading ----------
  isLoaded(types: RecType[]): boolean { return types.every(t => this.cache.has(t)); }
  async load(types: RecType[]): Promise<void> {
    await Promise.all(types.map(t => {
      if (this.cache.has(t)) return undefined;
      let p = this.loading.get(t);
      if (!p) {
        p = this.db.records.where('type').equals(t).toArray().then(rows => { this.cache.set(t, signal(rows.map(r => upgrade(bare(r))))); this.loading.delete(t); });
        this.loading.set(t, p);
      }
      return p;
    }));
  }
  /** Live records of a type, without the bin. Reading it in a screen keeps that screen up to date. */
  all<T extends RecType>(type: T): Rec<T>[] { return this.withBin(type).filter(r => r.deletedAt === null); }
  withBin<T extends RecType>(type: T): Rec<T>[] { return (this.cache.get(type)?.value ?? []) as Rec<T>[]; }
  find<T extends RecType>(type: T, id: string | undefined | null): Rec<T> | undefined { return id ? this.withBin(type).find(r => r.id === id) : undefined; }
  async get(id: string): Promise<AnyRec | undefined> { const r = await this.db.records.get(id); return r && upgrade(bare(r)); }

  /** Re-reads these records from the device into memory. */
  async refresh(ids: string[], tellOthers = true): Promise<void> {
    // Read together and shown together, so a new entry never looks synced for a moment (NFR-12).
    const [rows, out] = await this.db.transaction('r', this.db.records, this.db.outbox, () => Promise.all([this.db.records.bulkGet(ids), this.db.outbox.toArray()])), byType = new Map<RecType, Map<string, AnyRec | null>>();
    ids.forEach((id, i) => {
      const r = rows[i], known = r ? [r.type] : [...this.cache.keys()];
      for (const t of known) { if (!this.cache.has(t)) continue; let m = byType.get(t); if (!m) byType.set(t, m = new Map()); m.set(id, r ? upgrade(bare(r)) : null); }
    });
    batch(() => { for (const [t, m] of byType) {
      const s = this.cache.get(t)!, next: AnyRec[] = [];
      for (const r of s.value) { if (!m.has(r.id)) next.push(r); else { const n = m.get(r.id); if (n) next.push(n); m.delete(r.id); } }
      for (const n of m.values()) if (n) next.push(n);
      s.value = next;
    } this.setCounts(out); });
    if (tellOthers) this.channel?.postMessage(ids);
  }
  async count(): Promise<void> { const rows = await this.db.outbox.toArray(); batch(() => this.setCounts(rows)); }
  private setCounts(rows: OutItem[]): void {
    this.waiting.value = new Set(rows.filter(r => r.state === 'waiting').map(r => r.recId)).size;
    this.attention.value = new Set(rows.filter(r => r.state === 'attention').map(r => r.recId)).size;
    this.unsynced.value = new Set(rows.map(r => r.recId));
  }

  // ---------- writing ----------
  async commit(ops: Op[], { reason = 'edit', atomic = false }: CommitOptions = {}): Promise<Done> {
    if (!ops.length) return { ids: [], undo: async () => {} };
    if (atomic && ops.length > GROUP_LIMIT) throw new SaveError(`This would change ${ops.length} records at once. The most at one time is ${GROUP_LIMIT}. Nothing was changed.`);
    const { db } = this, grp = atomic && ops.length > 1 ? `g_${randomId()}` : null;
    const before = new Map<string, AnyRec | null>(), after = new Map<string, AnyRec>(), ids: string[] = [];
    await db.transaction('rw', db.records, db.versions, db.outbox, async () => {
      for (const op of ops) {
        const id = 'put' in op ? op.put.id ?? newId(op.put.type) : 'edit' in op ? op.edit : 'bin' in op ? op.bin : op.unbin;
        const stored = await db.records.get(id), cur = stored ? upgrade(bare(stored)) : null;
        const next = this.next(op, id, cur);
        if (!next) continue;
        const bad = problem(next) ?? (cur?.day === next.day || next.deletedAt !== null ? null : badLogDay(next.type, next.day, this.env.today()));
        if (bad) throw new SaveError(bad);
        if (!before.has(id)) { before.set(id, cur); ids.push(id); }
        after.set(id, next);
        await this.write(cur, next, reason === 'edit' && 'bin' in op ? 'delete' : reason, grp);
      }
    });
    await this.refresh(ids);
    this.onLocalChange();
    return { ids, undo: async () => { await this.putBack(before, after); } };
  }

  private next(op: Op, id: string, cur: AnyRec | null): AnyRec | null {
    const at = Math.max(this.env.now(), (cur?.editedAt ?? 0) + 1); // a later edit always has a later time
    const base = { opId: `op_${randomId()}`, editedAt: at, editedBy: this.env.deviceId, v: SCHEMA_VERSION };
    if ('put' in op) {
      const { type, data } = op.put;
      if (cur && cur.type !== type) throw new SaveError('This record already exists as something else.');
      return { id, type, day: op.put.day === undefined ? cur?.day ?? null : op.put.day, createdAt: cur?.createdAt ?? op.put.createdAt ?? at, syncedAt: null, deletedAt: null, data: clean(data), ...base } as AnyRec;
    }
    if (!cur) {
      if ('edit' in op && op.type) return { id, type: op.type, day: op.day ?? null, createdAt: at, syncedAt: null, deletedAt: null, data: clean(op.change({} as never)), ...base } as AnyRec;
      throw new SaveError('This record is no longer on this device.');
    }
    if ('bin' in op) return cur.deletedAt ? null : { ...cur, ...base, syncedAt: null, deletedAt: at } as AnyRec;
    if ('unbin' in op) return cur.deletedAt ? { ...cur, ...base, syncedAt: null, deletedAt: null } as AnyRec : null;
    const data = clean(op.change(structuredClone(cur.data) as never)), day = op.day === undefined ? cur.day : op.day;
    return same(data, cur.data) && day === cur.day ? null : { ...cur, ...base, syncedAt: null, day, data } as AnyRec;
  }

  private async write(cur: AnyRec | null, next: AnyRec, reason: Reason, grp: string | null): Promise<void> {
    const { db } = this, verIds: string[] = [];
    if (cur && keepsVersion(cur, next)) {
      await db.versions.put({ opId: next.opId, recId: next.id, type: next.type, editedAt: next.editedAt, editedBy: next.editedBy, reason, before: cur });
      verIds.push(next.opId);
    }
    const paths = TYPES[next.type].merge === 'fields' ? diffRec(cur, next) : null;
    const queue = await db.outbox.where('recId').equals(next.id).sortBy('seq'), last = queue[queue.length - 1];
    if (last && !last.tried && !last.grp && !grp && last.state === 'waiting') {
      await db.outbox.put({ ...last, opId: next.opId, doc: next, editedAt: next.editedAt, verIds: [...last.verIds, ...verIds], paths: paths && last.paths ? joinPaths(last.paths, paths) : paths });
    } else {
      // Editing something that needs attention replaces the change that was refused.
      const stuck = queue.filter(q => q.state === 'attention'); for (const q of stuck) await db.outbox.delete(q.seq!);
      const first = stuck[0];
      await db.outbox.add({
        opId: next.opId, grp, recId: next.id, type: next.type, baseOp: first ? first.baseOp : cur?.opId ?? null, doc: next, editedAt: next.editedAt,
        verIds: [...stuck.flatMap(q => q.verIds), ...verIds], paths: first?.paths && paths ? joinPaths(first.paths, paths) : paths, tried: false, state: 'waiting',
      });
    }
    await db.records.put({ ...next, linkIds: linkIdsOf(next) });
  }

  /** Undo takes back only what this change did, so a second tap made in between survives. */
  private async putBack(before: Map<string, AnyRec | null>, after: Map<string, AnyRec>): Promise<void> {
    const ops: Op[] = [];
    for (const [id, old] of before) {
      const type = after.get(id)!.type, whole = TYPES[type].merge === 'record';
      if (old === null && (whole || !DAILY.has(type))) { ops.push({ bin: id }); continue; }
      if (old?.deletedAt) { ops.push({ bin: id }); continue; }
      if (after.get(id)!.deletedAt && old) { ops.push({ unbin: id }); if (!whole) continue; }
      if (whole) { ops.push({ put: { type, id, day: old!.day, data: old!.data } } as Op); continue; }
      const back = Object.fromEntries(Object.entries(diffRec(old, after.get(id)!)).filter(([p]) => !p.startsWith('@')).map(([p, c]) => [p, { from: c.to, to: c.from }]));
      // The owner's choices are one field. Only the choice that this change made goes back, not one that was made since.
      const own = back.prefs; if (own && type === 'settings') { delete back.prefs; const [was, now] = [(own.to ?? {}) as Record<string, unknown>, (own.from ?? {}) as Record<string, unknown>], keys = [...new Set([...Object.keys(was), ...Object.keys(now)])].filter(k => !same(was[k], now[k])); ops.push({ edit: id, change: ((d: { prefs?: Record<string, unknown> }) => { const prefs = { ...d.prefs }; for (const k of keys) if (was[k] === undefined) delete prefs[k]; else prefs[k] = was[k]; const r = { ...(applyPaths({ data: d } as unknown as AnyRec, back).data as object), prefs } as { prefs?: object }; if (!Object.keys(prefs).length && own.to === undefined) delete r.prefs; return r; }) as never }); continue; }
      ops.push({ edit: id, change: ((d: never) => applyPaths({ data: d } as unknown as AnyRec, back).data) as never });
    }
    await this.commit(ops, { reason: 'undo', atomic: ops.length > 1 && ops.length <= GROUP_LIMIT });
  }

  // ---------- shorthands ----------
  async add<T extends RecType>(type: T, data: DataOf[T], day: string | null = null): Promise<Done> { return this.commit([{ put: { type, data, day } } as Op]); }
  async edit<T extends RecType>(type: T, id: string, change: (d: DataOf[T]) => DataOf[T], day?: string | null): Promise<Done> {
    return this.commit([{ edit: id, type, day, change: change as (d: never) => unknown }]);
  }
  async remove(id: string): Promise<Done> { return this.commit([{ bin: id }]); }

  async versionsOf(recId: string): Promise<Version[]> { return (await this.db.versions.where('recId').equals(recId).sortBy('editedAt')).reverse(); }
  /** The newest earlier versions on this device. */
  lastVersions(n: number): Promise<Version[]> { return this.db.versions.orderBy('editedAt').reverse().limit(n).toArray(); }
  async revert(v: Version): Promise<Done> {
    if (!v.before) throw new SaveError('There is no earlier copy to go back to.');
    const b = upgrade(v.before); return this.commit([{ put: { type: b.type, id: b.id, day: b.day, data: b.data } } as Op], { reason: 'restore' });
  }
  events(): Promise<LogRow[]> { return this.db.log.orderBy('key').reverse().limit(200).toArray(); }
  /** Records, and roughly how much room they and their versions take. */
  async size(): Promise<{ n: number; mb: number }> {
    let bytes = 0; await this.db.records.each(r => { bytes += JSON.stringify(r).length; }); await this.db.versions.each(v => { bytes += JSON.stringify(v).length; });
    return { n: await this.db.records.count(), mb: (bytes * 1.6) / 1048576 }; // 1.6: Firestore's own names and indexes
  }
  /** Sends a refused change once more. */
  async retry(recId: string): Promise<void> { await this.db.outbox.where('recId').equals(recId).modify(i => { if (i.state === 'attention') { i.state = 'waiting'; delete i.error; } }); await this.count(); }
  waitingItems(): Promise<OutItem[]> { return this.db.outbox.orderBy('seq').toArray(); }

  // ---------- small device-only values and form drafts ----------
  async kv<T>(key: string): Promise<T | undefined> { return (await this.db.device.get(key))?.value as T | undefined; }
  async setKv(key: string, value: unknown): Promise<void> { await this.db.device.put({ key, value }); }
  async draft<T>(key: string): Promise<T | undefined> { return (await this.db.drafts.get(key))?.value as T | undefined; }
  async setDraft(key: string, value: unknown): Promise<void> { if (value === undefined) await this.db.drafts.delete(key); else await this.db.drafts.put({ key, value }); }
}
