// Every screen of 3.0 on a phone and a laptop, light and dark, with records and without.
import { axeClean, expect, noSideScroll, test } from './help';
import { seed } from './seed';
import { base, life, PAGES } from './v3-data';
const out = process.env.JARVIS_SHOTS, half = Math.ceil(PAGES.length / 2);
for (const [kind, theme] of [['phone', 'light'], ['phone', 'dark'], ['laptop', 'light'], ['laptop', 'dark']] as const) for (const part of [0, 1]) test(`V3-15 V3-18.6 screens ${kind} ${theme}, part ${part + 1}: readable, nothing sticks out`, async ({ world }) => {
  test.setTimeout(100_000); seed(world, life); const p = await world.device({ kind }); await p.emulateMedia({ colorScheme: theme }); const errors: string[] = []; p.on('pageerror', e => errors.push(e.message));
  for (const [n, a] of PAGES.slice(part * half, (part + 1) * half)) { await p.goto(`#/${a}`); const h = p.getByRole('heading', { level: 1 }); await expect(h, n).toBeVisible(); await expect(h, n).not.toHaveText('Loading'); await expect(h, n).not.toHaveText(/Not found|Nothing here/); await p.waitForTimeout(120); if (out) await p.screenshot({ path: `${out}/v3-${n}-${kind}-${theme}.png`, fullPage: kind === 'phone' }); await noSideScroll(p); await axeClean(p, n); await expect(p.getByText('This screen stopped working'), n).toHaveCount(0); }
  expect(errors).toEqual([]);
});
test('V3-18.2 every screen says something useful when there is nothing yet', async ({ world }) => {
  test.setTimeout(90_000); seed(world, base); const p = await world.device(), errors: string[] = []; p.on('pageerror', e => errors.push(e.message));
  for (const [n, a] of PAGES.filter(([, x]) => !/_/.test(x))) { await p.goto(`#/${a}`); const h = p.getByRole('heading', { level: 1 }); await expect(h, n).toBeVisible(); await expect(h, n).not.toHaveText('Loading'); await expect(p.getByText('This screen stopped working'), n).toHaveCount(0); await expect(p.locator('main'), n).not.toContainText(/undefined|NaN|\[object/); await noSideScroll(p); }
  expect(errors).toEqual([]);
});
