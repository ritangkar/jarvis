// How two devices' changes come together (FR-SYS-05). Pure functions, tested with random runs.
import { TYPES, type RecType } from './schema.gen';
import type { AnyRec, OutItem, Paths, Reason, Version } from './db';
import { mergeTree } from '../rules/tree';

/** Field kinds that hold many small entries by key, so entries from two devices both survive. */
const MAPS = new Set(['NumMap', 'BoolMap', 'Journal', 'PromptMap', 'MealItems', 'ListItems', 'Exceptions', 'BoardItems', 'FollowUps', 'Satisfied', 'UpkeepLog', 'Talks', 'TextMap']);
export const isMap = (type: RecType, field: string): boolean => MAPS.has(TYPES[type].kinds[field] ?? '');
const DELETED = '@deletedAt', DAY = '@day';
type Data = Record<string, unknown>;

export function same(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (typeof a !== 'object' || typeof b !== 'object' || a === null || b === null) return false;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  const ka = Object.keys(a).filter(k => (a as Data)[k] !== undefined), kb = Object.keys(b).filter(k => (b as Data)[k] !== undefined);
  return ka.length === kb.length && ka.every(k => same((a as Data)[k], (b as Data)[k]));
}

/** Every change between two copies, as 'field' or 'field.key'. */
export function diffRec(before: AnyRec | null, after: AnyRec): Paths {
  const a = (before?.data ?? {}) as Data, b = after.data as Data, out: Paths = {};
  for (const f of new Set([...Object.keys(a), ...Object.keys(b)])) {
    if (isMap(after.type, f)) {
      const x = (a[f] ?? {}) as Data, y = (b[f] ?? {}) as Data;
      for (const k of new Set([...Object.keys(x), ...Object.keys(y)])) if (!same(x[k], y[k])) out[`${f}.${k}`] = { from: x[k], to: y[k] };
    } else if (!same(a[f], b[f])) out[f] = { from: a[f], to: b[f] };
  }
  if ((before?.deletedAt ?? null) !== after.deletedAt) out[DELETED] = { from: before?.deletedAt ?? null, to: after.deletedAt };
  if (before && before.day !== after.day) out[DAY] = { from: before.day, to: after.day };
  return out;
}

function read(rec: AnyRec, path: string): unknown {
  if (path === DELETED) return rec.deletedAt;
  if (path === DAY) return rec.day;
  const i = path.indexOf('.'), d = rec.data as Data;
  return i < 0 ? d[path] : ((d[path.slice(0, i)] ?? {}) as Data)[path.slice(i + 1)];
}
function write(rec: AnyRec, path: string, value: unknown): void {
  if (path === DELETED) { rec.deletedAt = (value ?? null) as number | null; return; }
  if (path === DAY) { rec.day = value as string | null; return; }
  const i = path.indexOf('.'), d = rec.data as Data;
  const put = (o: Data, k: string): void => { if (value === undefined) delete o[k]; else o[k] = value; };
  if (i < 0) return put(d, path);
  const f = path.slice(0, i), map = { ...((d[f] ?? {}) as Data) };
  put(map, path.slice(i + 1)); d[f] = map;
}
export function applyPaths(rec: AnyRec, paths: Paths): AnyRec {
  const out = { ...rec, data: { ...rec.data } } as AnyRec;
  for (const [p, c] of Object.entries(paths)) write(out, p, c.to);
  return out;
}
/** Settings hold the owner's choices as one field, so the later device wins there. The tree is the exception: it takes the higher number of the two, so a watering is never lost and never counted twice (5.4.2). */
type WithTree = { tree?: unknown } | undefined;
const rest = (p: unknown): Data => { const { tree: _t, ...o } = (p ?? {}) as Data; void _t; return o; };
export function keepTree(prefs: unknown, other: unknown): unknown { const tree = mergeTree((prefs as WithTree)?.tree, (other as WithTree)?.tree); return tree ? { ...((prefs ?? {}) as Data), tree } : prefs; }
/** Two unsent edits become one: keep the first "from" and the last "to". */
export function joinPaths(a: Paths, b: Paths): Paths {
  const out: Paths = { ...a };
  for (const [p, c] of Object.entries(b)) out[p] = p in out ? { from: out[p]!.from, to: c.to } : c;
  return out;
}

export interface MergeResult {
  /** What the cloud should hold now, or null to leave it as it is. */
  write: AnyRec | null;
  /** What this device should hold. */
  result: AnyRec;
  /** The copy that lost, kept so nothing disappears silently. */
  conflict: Version | null;
}
const conflictOf = (item: OutItem, loser: AnyRec, at: number): Version =>
  ({ opId: `${item.opId}-c`, recId: item.recId, type: item.type, editedAt: at, editedBy: loser.editedBy, reason: 'conflict' as Reason, before: loser });

/** Decide what one waiting change does to the cloud copy. */
export function mergeOut(cloud: AnyRec | null, item: OutItem): MergeResult {
  const mine = item.doc;
  if (!cloud) return { write: mine, result: mine, conflict: null };
  if (cloud.opId === item.opId) return { write: null, result: cloud, conflict: null };
  if (cloud.opId === item.baseOp) { const w = { ...mine, createdAt: cloud.createdAt } as AnyRec; return { write: w, result: w, conflict: null }; }
  const mineIsLater = item.editedAt > cloud.editedAt || (item.editedAt === cloud.editedAt && item.opId > cloud.opId);

  if (!item.paths) { // whole record: the later edit wins, the other copy is kept
    if (mineIsLater) { const w = { ...mine, createdAt: cloud.createdAt } as AnyRec; return { write: w, result: w, conflict: conflictOf(item, cloud, item.editedAt) }; }
    return { write: null, result: cloud, conflict: conflictOf(item, mine, cloud.editedAt) };
  }
  let out = { ...cloud, data: { ...cloud.data } } as AnyRec, lost: AnyRec | null = null, changed = false;
  for (const [p, c] of Object.entries(item.paths)) {
    const now = read(cloud, p);
    if (item.type === 'settings' && p === 'prefs') {
      // The choices as before, one device or the other; the tree from both.
      const own = same(rest(now), rest(c.to)), apart = !own && !same(rest(now), rest(c.from)), take = own || !apart || mineIsLater, to = keepTree(take ? c.to : now, take ? now : c.to); if (apart) lost = mineIsLater ? cloud : mine;
      if (!same(now, to)) { out = applyPaths(out, { [p]: { from: now, to } }); changed = true; } continue;
    }
    if (same(now, c.to)) continue;
    if (!same(now, c.from)) lost = mineIsLater ? cloud : mine; // both changed the same entry
    if (same(now, c.from) || mineIsLater) { out = applyPaths(out, { [p]: c }); changed = true; }
  }
  if (!changed) return { write: null, result: cloud, conflict: lost ? conflictOf(item, lost, cloud.editedAt) : null };
  const w = { ...out, v: Math.max(cloud.v, mine.v), opId: item.opId, editedAt: Math.max(cloud.editedAt, item.editedAt), editedBy: mine.editedBy } as AnyRec;
  return { write: w, result: w, conflict: lost ? conflictOf(item, lost, w.editedAt) : null };
}
