// The backup file: making it, checking it (10-Architecture, section 8.1; docs/export-format.md). It is private and not encrypted.
import { SCHEMA_VERSION, TYPES, type RecType } from './schema.gen';
import type { AnyRec, Version } from './db';
import { upgrade } from './migrate';
import { bare, type Op, type Store } from './store';
import { problem } from './validate';
import type { Cloud } from './cloud';

export const FORMAT = 'jarvis-backup', FORMAT_VERSION = 1, MAX_FILE = 200 * 1024 * 1024;
export interface Backup { format: typeof FORMAT; formatVersion: number; schemaVersion: number; createdAt: string; counts: Record<string, number>; checksum: string; /** Only these areas are in the file. Such a file can be added to what is there, never put in its place. */ only?: string[]; records: AnyRec[]; versions: Version[] }

/** The same content always gives the same text: keys in order, nothing undefined. */
export function canonical(v: unknown): string {
  if (Array.isArray(v)) return `[${v.map(x => canonical(x === undefined ? null : x)).join(',')}]`;
  if (v && typeof v === 'object') return `{${Object.keys(v).filter(k => (v as Record<string, unknown>)[k] !== undefined).sort().map(k => `${JSON.stringify(k)}:${canonical((v as Record<string, unknown>)[k])}`).join(',')}}`;
  return JSON.stringify(v ?? null);
}
const by = <T,>(key: (x: T) => string) => (a: T, b: T): number => { const x = key(a), y = key(b); return x < y ? -1 : x > y ? 1 : 0; };
/** Server times differ from place to place, so they are not part of a backup. */
const still = (r: AnyRec): AnyRec => ({ ...r, syncedAt: null });
export function tidy(records: AnyRec[], versions: Version[]): { records: AnyRec[]; versions: Version[] } {
  return { records: records.map(still).sort(by(r => r.id)), versions: versions.map(v => { const { syncedAt: _s, ...x } = v as Version & { syncedAt?: unknown }; return { ...x, before: x.before && still(x.before) } as Version; }).sort(by(v => v.opId)) };
}
export async function checksum(records: AnyRec[], versions: Version[]): Promise<string> { const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(canonical(tidy(records, versions)))); return Array.from(new Uint8Array(h), b => b.toString(16).padStart(2, '0')).join(''); }
export const countBy = (records: AnyRec[]): Record<string, number> => { const c: Record<string, number> = {}; for (const r of records) c[r.type] = (c[r.type] ?? 0) + 1; return c; };
/** Local time with its offset, as in the format. */
export function stamp(d: Date): string { const p = (n: number): string => String(n).padStart(2, '0'), o = -d.getTimezoneOffset(), a = Math.abs(o); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}${o < 0 ? '-' : '+'}${p(Math.floor(a / 60))}:${p(a % 60)}`; }

export interface Made { backup: Backup; /** Changes in the file that the cloud does not have yet. */ waiting: number; /** Earlier versions that only the cloud has could not be fetched. */ partial: boolean }
/** Every record on this device, binned ones and waiting changes included, with all earlier versions. */
export async function makeBackup(store: Store, cloud: Cloud | null, only?: string[]): Promise<Made> {
  let partial = !cloud; const { db } = store;
  if (cloud) try { const set = await store.kv<string>('set'); if (set) for await (const page of cloud.versions(set)) await db.versions.bulkPut(page.map(v => { const { syncedAt: _s, ...x } = v as Version & { syncedAt?: unknown }; return x as Version; })); } catch { partial = true; }
  const [rows, vers, waiting] = await db.transaction('r', db.records, db.versions, db.outbox, () => Promise.all([db.records.toArray(), db.versions.toArray(), db.outbox.count()])), mine = (x: RecType): boolean => !only || only.includes(TYPES[x]?.area), t = tidy(rows.map(r => upgrade(bare(r))).filter(r => mine(r.type)), vers.filter(v => mine(v.type)));
  return { waiting, partial, backup: { format: FORMAT, formatVersion: FORMAT_VERSION, schemaVersion: SCHEMA_VERSION, createdAt: stamp(new Date(store.env.now())), ...(only ? { only } : {}), counts: countBy(t.records), checksum: await checksum(t.records, t.versions), ...t } };
}

export type FileCheck = { ok: true; backup: Backup } | { ok: false; why: string };
const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v), REASONS = ['edit', 'conflict', 'delete', 'restore', 'import', 'undo'];
/** Refuses anything that is not a whole, undamaged backup. Older formats are upgraded in memory only after the checksum was right. */
export async function checkFile(text: string): Promise<FileCheck> {
  const no = (why: string): FileCheck => ({ ok: false, why }); let f: unknown; try { f = JSON.parse(text); } catch { return no('This file is not complete, or not a Jarvis backup.'); }
  if (!isObj(f) || f.format !== FORMAT) return no('This is not a Jarvis backup.'); if (typeof f.formatVersion !== 'number' || f.formatVersion > FORMAT_VERSION || typeof f.schemaVersion !== 'number' || f.schemaVersion > SCHEMA_VERSION) return no('This backup was made by a newer Jarvis. Update the app first.');
  if (!Array.isArray(f.records) || !Array.isArray(f.versions) || typeof f.checksum !== 'string') return no('This backup is missing parts.');
  const recs = f.records as AnyRec[], vers = f.versions as Version[], ids = new Set<string>(), ops = new Set<string>(); if (!recs.every(isObj) || !vers.every(isObj)) return no('This backup is missing parts.');
  if (await checksum(recs, vers) !== f.checksum) return no('This file was changed or damaged: its checksum is not right.');
  const up = recs.map(r => upgrade(r));
  for (const r of up) { if (!(r.type in TYPES)) return no(`This backup holds a kind of record that Jarvis does not know: ${String(r.type).slice(0, 30)}.`); if (ids.has(r.id)) return no('Two records in this file have the same ID.'); ids.add(r.id); const p = problem(r); if (p) return no(`A record of the kind "${r.type}" is not valid: ${p}`); }
  for (const v of vers) { if (typeof v.opId !== 'string' || ops.has(v.opId) || typeof v.recId !== 'string' || !(v.type in TYPES) || !Number.isInteger(v.editedAt) || !REASONS.includes(v.reason) || !(v.before === null || isObj(v.before))) return no('An earlier version in this file is not valid.'); ops.add(v.opId); }
  const t = tidy(up, vers); return { ok: true, backup: { ...(f as unknown as Backup), ...t, counts: countBy(t.records), checksum: await checksum(t.records, t.versions) } };
}
/** What a file would add to the records that are there. Same ID = same record, so nothing can come in twice. */
export interface Plan { fresh: AnyRec[]; same: number; other: AnyRec[]; binned: number }
export function comparePlan(b: Backup, now: AnyRec[]): Plan {
  const have = new Map(now.map(r => [r.id, r])), p: Plan = { fresh: [], same: 0, other: [], binned: 0 };
  for (const r of b.records) { if (r.deletedAt !== null) { p.binned++; continue; } const n = have.get(r.id); if (!n) p.fresh.push(r); else if (n.type === r.type && n.day === r.day && n.deletedAt === null && canonical(n.data) === canonical(r.data)) p.same++; else p.other.push(r); }
  return p;
}
/** Adds records from a file, in groups, through the ordinary way of saving. What is replaced stays as an earlier version. */
export async function addFrom(store: Store, list: AnyRec[]): Promise<number> { for (let i = 0; i < list.length; i += 100) await store.commit(list.slice(i, i + 100).map(r => ({ put: { type: r.type, id: r.id, day: r.day, createdAt: r.createdAt, data: r.data } }) as Op), { reason: 'import' }); return list.length; }
export const TYPE_ORDER = Object.keys(TYPES) as RecType[];
