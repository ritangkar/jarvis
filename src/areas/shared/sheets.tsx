// One form at a time, opened from anywhere: a button, a key or another screen.
import type { VNode } from 'preact';
import { useEffect } from 'preact/hooks';
import { signal } from '@preact/signals';
import { leaving } from '../../design/ui';
import { route } from '../../app/router';
const open = signal<{ n: number; view: () => VNode; at: string } | null>(null); let n = 0;
/** The page a sheet belongs to. The address changes at once, the route a moment later. */
export const here = (): string => location.hash.replace(/^#\/?/, '').split('?')[0]!;
export const openSheet = (view: () => VNode): void => { open.value = { n: ++n, view, at: here() }; };
export const closeSheet = (): void => { open.value = null; };
export function SheetHost() {
  const s = open.value, path = route.value.path; useEffect(() => { if (open.value && open.value.at !== here()) { open.value.at = here(); leaving.value++; } }, [path]);
  return s ? <div key={s.n}>{s.view()}</div> : null;
}
