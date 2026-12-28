// The on-device database. Names start with "jarvis" because the web address is shared with other sites (D-103).
import Dexie, { type Table } from 'dexie';
import type { DataOf, RecType } from './schema.gen';

export interface Rec<T extends RecType = RecType> {
  id: string; type: T; v: number; day: string | null; createdAt: number; editedAt: number; editedBy: string;
  /** Server time in ms, or null while this version has never been confirmed by the cloud. */
  syncedAt: number | null; opId: string; deletedAt: number | null; data: DataOf[T];
}
export type AnyRec = { [T in RecType]: Rec<T> }[RecType];
export type Reason = 'edit' | 'conflict' | 'delete' | 'restore' | 'import' | 'undo';
export interface Version { opId: string; recId: string; type: RecType; editedAt: number; editedBy: string; reason: Reason; before: AnyRec | null }

export interface PathChange { from?: unknown; to?: unknown }
export type Paths = Record<string, PathChange>;
export interface OutItem {
  seq?: number; opId: string; grp: string | null; recId: string; type: RecType;
  /** The cloud version this edit was made on. null = new record. */
  baseOp: string | null;
  /** Changes key by key, for types that merge by field. null = whole record. */
  paths: Paths | null;
  doc: AnyRec; verIds: string[]; editedAt: number;
  /** True once a send was attempted: it may have arrived even if we heard nothing back. */
  tried: boolean; state: 'waiting' | 'attention'; error?: string;
}
export interface Kv { key: string; value: unknown }
export interface LogRow { key?: number; at: number; code: string; screen: string; app: string }
export type StoredRec = AnyRec & { linkIds?: string[] };

export const DB_NAME = 'jarvis-v1';

export class JarvisDb extends Dexie {
  records!: Table<StoredRec, string>;
  versions!: Table<Version, string>;
  outbox!: Table<OutItem, number>;
  drafts!: Table<Kv, string>;
  device!: Table<Kv, string>;
  log!: Table<LogRow, number>;
  constructor(name = DB_NAME) {
    super(name);
    this.version(1).stores({
      records: 'id, type, [type+day], day, deletedAt, *linkIds',
      versions: 'opId, recId, editedAt',
      outbox: '++seq, grp, recId, state',
      drafts: 'key', device: 'key', log: '++key',
    });
  }
}
