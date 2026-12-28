import { axeClean, expect, noSideScroll, test } from './help';
const SIZES = [320, 390, 768, 1024, 1366, 1920], OUT = process.env.JARVIS_SHOTS;
for (const theme of ['light', 'dark'] as const) for (const width of SIZES)
  test(`T-FR-SYS-11 T-NFR-07 T-NFR-08 gallery ${theme} ${width}`, async ({ world }) => {
    const p = await world.device({ theme, width, height: 900, kind: width >= 1024 ? 'laptop' : 'phone' }); await p.goto('#/gallery'); await expect(p.getByRole('heading', { level: 1 })).toContainText('You can spend'); await p.waitForTimeout(500);
    await noSideScroll(p); if (OUT) await p.screenshot({ path: `${OUT}/gallery-${theme}-${width}.png`, fullPage: width !== 390 });
    if ([390, 1366].includes(width)) { await axeClean(p); }
    const small = await p.evaluate(() => [...document.querySelectorAll('button,a,input,select,[role=option]')].filter(e => { const r = e.getBoundingClientRect(); return r.width > 0 && !(e as HTMLElement).closest('.dots7,.vh,.skip') && (r.height < 43.5 || r.width < 43.5); }).map(e => e.outerHTML.slice(0, 120))); expect(small).toEqual([]);
  });
test('T-NFR-07 sheet: focus goes in, stays, asks before losing changes, and comes back', async ({ world }) => {
  const p = await world.device({ kind: 'laptop' }); await p.goto('#/gallery'); const open = p.getByRole('button', { name: 'Open a sheet' }); await open.click();
  await expect(p.getByLabel('What was it?')).toBeFocused(); for (let i = 0; i < 12; i++) await p.keyboard.press('Tab'); expect(await p.evaluate(() => document.activeElement === document.body || !!document.activeElement?.closest('dialog'))).toBe(true);
  await p.getByLabel('What was it?').fill('Tea'); await p.keyboard.press('Escape'); await expect(p.getByText('Keep editing or discard?')).toBeVisible(); await p.getByRole('button', { name: 'Keep editing' }).click(); await expect(p.getByLabel('What was it?')).toHaveValue('Tea');
  await p.keyboard.press('Escape'); await p.getByRole('button', { name: 'Discard' }).click(); await expect(p.locator('dialog.sheet')).toHaveCount(0); await expect(open).toBeFocused();
});
test('T-NFR-07 keyboard: scale, choices, picker, chart points and single keys', async ({ world }) => {
  const p = await world.device({ kind: 'laptop' }); await p.goto('#/gallery');
  await p.getByRole('radio', { name: /Good/ }).first().focus(); await p.keyboard.press('ArrowRight'); await expect(p.getByRole('radio', { name: 'Very good' })).toBeChecked();
  await p.getByRole('combobox', { name: 'Food' }).fill('do'); await p.keyboard.press('Enter'); await expect(p.getByRole('status').filter({ hasText: 'dosa' })).toBeVisible();
  const c = p.getByRole('slider', { name: 'Weight by day' }); await c.focus(); await p.keyboard.press('ArrowLeft'); await expect(c).toHaveAttribute('aria-valuetext', /Tue 9 Feb: 72\.\d kg/);
  await p.getByRole('button', { name: 'Show as table' }).first().click(); await expect(p.getByRole('cell', { name: 'No entry' }).first()).toBeVisible();
  await p.locator('main').focus(); await p.keyboard.press('w'); await expect(p.getByText('Water added.')).toBeVisible(); await p.keyboard.press('?'); await expect(p.getByRole('dialog', { name: 'Keys' })).toBeVisible(); await p.keyboard.press('Escape'); await expect(p.getByRole('dialog', { name: 'Keys' })).toHaveCount(0);
  await p.getByLabel('Title').fill('w'); await expect(p.getByLabel('Title')).toHaveValue('w'); // letters in a field are only letters
});
test('T-NFR-07 the amount field groups while typing and keeps the cursor', async ({ world }) => {
  const p = await world.device(); await p.goto('#/gallery'); const f = p.getByLabel('Amount'); await f.fill(''); await f.pressSequentially('1234567.5'); await expect(f).toHaveValue('12,34,567.5'); await f.press('Home'); await f.press('Delete'); await expect(f).toHaveValue('2,34,567.5');
});
test('T-NFR-05 T-NFR-08 a press that ends typing always counts, wherever the button is', async ({ world }) => {
  const p = await world.device({ width: 390, height: 700 }); const save = p.getByRole('button', { name: 'Save check-in' }), w = p.getByRole('textbox', { name: 'Weight' });
  for (const bottom of [4, 12, 20, 60]) { if (bottom === 4) await p.goto('#/body/checkin'); else await p.reload(); await expect(save).toBeVisible(); await w.fill(String(70 + bottom / 100)); await save.evaluate((e, b) => scrollBy(0, e.getBoundingClientRect().bottom - (innerHeight - 70 - b)), bottom); const b = (await save.boundingBox())!; await p.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await p.mouse.down(); await p.waitForTimeout(120); await p.mouse.up(); await expect(p.getByText('Check-in saved.')).toBeVisible(); await expect.poll(() => (world.cloud.set('main').get('day_2027-02-10')?.data as { weightG?: number }).weightG).toBe(Math.round((70 + bottom / 100) * 1000)); }
});
