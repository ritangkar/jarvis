// Version 4: the way around, Today, the +, forms and charts. The numbers are the parts of the 4.0 request.
import type { Page } from '@playwright/test';
import { axeClean, expect, noSideScroll, test } from './help';
import { MODULES } from '../../src/app/map';
import { seed } from './seed';
import { life, T } from './v3-data';
type S = [string, string, object, string?];
const rows: S[] = [...(life as S[]).filter(r => r[1] !== `day_${T}` && r[1] !== 'settings'), ['settings', 'settings', { workNoticeSeen: true, setupDone: true }], ['day', `day_${T}`, { planned: true, opened: true }, T], ['habit', 'habit_w', { name: 'Walk', area: 'health', cadence: 'daily', target: 1, start: '2027-01-01' }]];
const open = async (world: Parameters<Parameters<typeof test>[2]>[0]['world'], at = '#/', kind: 'phone' | 'laptop' = 'phone'): Promise<Page> => { seed(world, rows as never); const p = await world.device({ kind }); await p.goto(at); await expect(p.getByRole('heading', { level: 1 })).toBeVisible(); return p; };
const part = (p: Page, name: string) => p.getByRole('region', { name });

test('V4-6 every page of the map opens, and shows where it is', async ({ world }) => {
  test.setTimeout(90_000); const p = await open(world, '#/', 'laptop'), rail = p.getByRole('navigation', { name: 'Areas' });
  for (const m of MODULES) for (const g of m.groups) for (const [path, name] of g.pages) {
    await p.goto(`#/${path}`); if (path) await expect.soft(p.getByRole('heading', { level: 1 }), path).toContainText(name === 'Overview' ? m.name : name); await expect(p.getByText('This screen stopped working')).toHaveCount(0);
    await expect(rail.locator('.mod.open > a'), path).toContainText(m.name); if (g.name !== 'Overview' && g.name !== m.name) await expect(rail.locator('.kids a[aria-current]'), path).toHaveText(g.name);
  }
});
test('V4-6 on a phone: the dock, All areas and the sections reach everything', async ({ world }) => {
  const p = await open(world, '#/more'), all = p.getByRole('navigation', { name: 'All areas' }); for (const m of MODULES) await expect(all.getByRole('region', { name: m.name, exact: true })).toBeVisible(); await all.getByRole('link', { name: 'Medical' }).click(); await expect(p).toHaveURL(/medical\/medicines$/); await expect(p.getByRole('navigation', { name: 'Main' }).locator('a[aria-current]')).toHaveText('Body'); await noSideScroll(p);
});
test('V4-7 Today: a task is in one place, a ticked suggestion stays put, and keeping one is a choice', async ({ world }) => {
  const p = await open(world), f = part(p, 'Focus'), day = () => (world.cloud.set('main').get(`day_${T}`)?.data ?? {}) as { top?: Record<string, boolean> };
  await expect(f.getByRole('checkbox')).toHaveCount(3); await expect(f.getByText(/suggested/)).toHaveCount(3); expect(day().top).toBeUndefined();
  const names = await f.getByRole('checkbox').evaluateAll(l => l.map(e => e.querySelector('.t > span')!.textContent)); for (const n of names) await expect(p.getByRole('checkbox', { name: n! })).toHaveCount(1);
  await f.getByRole('checkbox').nth(1).click(); await expect(f.getByRole('checkbox').nth(1)).toBeChecked(); expect(await f.getByRole('checkbox').evaluateAll(l => l.map(e => e.querySelector('.t > span')!.textContent))).toEqual(names);
  await f.getByRole('button', { name: `Keep ${names[0]} for today` }).click(); await expect.poll(() => Object.keys(day().top ?? {}).length).toBe(1);
});
test('V4-7 Today: mood, energy, habit and water with one press each', async ({ world }) => {
  const p = await open(world), c = part(p, 'Daily check-in'), day = () => (world.cloud.set('main').get(`day_${T}`)?.data ?? {}) as Record<string, unknown>;
  await c.getByRole('radiogroup', { name: 'Mood' }).getByRole('radio', { name: 'Good', exact: true }).click(); await c.getByRole('radiogroup', { name: 'Energy' }).getByRole('radio', { name: 'Low', exact: true }).click(); await c.getByRole('checkbox', { name: 'Walk' }).click(); await c.getByRole('button', { name: 'Add a glass of water' }).click();
  await expect.poll(() => [day().mood, day().energy, Object.keys((day().water ?? {}) as object).length, Object.keys((day().habits ?? {}) as object)]).toEqual([4, 2, 1, ['habit_w']]); await c.getByRole('radiogroup', { name: 'Mood' }).getByRole('radio', { name: 'Good', exact: true }).click(); await expect.poll(() => day().mood).toBeUndefined();
});
test('V4-7 Today: two things need a look, the rest is one press away; the bell shows them all', async ({ world }) => {
  const p = await open(world), a = part(p, 'For your attention'); await expect(a.locator('.promptrow:visible')).toHaveCount(2); await a.getByText(/^\d+ more$/).click(); const n = await a.locator('.promptrow:visible').count(); expect(n).toBeGreaterThan(2);
  await p.getByRole('button', { name: `${n} things to look at` }).click(); await expect(p.getByRole('dialog').locator('.promptrow')).toHaveCount(n); await axeClean(p, 'attention');
});
test('V4-7 Today: a press on the strip opens the plan; parts can be hidden and moved', async ({ world }) => {
  const p = await open(world), s = p.locator('.strip-in'); await expect(s).toHaveAccessibleName(/planned/); await s.focus(); await p.keyboard.press('ArrowLeft'); await p.keyboard.press('Enter'); await expect(p.getByRole('dialog')).toBeVisible(); await p.getByRole('dialog').getByRole('button', { name: 'Close' }).click(); await expect(p.getByRole('dialog')).toHaveCount(0); await noSideScroll(p);
  await p.goto('#/settings'); await p.getByRole('button', { name: 'Move At a glance up' }).click(); await p.getByRole('switch', { name: 'Further ahead' }).click(); await p.goto('#/'); await expect(part(p, 'Further ahead')).toHaveCount(0); const y = async (n: string): Promise<number> => (await part(p, n).boundingBox())!.y; await expect(part(p, 'Focus')).toBeVisible(); expect(await y('At a glance')).toBeLessThan(await y('Focus'));
});
test('V4-10 the + offers what fits the area, and the everyday four everywhere', async ({ world }) => {
  const p = await open(world), d = p.getByRole('dialog'), plus = p.getByRole('button', { name: 'Add or find' });
  for (const [at, own] of [['', 'Mood'], ['money', 'Bill'], ['body', 'Symptom'], ['mind/goals', 'Journal'], ['work', 'Achievement'], ['life', 'Document']] as const) { await p.goto(`#/${at}`); await plus.click(); const g = d.getByRole('group', { name: 'Quick log' }); await expect(g.getByRole('button')).toHaveCount(8); for (const n of [own, 'Water', 'Expense', 'Meal', 'Task']) await expect(g.getByRole('button', { name: n, exact: true }), `${at} ${n}`).toBeVisible(); await p.keyboard.press('Escape'); await expect(d).toHaveCount(0); }
  await p.goto('#/work'); await plus.click(); await d.getByRole('button', { name: 'Achievement', exact: true }).click(); await expect(d.getByRole('textbox').first()).toBeFocused(); await expect(d.getByText('Needed').first()).toBeVisible();
});
test('V4-11 what is expected is not drawn like what was logged', async ({ world }) => {
  const p = await open(world, '#/money/forecast'); await expect(p.getByText('Expected, not logged')).toBeVisible(); await expect(p.locator('.plot path[stroke-dasharray]').first()).toBeAttached(); await p.goto('#/body/trends'); await expect(p.getByText('Expected, not logged')).toHaveCount(0);
});
