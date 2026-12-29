// Version 4: the way around, Today, the +, forms and charts. The numbers are the parts of the 4.0 request.
import type { Page } from '@playwright/test';
import { axeClean, expect, noSideScroll, test, plus } from './help';
import { MODULES } from '../../src/app/map';
import { seed } from './seed';
import { life, T } from './v3-data';
type S = [string, string, object, string?];
const rows: S[] = [...(life as S[]).filter(r => r[1] !== `day_${T}` && r[1] !== 'settings'), ['settings', 'settings', { workNoticeSeen: true, setupDone: true }], ['day', `day_${T}`, { planned: true, opened: true }, T], ['habit', 'habit_w', { name: 'Walk', area: 'health', cadence: 'daily', target: 1, start: '2027-01-01' }]];
const open = async (world: Parameters<Parameters<typeof test>[2]>[0]['world'], at = '#/', kind: 'phone' | 'laptop' = 'phone', now?: string): Promise<Page> => { seed(world, rows as never); const p = await world.device({ kind, ...(now ? { now } : {}) }); await p.goto(at); await expect(p.getByRole('heading', { level: 1 })).toBeVisible(); return p; };
const part = (p: Page, name: string) => p.getByRole('region', { name });

test('V4-6 every page of the map opens, and shows where it is', async ({ world }) => {
  test.setTimeout(90_000); const p = await open(world, '#/', 'laptop'), rail = p.getByRole('navigation', { name: 'Areas' });
  for (const m of MODULES) for (const g of m.groups) for (const [path, name] of g.pages) {
    await p.goto(`#/${path}`); if (path) await expect.soft(p.getByRole('heading', { level: 1 }), path).toContainText(name); await expect(p.getByText('This screen stopped working')).toHaveCount(0);
    await expect(rail.locator('.mod.open > a'), path).toContainText(m.name); if (g.name !== 'Overview' && g.name !== m.name) await expect(rail.locator('.kids a[aria-current]'), path).toHaveText(g.name);
  }
});
test('V4-6 on a phone: the dock, All areas and the sections reach everything', async ({ world }) => {
  const p = await open(world, '#/more'), all = p.locator('main'); for (const m of MODULES.slice(3)) await expect(all.getByRole('region', { name: m.name, exact: true })).toBeVisible(); await expect(all.getByRole('region', { name: 'Jarvis', exact: true })).toBeVisible(); await p.goto('#/body'); await p.getByRole('navigation', { name: 'In Body' }).getByRole('link', { name: /^Medicines/ }).click(); await expect(p).toHaveURL(/medical\/medicines$/); await expect(p.getByRole('navigation', { name: 'Main' }).locator('a[aria-current]')).toHaveText('Body'); await noSideScroll(p);
});
test('V4-7 Today: a task is in one place, a ticked suggestion stays put, and keeping one is a choice', async ({ world }) => {
  const p = await open(world, '#/plan'), f = part(p, 'Focus'), day = () => (world.cloud.set('main').get(`day_${T}`)?.data ?? {}) as { top?: Record<string, boolean> };
  await expect(f.getByRole('checkbox')).toHaveCount(3); await expect(f.getByText(/suggested/)).toHaveCount(3); expect(day().top).toBeUndefined();
  const names = await f.getByRole('checkbox').evaluateAll(l => l.map(e => e.querySelector('.t > span')!.textContent)); for (const n of names) await expect(p.getByRole('checkbox', { name: n! })).toHaveCount(1);
  await f.getByRole('checkbox').nth(1).click(); await expect(f.getByRole('checkbox').nth(1)).toBeChecked(); expect(await f.getByRole('checkbox').evaluateAll(l => l.map(e => e.querySelector('.t > span')!.textContent))).toEqual(names);
  await f.getByRole('button', { name: `Keep ${names[0]} for today` }).click(); await expect.poll(() => Object.keys(day().top ?? {}).length).toBe(1);
});
test('V4-7 5.0 Today: mood, energy, habit and water with one press each', async ({ world }) => {
  const p = await open(world, '#/', 'phone', `${T}T19:00:00+05:30`), c = p.locator('main'), day = () => (world.cloud.set('main').get(`day_${T}`)?.data ?? {}) as Record<string, unknown>;
  await c.getByRole('radiogroup', { name: 'Mood' }).getByRole('radio', { name: '4, Good', exact: true }).click(); await c.getByRole('radiogroup', { name: 'Energy' }).getByRole('radio', { name: '2, Low', exact: true }).click(); await c.getByRole('button', { name: /^Walk/ }).click(); await plus(p); await p.getByRole('group', { name: 'Quick log' }).getByRole('button', { name: 'Water' }).click();
  await expect.poll(() => [day().mood, day().energy, Object.keys((day().water ?? {}) as object).length, Object.keys((day().habits ?? {}) as object)]).toEqual([4, 2, 1, ['habit_w']]); await c.getByRole('radiogroup', { name: 'Mood' }).getByRole('radio', { name: '4, Good', exact: true }).click(); await expect.poll(() => day().mood).toBeUndefined();
});
test('V4-7 Today: two things need a look, the rest is one press away; the sheet shows them all', async ({ world }) => {
  const p = await open(world), a = part(p, 'Needs attention'); await expect(a).toContainText(/\d more things? needs? attention/); expect(await a.locator('.hcard').count()).toBeLessThanOrEqual(3); await a.locator('.hline').last().click(); await expect(p.getByRole('dialog')).toBeVisible();
  // What the lines count is what the sheet shows, also when the rules add something a few seconds later: both are read in the same moment.
  await expect.poll(() => p.evaluate(() => { const home = document.querySelector('[aria-label="Needs attention"]')!, lines = [...home.querySelectorAll('.hline')].map(e => e.textContent ?? ''), n = lines.reduce((sum, t) => sum + (/^\d+ (more things?|bills?|payments?) /.test(t) ? parseInt(t) : 1), 0); return document.querySelectorAll('dialog .promptrow, dialog .rec').length - n - home.querySelectorAll('.promptrow, .rec').length; })).toBe(0); await axeClean(p, 'attention');
});
test('V4-7 Today: a press on the strip opens the plan; parts can be hidden and moved', async ({ world }) => {
  const p = await open(world, `#/day/${T}`), s = p.locator('.strip-in'); await expect(s).toHaveAccessibleName(/planned/); await s.focus(); await p.keyboard.press('ArrowLeft'); await p.keyboard.press('Enter'); await expect(p.getByRole('dialog')).toBeVisible(); await p.getByRole('dialog').getByRole('button', { name: 'Close' }).click(); await expect(p.getByRole('dialog')).toHaveCount(0); await noSideScroll(p);
  await p.goto('#/settings/today'); for (let n = 0; n < 6; n++) { await p.getByRole('button', { name: 'Move Last 7 days' }).click(); await p.getByRole('button', { name: 'Move up' }).click(); } await p.getByRole('switch', { name: 'Eaten today' }).click(); await p.goto('#/'); await expect(part(p, 'Eaten today')).toHaveCount(0); const y = async (n: string): Promise<number> => (await part(p, n).boundingBox())!.y; await expect(part(p, 'Next 7 days').or(p.getByRole('navigation', { name: 'Next 7 days' }))).toBeVisible(); expect(await y('Last 7 days')).toBeLessThan((await p.getByRole('navigation', { name: 'Next 7 days' }).boundingBox())!.y);
});
test('V4-10 the + offers what fits the area, and the everyday four everywhere', async ({ world }) => {
  const p = await open(world), d = p.getByRole('dialog');
  for (const [at, own] of [['', 'Mood'], ['money', 'Bill'], ['body', 'Symptom'], ['mind/goals', 'Journal'], ['work', 'Achievement'], ['life', 'Document']] as const) { await p.goto(`#/${at}`); await plus(p); const g = d.getByRole('group', { name: 'Quick log' }); await expect(g.getByRole('button')).toHaveCount(8); for (const n of [own, 'Water', 'Expense', 'Meal', 'Task']) await expect(g.getByRole('button', { name: n, exact: true }), `${at} ${n}`).toBeVisible(); await p.keyboard.press('Escape'); await expect(d).toHaveCount(0); }
  await p.goto('#/work'); await plus(p); await d.getByRole('button', { name: 'Achievement', exact: true }).click(); await expect(d.getByRole('textbox').first()).toBeFocused(); await expect(d.getByText('Needed')).toHaveCount(0);
});
test('V4-11 what is expected is not drawn like what was logged', async ({ world }) => {
  const p = await open(world, '#/money/forecast'); await expect(p.getByText('Expected, not logged')).toBeVisible(); await expect(p.locator('.plot path[stroke-dasharray]').first()).toBeAttached(); await p.goto('#/body/trends'); await expect(p.getByText('Expected, not logged')).toHaveCount(0);
});
test('S5 the parts of Today are moved by dragging the handle, and the order is the one Today uses', async ({ world }) => {
  const p = await open(world, '#/settings/today'), at = async (n: string) => (await p.getByRole('button', { name: `Move ${n}` }).boundingBox())!, order = () => ((world.cloud.set('main').get('settings')?.data as { prefs?: { order?: string[] } }).prefs ?? {}).order; expect(order()).toBeUndefined();
  await p.getByRole('button', { name: 'Move Medicines and supplements' }).evaluate(e => e.scrollIntoView({ block: 'center' })); const a = await at('Medicines and supplements'), b = await at('Bills and attention'); await p.mouse.move(a.x + 20, a.y + 20); await p.mouse.down(); await p.mouse.move(a.x + 20, a.y - 20, { steps: 4 }); await p.mouse.move(b.x + 20, b.y + 4, { steps: 8 }); await p.mouse.up(); await expect.poll(order).toEqual(['meds', 'attention', 'eaten', 'feel', 'tomorrow', 'days', 'week', 'changed']);
});
