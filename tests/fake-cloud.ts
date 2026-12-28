// A cloud in memory with Firestore's rules of the game: atomic transactions, server time, and faults on demand.
import type { AnyRec, Version } from '../src/data/db';
import { CloudError, type Cloud, type CloudTx, type MetaState } from '../src/data/cloud';

export type Fault = 'none' | 'before' | 'after' | 'quota' | 'refused';
export class FakeCloud implements Cloud {
  meta: MetaState | null = null; time = 1_800_000_000_000;
  recs = new Map<string, Map<string, AnyRec>>(); vers = new Map<string, Map<string, Version>>();
  fault: () => Fault = () => 'none'; writes = 0; now: () => number = () => this.time;
  /** Refuses single records, as a rule would. */
  refuse: (r: AnyRec) => boolean = () => false;
  set(name: string) { let m = this.recs.get(name); if (!m) this.recs.set(name, m = new Map()); return m; }
  verSet(name: string) { let m = this.vers.get(name); if (!m) this.vers.set(name, m = new Map()); return m; }
  private pre() { const f = this.fault(); if (f === 'before') throw new CloudError('offline'); if (f === 'quota') throw new CloudError('quota'); if (f === 'refused') throw new CloudError('refused'); return f; }
  async state(create?: MetaState) { this.pre(); if (!this.meta && create) this.meta = { ...create, changedAt: this.now() }; return this.meta && { ...this.meta }; }
  async setState(s: MetaState) { this.pre(); this.meta = { ...s, changedAt: this.now() }; }
  async transact<T>(set: string, fn: (tx: CloudTx) => Promise<T>): Promise<T> {
    const f = this.pre(), puts: AnyRec[] = [], pv: Version[] = [];
    const out = await fn({
      state: async () => this.meta && { ...this.meta }, get: async id => structuredClone(this.set(set).get(id) ?? null),
      hasVersion: async id => this.verSet(set).has(id), put: r => { puts.push(structuredClone(r)); }, putVersion: v => { pv.push(structuredClone(v)); },
    });
    if (puts.some(this.refuse)) throw new CloudError('refused');
    for (const v of pv) { if (this.verSet(set).has(v.opId)) throw new CloudError('refused', 'version exists'); }
    for (const r of puts) { const old = this.set(set).get(r.id); if (old && (old.createdAt !== r.createdAt || old.type !== r.type)) throw new CloudError('refused', 'createdAt changed'); }
    this.time += 7;
    for (const r of puts) { this.set(set).set(r.id, { ...r, syncedAt: this.time }); this.writes++; }
    for (const v of pv) this.verSet(set).set(v.opId, v);
    if (f === 'after') throw new CloudError('offline'); // it arrived, but nobody heard
    return out;
  }
  async *changes(set: string, since: number) {
    this.pre(); const all = [...this.set(set).values()].filter(r => r.syncedAt! > since).sort((a, b) => a.syncedAt! - b.syncedAt!);
    for (let i = 0; i < all.length; i += 3) { if (i) this.pre(); yield structuredClone(all.slice(i, i + 3)); }
  }
  async *versions(set: string, recId?: string) { this.pre(); yield structuredClone([...this.verSet(set).values()].filter(v => !recId || v.recId === recId)); }
  async dropRecords(set: string, ids: string[]) {
    this.pre(); for (const id of ids) { const r = this.set(set).get(id); if (r && r.deletedAt === null && this.meta?.activeSet === set && !this.meta.deleting) throw new CloudError('refused'); this.set(set).delete(id); }
  }
  async dropVersions(set: string, ids: string[]) { this.pre(); for (const id of ids) this.verSet(set).delete(id); }
  async writeBatch(set: string, recs: AnyRec[], versions: Version[]) {
    this.pre(); this.time += 7; for (const r of recs) this.set(set).set(r.id, { ...structuredClone(r), syncedAt: this.time }); for (const v of versions) this.verSet(set).set(v.opId, structuredClone(v));
  }
  async isEmpty(set: string) { this.pre(); return !this.set(set).size && !this.verSet(set).size; }
  async clearSet(set: string, tick?: (n: number) => void) {
    let n = 0; for (const m of [this.set(set), this.verSet(set)]) while (m.size) { this.pre(); if (this.meta?.activeSet === set && !this.meta.deleting) throw new CloudError('refused'); for (const k of [...m.keys()].slice(0, 3)) { m.delete(k); n++; } tick?.(n); }
  }
  async dropState() { this.pre(); if (!this.meta?.deleting) throw new CloudError('refused'); this.meta = null; }
}
