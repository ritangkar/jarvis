// The interface refresh: what DESIGN.md promises about meaning, text size and the keyboard.
import { expect, noSideScroll, test } from './help';
import { seed, type Seed } from './seed';
import { life, PAGES } from './v3-data';

const T = '2027-02-10', acc = (opening: number): Seed => ['account', 'account_bank', { name: 'Main bank', type: 'bank', everyday: true, opening, openingDate: '2027-01-01', isDefault: true }], day: Seed = ['day', `day_${T}`, { planned: true, opened: true }, T], set: Seed = ['settings', 'settings', { workNoticeSeen: true, setupDone: true }];
const income: Seed = ['incomePlan', 'incomeplan_1', { name: 'Salary', dayOfMonth: 1, account: 'account_bank', start: '2027-01-01', satisfied: { '2027-02': { date: '2027-02-01' } } }], bill = (id: string, name: string, amount: number, dayOfMonth: number): Seed => ['bill', id, { name, amount, rule: { freq: 'monthly', dayOfMonth }, start: `2027-02-${dayOfMonth}`, account: 'account_bank' }];
const bills = [bill('bill_a', 'Rent', 1600000, 12), bill('bill_b', 'Phone', 39900, 12), bill('bill_c', 'Internet at home', 79850, 12), bill('bill_d', 'Gas', 119900, 12)];

test('V4.2 M2 C6 F4 one count and one total of what is due: Today, the bell, the calendar, Money and its index', async ({ world }) => {
  seed(world, [set, day, acc(5000000), income, ...bills]); const p = await world.device(); await p.goto('#/'); const card = p.getByRole('region', { name: 'Needs attention' });
  await expect(card).toContainText('4 bills due Fri 12 Feb'); await expect(card).toContainText('₹18,396.50'); const n = await card.locator('.aside').textContent(); await p.getByRole('button', { name: `${n} items need attention` }).click(); const d = p.getByRole('dialog'); await expect(d.getByRole('heading', { level: 2 })).toHaveText(`Needs attention, ${n}`); await expect(d).toContainText('4 bills due Fri 12 Feb'); await expect(d).toContainText('₹18,396.50'); await p.keyboard.press('Escape');
  await p.goto('#/calendar?v=week'); await expect(p.getByRole('heading', { level: 1 })).toContainText('4 bills due.'); await expect(p.locator('main')).toContainText('₹18,396.50'); await p.goto('#/money'); await expect(p.getByRole('heading', { level: 1 })).toContainText('₹18,396.50 due before 1 March.'); await expect(p.getByRole('navigation', { name: 'In Money' }).getByRole('link', { name: /^Bills/ })).toContainText('4 due in 7 days');
  await expect(p.locator('main')).not.toContainText(/\bpaid\b/i); await p.getByRole('button', { name: 'Mark Rent paid' }).click(); await expect(p.getByRole('heading', { level: 1 })).toContainText('₹2,396.50 due'); await p.getByRole('button', { name: 'Undo' }).click(); await expect(p.getByRole('heading', { level: 1 })).toContainText('₹18,396.50 due');
});
for (const [name, opening, label, figure] of [['money left', 5000000, 'Safe to spend today', /^₹1,663$/], ['nothing left', 1839650, 'Safe to spend today', /^₹0$/], ['a shortfall', 100000, 'Short before 1 March', /^₹17,397$/], ['a very large amount', 987654321000, 'Safe to spend today', /^₹[\d,]{11,}$/]] as const)
  test(`M1 T1 safe to spend with ${name}: the label fits the figure, on one line, also on the narrowest phone`, async ({ world }) => {
    seed(world, [set, day, acc(opening), income, ...bills]); const p = await world.device({ width: 320, height: 640 });
    for (const at of ['#/money', '#/']) { await p.goto(at); const f = p.locator('.figure').first(); await expect(f).toHaveText(figure); await expect(p.locator('.figlabel').first()).toHaveText(label); if (label.startsWith('Short')) await expect(p.locator('main')).not.toContainText('Safe to spend'); expect(await f.evaluate(e => { const r = document.createRange(); r.selectNodeContents(e); return new Set([...r.getClientRects()].map(x => Math.round(x.top))).size; })).toBe(1); await noSideScroll(p); }
  });
test('text at twice the size: nothing sticks out sideways, and the bar stays usable', async ({ world }) => {
  test.setTimeout(60_000); seed(world, [set, day, acc(5000000), income, ...bills]); const p = await world.device(); await p.goto('#/'); await p.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
  for (const a of ['', 'calendar?v=week', 'calendar?v=month', 'habits', 'lists', 'backlog', 'money', 'money/bills', 'money/list', 'money/goals', 'money/accounts', 'money/debts', 'body', 'body/food', 'body/checkin', 'body/recovery', 'mind/journal', 'work', 'life', 'insights', 'more', 'settings', 'settings/today', 'search']) { await p.goto(`#/${a}`); await expect(p.getByRole('heading', { level: 1 })).toBeAttached(); await p.waitForTimeout(120); await noSideScroll(p); }
});
test('the tab names the page, never a record', async ({ world }) => {
  seed(world, [set, day, acc(5000000), income, ...bills]); const p = await world.device(); for (const [a, t] of [['', 'Jarvis'], ['money/bills', 'Bills - Jarvis'], ['money/bills/bill_a', 'Bills - Jarvis'], ['money/goals', 'Savings goals - Jarvis'], ['bin', 'Bin - Jarvis']] as const) { await p.goto(`#/${a}`); await expect(p).toHaveTitle(t); }
});
test('T7 the old default order of Today gives way to the new one, an order the owner chose stays, and nothing is written', async ({ world }) => {
  const order = ['focus', 'glance', 'checkin', 'attention', 'plan', 'beyond'], rows = (o: string[]): Seed[] => [['settings', 'settings', { workNoticeSeen: true, setupDone: true, prefs: { order: o } }], day, acc(5000000), income, ...bills, ['task', 'task_1', { title: 'Post', date: T, status: 'open' }]], y = async (p: Awaited<ReturnType<typeof world.device>>, n: string) => (await p.getByRole('region', { name: n }).boundingBox())!.y;
  seed(world, rows(order)); const p = await world.device(); await p.goto('#/'); await expect(p.getByRole('region', { name: 'Needs attention' })).toBeVisible(); expect(await y(p, 'Needs attention')).toBeLessThan(await y(p, 'Check-in')); expect(await y(p, 'Check-in')).toBeLessThan(await y(p, 'At a glance')); expect((world.cloud.set('main').get('settings')!.data as { prefs: { order: string[] } }).prefs.order).toEqual(order);
  seed(world, rows(['glance', 'checkin', 'focus', 'attention', 'plan', 'beyond'])); const q = await world.device(); await q.goto('#/'); await expect(q.getByRole('region', { name: 'Needs attention' })).toBeVisible(); expect(await y(q, 'At a glance')).toBeLessThan(await y(q, 'Check-in')); expect(await y(q, 'Check-in')).toBeLessThan(await y(q, 'Needs attention'));
});
test('a menu by keyboard: opens on its first line, the arrows go round, Escape gives the focus back', async ({ world }) => {
  seed(world, [set, day, acc(5000000), income, ...bills]); const p = await world.device({ kind: 'laptop' }); await p.goto('#/money/bills'); const b = p.getByRole('button', { name: 'More for Rent' }).first(); await b.focus(); await p.keyboard.press('Enter'); await expect(b).toHaveAttribute('aria-expanded', 'true'); await expect(p.locator('.menu button').first()).toBeFocused(); await p.keyboard.press('ArrowUp'); await expect(p.locator('.menu button').last()).toBeFocused(); await p.keyboard.press('Escape'); await expect(p.locator('.menu')).toHaveCount(0); await expect(b).toBeFocused();
});
for (const width of [320, 390])
  test(`T1 S2 N1 no word and no amount is broken across two lines at ${width} px, on any page`, async ({ world }) => {
    test.setTimeout(60_000); seed(world, [...life as Seed[], ...bills.map((b, i): Seed => [b[0], `bill_x${i}`, { ...(b[2] as object), name: ['Society maintenance', 'Internet at home', 'Term insurance', 'Gas'][i] }])]); const p = await world.device({ width, height: 800 }), bad: string[] = [];
    for (const a of ['', 'calendar?v=week', 'calendar?v=month', 'habits', 'lists', 'backlog', 'dump', 'more', 'settings', 'settings/today', 'settings/tracking', 'settings/data', ...PAGES.map(x => x[1])]) {
      await p.goto(`#/${a}`); await p.waitForTimeout(110); const s = await p.evaluate(() => { const out: string[] = [], t = document.createTreeWalker(document.querySelector('main')!, NodeFilter.SHOW_TEXT), r = document.createRange(); for (let x = t.nextNode(); x; x = t.nextNode()) { const e = x.parentElement!; if (e.closest('.vh,textarea,.strip,svg,a[href^=http]') || !e.offsetParent) continue; for (const m of (x.nodeValue ?? '').matchAll(/[^\s\-–/]+/g)) { r.setStart(x, m.index); r.setEnd(x, m.index + m[0].length); const l = [...r.getClientRects()]; if (l.length > 1 && Math.abs(l[0]!.top - l[l.length - 1]!.top) > 4) out.push(m[0]); } } return out; }); if (s.length) bad.push(`${a}: ${s.join(', ')}`);
    }
    expect(bad).toEqual([]);
  });
