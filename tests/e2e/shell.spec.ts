import { test as base } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { expect, noSideScroll, test } from './help';

test('T-NFR-07 T-NFR-08 sign-in and test page: no serious axe finding, no sideways scroll, both themes', async ({ world }) => {
  for (const theme of ['light', 'dark'] as const) for (const signedIn of [false, true]) {
    const p = await world.device({ width: 320, height: 640, theme, signedIn }); await p.goto(''); await expect(p.getByRole('heading', { level: 1 })).toBeVisible(); await p.waitForTimeout(200);
    await noSideScroll(p); const r = await new AxeBuilder({ page: p }).analyze();
    expect(r.violations.filter(v => ['serious', 'critical'].includes(v.impact ?? '')).map(v => `${v.id}: ${v.nodes[0]?.html}`)).toEqual([]);
  }
});
base('T-FR-SYS-13 installable, and opens with no internet', async ({ browser }) => {
  const c = await browser.newContext(); const p = await c.newPage(); await p.goto('');
  const m = await (await p.request.get('manifest.webmanifest')).json() as { start_url: string; display: string; icons: unknown[] };
  expect([m.start_url, m.display, m.icons.length]).toEqual(['/jarvis/', 'standalone', 3]);
  await p.evaluate(async () => { await navigator.serviceWorker.ready; }); await p.waitForFunction(async () => (await caches.keys()).some(k => k.startsWith('jarvis')));
  await p.waitForTimeout(1500); await c.setOffline(true); await p.reload(); await expect(p.getByRole('heading', { level: 1 })).toContainText('Jarvis'); await c.close();
});
