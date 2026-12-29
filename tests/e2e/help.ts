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
  async device({ kind = 'phone', width = kind === 'laptop' ? 1366 : 390, height = kind === 'laptop' ? 850 : 844, theme, signedIn = true, now = NOW, uid = 'testOwner1', touch = false, clock = true }: DeviceOptions = {}): Promise<Page> {
    const ctx = await this.browser.newContext({ ...this.opts, viewport: { width, height }, colorScheme: theme ?? 'light', reducedMotion: 'reduce', hasTouch: touch, acceptDownloads: true }); this.open.push(ctx);
    await ctx.route('**/__cloud/*', async r => {
      const op = r.request().url().split('/').pop()!;
      try { await r.fulfill({ json: { ok: await this.answer(op, r.request().postDataJSON() ?? {}) ?? null } }); } catch (e) { await r.fulfill({ json: { error: e instanceof CloudError ? e.code : 'other' } }).catch(() => {}); if (!(e instanceof CloudError)) throw e; }
    });
    await ctx.addInitScript(([k, s, u, look]) => {
      (globalThis as { __jarvisTest?: unknown }).__jarvisTest = { uid: u };
      if (sessionStorage.getItem('seeded') || localStorage.getItem('test.seeded')) return; localStorage.setItem('test.seeded', '1');
      if (look) localStorage.setItem('jarvis.theme', '"device"'); // a test that names a theme is an owner who chose the look of the device
     
      localStorage.setItem('jarvis.device', JSON.stringify({ id: 'dev_' + Math.random().toString(16).slice(2, 10), ...(k ? { kind: k } : {}) }));
      if (s) { localStorage.setItem('jarvis.session', JSON.stringify(u)); localStorage.setItem('jarvis.testAuth', u!); }
    }, [kind, signedIn ? '1' : '', uid, theme ? '1' : ''] as const);
    if (clock) this.cloud.time = Math.max(this.cloud.time, Date.parse(now)); // both clocks agree, unless a test says otherwise
    const page = await ctx.newPage(); page.on('pageerror', e => { throw e; });
    if (clock) await page.clock.install({ time: new Date(now) });
    return page;
  }
  async close() { for (const c of this.open) await c.close(); }
}
export const test = base.extend<{ world: World }>({
  world: async ({ browser, baseURL, timezoneId, locale }, use) => { const w = new World(browser, { baseURL, timezoneId, locale, serviceWorkers: 'block' }); await use(w); await w.close(); },
});
/** Nothing is wider than the screen; if something is, it is named. */
export const noSideScroll = async (p: Page): Promise<void> => { expect(await p.evaluate(() => { const W = document.documentElement.clientWidth; return document.documentElement.scrollWidth > W ? `${location.hash}: ${[...document.querySelectorAll('main *')].filter(e => e.getBoundingClientRect().right > W + 0.4 && ![...e.children].some(c => c.getBoundingClientRect().right > W + 0.4)).slice(0, 4).map(e => `${e.tagName}.${e.getAttribute('class')} "${(e.textContent ?? '').slice(0, 40)}"`).join(' | ')}` : ''; })).toBe(''); };
/** Everything this device saved has reached the cloud, the mark for today's opening included. */
export const settled = async (p: Page): Promise<void> => { await expect.poll(() => p.evaluate(() => new Promise<number>(ok => { const r = indexedDB.open('jarvis-v1'); r.onsuccess = () => { const d = r.result, t = d.transaction(['outbox', 'records']); const a = t.objectStore('outbox').count(), b = t.objectStore('records').count(); t.oncomplete = () => { ok(b.result ? a.result : 99); d.close(); }; }; }))).toBe(0); };
/** No serious accessibility finding. Says which colours were measured, so a finding can be understood. */
export const axeClean = async (p: Page, name = ''): Promise<void> => {
  const r = await new AxeBuilder({ page: p }).analyze(), theme = await p.evaluate(() => `${document.documentElement.dataset.theme} ${matchMedia('(prefers-color-scheme: dark)').matches}`);
  expect(r.violations.filter(v => ['serious', 'critical'].includes(v.impact ?? '')).map(v => `${name} [${theme}] ${v.id}: ${v.nodes.slice(0, 3).map(n => `${n.html.slice(0, 160)} (${(n.any[0]?.message ?? '').slice(0, 160)})`).join(' | ')}`)).toEqual([]);
};
/** Add or find, wherever this page has it: on the phone's home the mic stands in the middle, so the keys open it there (5.4, 3). */
export const plus = async (p: Page): Promise<void> => { const mic = p.getByRole('button', { name: 'Speak or type your day' }), add = p.getByRole('button', { name: 'Add or find' }).first(); await expect(p.locator('dialog[open]')).toHaveCount(0); await expect(mic.or(add).first()).toBeVisible(); await expect(p.locator('main h1').first()).toBeAttached(); if (await mic.count()) await p.keyboard.press('Control+k'); else await add.click(); await expect(p.getByRole('dialog').first()).toBeVisible(); };
/** The four things logged most: behind + on a phone, behind Add or find on a laptop. */
export const quickLog = async (p: Page, what: 'Water' | 'Expense' | 'Meal' | 'Task'): Promise<void> => { await plus(p); await p.getByRole('group', { name: 'Quick log' }).getByRole('button', { name: what }).click(); };
/** What a page adds sits first in the sheet behind Add. */
export const addHere = async (p: Page, name: string | RegExp): Promise<void> => { await plus(p); await p.getByRole('dialog').getByRole('button', { name, exact: typeof name === 'string' }).click(); };
/** Everything on home that asks for something, whole: behind the line that counts it, or behind the line about bills. */
export const attentionSheet = async (p: Page) => { await p.getByRole('region', { name: 'Needs attention' }).locator('.hline').last().click(); return p.getByRole('dialog'); };
