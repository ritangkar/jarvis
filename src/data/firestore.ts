// The real cloud: Cloud Firestore through the small "lite" library. Only this file and auth/ import Firebase.
import type { FirebaseApp } from 'firebase/app';
import {
  collection, connectFirestoreEmulator, deleteDoc, doc, getDoc, getDocs, getFirestore, limit, orderBy, query, runTransaction, serverTimestamp, setDoc,
  startAfter, Timestamp, where, writeBatch, type DocumentData, type Firestore, type QueryDocumentSnapshot, type Transaction,
} from 'firebase/firestore/lite';
import type { AnyRec, Version } from './db';
import { CloudError, type Cloud, type CloudTx, type MetaState } from './cloud';

const PAGE = 500, BATCH = 200;
const millis = (t: unknown): number | null => (t instanceof Timestamp ? t.toMillis() : typeof t === 'number' ? t : null);
const toRec = (d: DocumentData): AnyRec => ({ ...d, syncedAt: millis(d.syncedAt) }) as AnyRec;
const plain = <T,>(v: T): T => JSON.parse(JSON.stringify(v)) as T; // drops undefined, which Firestore refuses

function asCloudError(e: unknown): unknown {
  if (!(e instanceof Error) || !('code' in e)) return e instanceof TypeError ? new CloudError('offline', e.message) : e;
  const code = String((e as { code: string }).code).replace(/^.*\//, '');
  if (['unavailable', 'deadline-exceeded', 'cancelled', 'network-request-failed'].includes(code)) return new CloudError('offline', code);
  if (code === 'resource-exhausted') return new CloudError('quota', code);
  if (code === 'permission-denied' || code === 'unauthenticated') return new CloudError('refused', code);
  if (code === 'aborted' || code === 'failed-precondition') return new CloudError('busy', code);
  return new CloudError('other', code);
}
async function wrap<T>(fn: () => Promise<T>): Promise<T> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) throw new CloudError('offline');
  try { return await fn(); } catch (e) { throw asCloudError(e); }
}

export class FirestoreCloud implements Cloud {
  constructor(private fs: Firestore, private uid: string) {}
  static for(app: FirebaseApp, uid: string, emulator?: string): FirestoreCloud {
    const fs = getFirestore(app);
    if (import.meta.env?.MODE === 'test' && emulator) connectFirestoreEmulator(fs, emulator.split(':')[0]!, Number(emulator.split(':')[1]));
    return new FirestoreCloud(fs, uid);
  }
  private meta() { return doc(this.fs, 'owners', this.uid, 'meta', 'state'); }
  private recs(set: string) { return collection(this.fs, 'owners', this.uid, 'sets', set, 'records'); }
  private vers(set: string) { return collection(this.fs, 'owners', this.uid, 'sets', set, 'versions'); }

  state(create?: MetaState): Promise<MetaState | null> {
    return wrap(async () => {
      const s = await getDoc(this.meta());
      if (s.exists()) { const d = s.data(); return { schema: d.schema, activeSet: d.activeSet, deleting: d.deleting, changedAt: d.changedAt?.toMillis?.() }; }
      if (!create) return null;
      return runTransaction(this.fs, async tx => { // two devices may both be first
        const again = await tx.get(this.meta());
        if (again.exists()) { const d = again.data(); return { schema: d.schema, activeSet: d.activeSet, deleting: d.deleting, changedAt: d.changedAt?.toMillis?.() }; }
        tx.set(this.meta(), { ...create, changedAt: serverTimestamp() }); return create;
      });
    });
  }
  setState(s: MetaState): Promise<void> { return wrap(() => setDoc(this.meta(), { ...s, changedAt: serverTimestamp() })); }

  transact<T>(set: string, fn: (tx: CloudTx) => Promise<T>): Promise<T> {
    return wrap(() => runTransaction(this.fs, (tx: Transaction) => fn({
      state: async () => { const s = await tx.get(this.meta()); return s.exists() ? (s.data() as unknown as MetaState) : null; },
      get: async id => { const s = await tx.get(doc(this.recs(set), id)); return s.exists() ? toRec(s.data()) : null; },
      hasVersion: async id => (await tx.get(doc(this.vers(set), id))).exists(),
      put: rec => { tx.set(doc(this.recs(set), rec.id), { ...plain(rec), syncedAt: serverTimestamp() }); },
      putVersion: v => { tx.set(doc(this.vers(set), v.opId), { ...plain(v), syncedAt: serverTimestamp() }); },
    })));
  }

  private async *pages<T>(base: ReturnType<typeof query>, map: (d: DocumentData) => T): AsyncIterable<T[]> {
    let last: QueryDocumentSnapshot | undefined;
    for (;;) {
      const snap = await wrap(() => getDocs(last ? query(base, startAfter(last), limit(PAGE)) : query(base, limit(PAGE))));
      if (snap.empty) return;
      yield snap.docs.map(d => map(d.data() as DocumentData));
      if (snap.size < PAGE) return;
      last = snap.docs[snap.size - 1] as QueryDocumentSnapshot;
    }
  }
  changes(set: string, since: number): AsyncIterable<AnyRec[]> {
    return this.pages(query(this.recs(set), where('syncedAt', '>', Timestamp.fromMillis(since)), orderBy('syncedAt')), toRec);
  }
  versions(set: string, recId?: string): AsyncIterable<Version[]> {
    const map = (d: DocumentData): Version => { const { syncedAt: _s, ...v } = d; return v as Version; };
    return this.pages(recId ? query(this.vers(set), where('recId', '==', recId)) : query(this.vers(set), orderBy('syncedAt')), map);
  }
  private async inBatches<T>(items: T[], add: (b: ReturnType<typeof writeBatch>, x: T) => void): Promise<void> {
    for (let i = 0; i < items.length; i += BATCH) await wrap(() => { const b = writeBatch(this.fs); items.slice(i, i + BATCH).forEach(x => add(b, x)); return b.commit(); });
  }
  dropRecords(set: string, ids: string[]): Promise<void> { return this.inBatches(ids, (b, id) => b.delete(doc(this.recs(set), id))); }
  dropVersions(set: string, ids: string[]): Promise<void> { return this.inBatches(ids, (b, id) => b.delete(doc(this.vers(set), id))); }
  async writeBatch(set: string, recs: AnyRec[], versions: Version[]): Promise<void> {
    await this.inBatches(recs, (b, r) => b.set(doc(this.recs(set), r.id), { ...plain(r), syncedAt: serverTimestamp() }));
    await this.inBatches(versions, (b, v) => b.set(doc(this.vers(set), v.opId), { ...plain(v), syncedAt: serverTimestamp() }));
  }
  async isEmpty(set: string): Promise<boolean> { for (const c of [this.recs(set), this.vers(set)]) if (!(await wrap(() => getDocs(query(c, limit(1))))).empty) return false; return true; }
  async clearSet(set: string, tick?: (removed: number) => void): Promise<void> {
    let n = 0; for (const c of [this.recs(set), this.vers(set)]) for (;;) {
      const snap = await wrap(() => getDocs(query(c, limit(BATCH)))); if (snap.empty) break;
      await wrap(() => { const b = writeBatch(this.fs); snap.docs.forEach(d => b.delete(d.ref)); return b.commit(); }); n += snap.size; tick?.(n);
    }
  }
  dropState(): Promise<void> { return wrap(() => deleteDoc(this.meta())); }
}
