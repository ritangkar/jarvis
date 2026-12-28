// What every screen uses to read records and to save with an Undo.
import { useEffect, useState } from 'preact/hooks';
import type { RecType } from '../../data/schema.gen';
import type { Done } from '../../data/store';
import { connected, online, store, sync, today } from '../../app/boot';
import { toast } from '../../design/ui';
import { logEvent } from '../../data/log';
export { store, today };

/** Loads these types once. true when they are in memory. */
export function useTypes(types: RecType[]): boolean {
  // A page can ask for more kinds when its address changes, so the answer is looked up each time and never remembered.
  const [, again] = useState(0);
  useEffect(() => { let on = true; if (!store.isLoaded(types)) void store.load(types).then(() => on && again(n => n + 1)); return () => { on = false; }; }, [types.join()]);
  return store.isLoaded(types);
}
/** The first sync of this start is over, or can't happen. Questions that another device may have answered wait for it. */
export const settled = (): boolean => { void connected.value; return !online.value || Boolean(sync?.lastDone.value) || ['refused', 'quota', 'other', 'update', 'deleting', 'gone'].includes(sync?.phase.value ?? ''); };
export const FULL = 'This device is out of space. Free some space, then try again. Nothing was saved just now.';
export function sayError(e: unknown): string {
  const n = (e as Error).name, inner = (e as { inner?: Error }).inner?.name;
  if (n === 'QuotaExceededError' || inner === 'QuotaExceededError') return FULL;
  if (e instanceof Error && e.constructor.name !== 'Error' && !/Dexie|Database|Abort/.test(n)) return e.message;
  logEvent(`save ${n}`); return 'That could not be saved. Nothing was changed. Please try again.';
}
/** Saves, says so, offers Undo. Returns null and shows the reason when it did not work. */
export async function save(work: Promise<Done>, said: string | ((d: Done) => string)): Promise<Done | null> {
  try { const d = await work; toast(typeof said === 'string' ? said : said(d), async () => { try { await d.undo(); } catch (e) { toast(sayError(e)); } }); return d; } catch (e) { toast(sayError(e)); return null; }
}
/** For forms: the reason is shown beside the form instead. */
export async function trySave(work: Promise<Done>, said: string): Promise<string | null> {
  try { const d = await work; toast(said, () => d.undo()); return null; } catch (e) { return sayError(e); }
}
