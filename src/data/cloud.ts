// What the sync module needs from a cloud. The real one is firestore.ts; tests use a fake with faults.
import type { AnyRec, Version } from './db';

export interface MetaState { schema: number; activeSet: string; deleting: boolean; /** Server time of the last change to this document. */ changedAt?: number }
/** Sets are numbered, so every one there can be is found without a list: main, s1, s2, … */
export const setNo = (name: string): number => (name === 'main' ? 0 : Number(/^s(\d+)$/.exec(name)?.[1] ?? 0));
export const setName = (n: number): string => (n <= 0 ? 'main' : `s${n}`);
export type CloudCode = 'offline' | 'quota' | 'refused' | 'busy' | 'other';
export class CloudError extends Error { constructor(readonly code: CloudCode, message: string = code) { super(message); } }

export interface CloudTx {
  /** The active set, read inside the transaction so a restore elsewhere cannot be missed. */
  state(): Promise<MetaState | null>;
  get(id: string): Promise<AnyRec | null>;
  hasVersion(opId: string): Promise<boolean>;
  put(rec: AnyRec): void;
  putVersion(v: Version): void;
}
export interface Cloud {
  /** Reads meta/state and creates it on the very first use. */
  state(create?: MetaState): Promise<MetaState | null>;
  setState(s: MetaState): Promise<void>;
  transact<T>(set: string, fn: (tx: CloudTx) => Promise<T>): Promise<T>;
  /** Records changed after a server time, oldest first, in pages. */
  changes(set: string, since: number): AsyncIterable<AnyRec[]>;
  versions(set: string, recId?: string): AsyncIterable<Version[]>;
  dropRecords(set: string, ids: string[]): Promise<void>;
  dropVersions(set: string, opIds: string[]): Promise<void>;
  /** Writes a batch as it is, for a restore into a set that is not in use yet. */
  writeBatch(set: string, recs: AnyRec[], versions: Version[]): Promise<void>;
  isEmpty(set: string): Promise<boolean>;
  /** Removes everything in a set, a batch at a time. Can be called again after a break. */
  clearSet(set: string, tick?: (removed: number) => void): Promise<void>;
  /** The last step of deleting everything. */
  dropState(): Promise<void>;
}
