// The capability list: what ships with the app, plus the user's own part (FR-HOF-01, FR-HOF-02).
import { signal } from '@preact/signals';
import { useEffect } from 'preact/hooks';
import { store } from '../../app/boot';
export interface Capability { id: string; name: string; description: string; keywords: string[]; where: string; version: string; status: string; how: string[]; check?: string }
const list = signal<Capability[]>([]); let loading: Promise<void> | null = null;
export const loadCaps = (): Promise<void> => (loading ??= fetch('/jarvis/capabilities.json').then(r => r.json()).then((c: Capability[]) => { list.value = c; }).catch(e => { loading = null; throw e; }));
export const useCaps = (): Capability[] => { useEffect(() => { void loadCaps().catch(() => {}); }, []); return list.value; };
export const capabilities = (): Capability[] => list.value;
export const capRecId = (id: string): string => `capability_${id}`;
/** What to show: a failed check wins; "verified operational" needs the last check to have passed, where one exists, and the user's OK. */
export function standingOf(c: Capability): { status: string; claimed?: string } {
  const r = store.find('capability', capRecId(c.id))?.data; if (!r) return { status: c.status }; if (r.status === 'failed') return { status: 'failed' };
  const ok = r.userOk && (!c.check || [...(r.history ?? [])].reverse().find(h => h.by === 'check')?.status === 'passed'), claimed = r.checkedBy === 'claimed by a report' ? r.status : undefined; return { status: ok ? 'verified operational' : c.status, claimed };
}
