// One fake cloud per test, shared by any number of browser contexts ("devices").
import AxeBuilder from '@axe-core/playwright';
import { test as base, expect, type Browser, type BrowserContext, type Page } from '@playwright/test';
import { FakeCloud } from '../fake-cloud';
import { CloudError, type MetaState } from '../../src/data/cloud';
import type { AnyRec, Version } from '../../src/data/db';

export { expect };
export const NOW = '2027-02-10T10:00:00+05:30'; // a Wednesday
export type DeviceOptions = { kind?: 'phone' | 'tablet' | 'laptop'; width?: number; height?: number; theme?: 'light' | 'dark'; signedIn?: boolean; now?: string; uid?: string; touch?: boolean; clock?: boolean };
export class World {
  cloud = new FakeCloud(); open: BrowserContext[] = [];
  constructor(private browser: Browser, private opts: Record<string, unknown>) { this.cloud.now = () => Date.parse(NOW); }
  private async answer(op: string, b: Record<string, unknown>): Promise<unknown> {
    const c = this.cloud, set = b.set as string;
    if (op === 'state') return c.state(b.create as MetaState | undefined);
    if (op === 'setState') return c.setState(b as unknown as MetaState);
    if (op === 'get') return c.set(set).get(b.id as string) ?? null;
    if (op === 'hasVersion') return c.verSet(set).has(b.id as string);
    if (op === 'commit') {
      for (const [id, op1] of Object.entries(b.seen as Record<string, string | null>)) if ((c.set(set).get(id)?.opId ?? null) !== op1) return false;
      await c.transact(set, async tx => { (b.recs as AnyRec[]).forEach(r => tx.put(r)); (b.versions as Version[]).forEach(v => tx.putVersion(v)); }); return true;
    }
    if (op === 'changes') { const out: AnyRec[] = []; for await (const p of c.changes(set, b.since as number)) out.push(...p); return out; }
    if (op === 'versions') { const out: Version[] = []; for await (const p of c.versions(set, b.recId as string)) out.push(...p); return out; }
    if (op === 'dropRecords') return c.dropRecords(set, b.ids as string[]);
    if (op === 'dropVersions') return c.dropVersions(set, b.ids as string[]);
    if (op === 'writeBatch') return c.writeBatch(set, b.recs as AnyRec[], b.versions as Version[]);
    if (op === 'isEmpty') return c.isEmpty(set); if (op === 'clearSet') return c.clearSet(set); if (op === 'dropState') return c.dropState();
    throw new CloudError('other');
  }
  async device({ kind = 'phone', width = kind === 'laptop' ? 1366 : 390, height = kind === 'laptop' ? 850 : 844, theme = 'light', signedIn = true, now = NOW, uid = 'testOwner1', touch = false, clock = true }: DeviceOptions = {}): Promise<Page> {
    const ctx = await this.browser.newContext({ ...this.opts, viewport: { width, height }, colorScheme: theme, reducedMotion: 'reduce', hasTouch: touch, acceptDownloads: true }); this.open.push(ctx);
    await ctx.route('**/__cloud/*', async r => {
      const op = r.request().url().split('/').pop()!;
      try { await r.fulfill({ json: { ok: await this.answer(op, r.request().postDataJSON() ?? {}) ?? null } }); } catch (e) { await r.fulfill({ json: { error: e instanceof CloudError ? e.code : 'other' } }).catch(() => {}); if (!(e instanceof CloudError)) throw e; }
    });
    await ctx.addInitScript(([k, s, u]) => {
      (globalThis as { __jarvisTest?: unknown }).__jarvisTest = { uid: u };
      if (sessionStorage.getItem('seeded') || localStorage.getItem('test.seeded')) return; localStorage.setItem('test.seeded', '1');
      localStorage.setItem('jarvis.device', JSON.stringify({ id: 'dev_' + Math.random().toString(16).slice(2, 10), ...(k ? { kind: k } : {}) }));
      if (s) { localStorage.setItem('jarvis.session', JSON.stringify(u)); localStorage.setItem('jarvis.testAuth', u!); }
    }, [kind, signedIn ? '1' : '', uid] as const);
    if (clock) this.cloud.time = Math.max(this.cloud.time, Date.parse(now)); // both clocks agree, unless a test says otherwise
    await ctx.addInitScript(() => { const L: string[] = ((window as unknown as { __ev: string[] }).__ev = []), n = (e: EventTarget | null) => { const x = e as HTMLInputElement | null; return x?.tagName ? `${x.tagName}#${x.id}.${String(x.className).slice(0, 14)}[${x.getAttribute('aria-label') ?? (x.textContent ?? '').slice(0, 20)}]${x.isConnected ? '' : 'GONE'}=${x.value ?? ''}` : String(x); }; for (const t of ['beforeinput', 'input', 'focusin', 'focusout', 'click', 'keydown', 'select', 'close', 'toggle']) addEventListener(t, e => { L.push(`${Math.round(performance.now())} ${t} ${n(e.target)} data=${(e as InputEvent).data ?? ''} act=${n(document.activeElement)}`); if (L.length > 60) L.shift(); }, true); });
    const page = await ctx.newPage(); page.on('pageerror', e => { throw e; });
    if (clock) await page.clock.install({ time: new Date(now) });
    return page;
  }
  async close() { for (const c of this.open) await c.close(); }
}
export const test = base.extend<{ world: World }>({
  world: async ({ browser, baseURL, timezoneId, locale }, use) => { const w = new World(browser, { baseURL, timezoneId, locale, serviceWorkers: 'block' }); await use(w); if (test.info().status !== test.info().expectedStatus) for (const c of w.open) for (const p of c.pages()) console.log('EV', (await p.evaluate(() => (window as unknown as { __ev: string[] }).__ev).catch(e => [String(e)])).join('\nEV ')); await w.close(); },
});
export const noSideScroll = async (p: Page): Promise<void> => { expect(await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0); };
/** Everything this device saved has reached the cloud, the mark for today's opening included. */
export const settled = async (p: Page): Promise<void> => { await expect.poll(() => p.evaluate(() => new Promise<number>(ok => { const r = indexedDB.open('jarvis-v1'); r.onsuccess = () => { const d = r.result, t = d.transaction(['outbox', 'records']); const a = t.objectStore('outbox').count(), b = t.objectStore('records').count(); t.oncomplete = () => { ok(b.result ? a.result : 99); d.close(); }; }; }))).toBe(0); };
/** No serious accessibility finding. Says which colours were measured, so a finding can be understood. */
export const axeClean = async (p: Page, name = ''): Promise<void> => {
  const r = await new AxeBuilder({ page: p }).analyze(), theme = await p.evaluate(() => `${document.documentElement.dataset.theme} ${matchMedia('(prefers-color-scheme: dark)').matches}`);
  expect(r.violations.filter(v => ['serious', 'critical'].includes(v.impact ?? '')).map(v => `${name} [${theme}] ${v.id}: ${v.nodes.slice(0, 3).map(n => `${n.html.slice(0, 160)} (${(n.any[0]?.message ?? '').slice(0, 160)})`).join(' | ')}`)).toEqual([]);
};
