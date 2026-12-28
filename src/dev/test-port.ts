// Test builds only (vite build --mode test). Removed from the published app; tools/check-build.mjs checks that.
import type { AuthPort } from '../auth/session';
import type { AnyRec, Version } from '../data/db';
import { CloudError, type Cloud, type CloudTx, type MetaState } from '../data/cloud';

interface TestConfig { uid?: string; emulator?: { auth?: string; firestore: string } }
const cfg = (): TestConfig => (globalThis as { __jarvisTest?: TestConfig }).__jarvisTest ?? {};
async function call<T>(op: string, body: unknown = {}): Promise<T> {
  if (!navigator.onLine) throw new CloudError('offline');
  let r: Response; try { r = await fetch(`/jarvis/__cloud/${op}`, { method: 'POST', body: JSON.stringify(body) }); } catch { throw new CloudError('offline'); }
  const j = await r.json() as { ok: T; error?: string }; if (j.error) throw new CloudError(j.error as 'other'); return j.ok;
}
/** Talks to the fake cloud that Playwright serves, so two browser windows can be two devices. */
class HttpCloud implements Cloud {
  state(create?: MetaState) { return call<MetaState | null>('state', { create }); }
  setState(s: MetaState) { return call<void>('setState', s); }
  async transact<T>(set: string, fn: (tx: CloudTx) => Promise<T>): Promise<T> {
    for (let i = 0; i < 5; i++) {
      const seen: Record<string, string | null> = {}, recs: AnyRec[] = [], versions: Version[] = [];
      const out = await fn({
        state: () => call('state'), get: async id => { const r = await call<AnyRec | null>('get', { set, id }); seen[id] = r?.opId ?? null; return r; },
        hasVersion: id => call('hasVersion', { set, id }), put: r => { recs.push(r); }, putVersion: v => { versions.push(v); },
      });
      if (await call<boolean>('commit', { set, seen, recs, versions })) return out;
    }
    throw new CloudError('busy');
  }
  async *changes(set: string, since: number) { yield await call<AnyRec[]>('changes', { set, since }); }
  async *versions(set: string, recId?: string) { yield await call<Version[]>('versions', { set, recId }); }
  dropRecords(set: string, ids: string[]) { return call<void>('dropRecords', { set, ids }); }
  dropVersions(set: string, ids: string[]) { return call<void>('dropVersions', { set, ids }); }
  writeBatch(set: string, recs: AnyRec[], versions: Version[]) { return call<void>('writeBatch', { set, recs, versions }); }
  isEmpty(set: string) { return call<boolean>('isEmpty', { set }); }
  async clearSet(set: string, tick?: (n: number) => void) { await call<void>('clearSet', { set }); tick?.(1); }
  dropState() { return call<void>('dropState'); }
}
export async function testPort(): Promise<AuthPort | null> {
  const c = cfg(); if (c.emulator) return (await import('../auth/firebase')).createFirebase({ emulator: c.emulator });
  const id = c.uid ?? 'testOwner1', KEY = 'jarvis.testAuth';
  const come = async (): Promise<string> => { if (!navigator.onLine) throw Object.assign(new Error('offline'), { code: 'auth/network-request-failed' }); localStorage.setItem(KEY, id); return id; };
  return {
    current: async () => localStorage.getItem(KEY), popup: come, withToken: come, signOut: async () => { localStorage.removeItem(KEY); },
    confirmAgain: async () => {}, deleteAccount: async () => { localStorage.removeItem(KEY); }, cloud: () => new HttpCloud(),
    message: e => ((e as { code?: string }).code?.includes('network') ? "You're offline. Signing in needs the internet." : 'Sign-in did not work.'), configured: true,
  };
}
